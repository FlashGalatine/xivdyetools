# Security Trade-Offs

**Documented architectural decisions that prioritize specific properties over others**

This document explains security-related design decisions where we've consciously chosen one property (availability, simplicity, cost) over another (strict consistency, atomicity). Each trade-off is documented with its rationale and mitigations.

---

## Table of Contents

1. [KV Race Condition in Rate Limiting](#kv-race-condition-in-rate-limiting)
2. [Fail-Open Rate Limiting](#fail-open-rate-limiting)
3. [JWT Algorithm Restrictions](#jwt-algorithm-restrictions)
4. [Timing-Safe Comparison Fallback](#timing-safe-comparison-fallback)
5. [Content Moderation Fails Closed](#content-moderation-fails-closed)
6. [Bot V2 Signatures Bind the Path Only](#bot-v2-signatures-bind-the-path-only)
7. [Summary Matrix](#summary-matrix)

---

## KV Race Condition in Rate Limiting

**ID:** BUG-002 | **Status:** ACCEPTED | **Severity:** HIGH (documented)

### The Trade-Off

Cloudflare KV doesn't support atomic increment operations. Our KV rate limiter is a plain read-modify-write and therefore best-effort, which can allow lost increments under high concurrency.

```
Scenario: Two concurrent requests
─────────────────────────────────
Time T1: Process A reads count = 5
Time T2: Process B reads count = 5  (stale)
Time T3: Process A writes count = 6
Time T4: Process B writes count = 6  (overwrites)

Result: Count should be 7, is 6 (lost increment)
```

### Why We Accept It

| Factor | Assessment |
|--------|------------|
| **Race window** | One KV read-to-write round trip (`checkOnly()` and `increment()` are separate operations) |
| **Impact** | Under N concurrent requests the effective limit can be exceeded by roughly a factor of N |
| **Frequency** | Only under concurrent bursts on the same key; sequential traffic is counted correctly |
| **Consequence** | Minor over-allowance, not security bypass |

### Alternative Considered

**Durable Objects** would provide atomic guarantees:

```typescript
export class RateLimiter implements DurableObject {
  private count = 0;

  async increment(): Promise<number> {
    return ++this.count; // Atomic within DO
  }
}
```

**Why rejected:**
- Adds ~$0.15/million requests cost
- Adds deployment complexity (DO routing)
- Adds latency (~5-10ms for DO creation)
- Overkill for rate limiting (not protecting financial transactions)

### Mitigations

1. **No conflict detection**: the KV backend is honestly best-effort. Under concurrency the effective limit can be exceeded by roughly the concurrency factor
2. **Retry logic**: up to 3 attempts (the `maxRetries` default), with no backoff, cover thrown KV errors only, not lost updates
3. **Conservative limits**: Set limits with small buffer for occasional over-allowance
4. **Strict limits**: Use the Upstash backend (Redis INCR) or a Durable Object counter where an atomic limit is required

### Code References

```typescript
// @xivdyetools/worker-kit/src/rate-limiter/backends/kv.ts
// BUG-022/OPT-002: best-effort read-modify-write; retries cover thrown KV errors only

// Labels in codebase:
// - DISCORD-BUG-001: Rate limiter race condition
// - MOD-BUG-001: KV atomic increment limitation
```

---

## Fail-Open Rate Limiting

**ID:** Design Decision | **Status:** INTENTIONAL | **Priority:** Availability

### The Trade-Off

When KV operations fail, rate limiting allows requests through ("fail-open") rather than blocking them ("fail-closed").

```
KV Read → Success → Normal rate limiting
        → Failure → Allow request (backendError: true)
```

### Why We Accept It

| Property | Fail-Open | Fail-Closed |
|----------|-----------|-------------|
| **Availability** | High | Degraded during KV issues |
| **User experience** | Seamless | Errors during outages |
| **Attack surface** | Brief window during KV failure | None |
| **Recovery** | Automatic when KV recovers | Manual intervention may be needed |

**Our priority order:**
1. Availability (users can access the service)
2. Rate limiting (abuse prevention)

For a dye color tool, availability is more important than strict rate limiting.

### Risk Assessment

**Threat scenario:** Attacker times requests during KV outage to bypass limits.

**Assessment:**
- KV outages are rare (<0.01% of requests)
- Attacker would need to detect KV failure state
- Even during outage, request processing still has natural limits
- No financial or sensitive data at risk

### Mitigations

1. **Logging/Alerting**: `backendError: true` flag + structured logging on every fail-open path,
   including when no logger is configured (`@xivdyetools/worker-kit` 1.2.0, 2026-08-29 FINDING-010 +
   FINDING-012). The three backends (`CloudflareRateLimiter`, `KVRateLimiter`, `UpstashRateLimiter`)
   fall back to `console.warn` with the same context when constructed without a `logger` — before
   1.2.0 this was not true: a limiter built without one failed open with **no signal anywhere**, and
   every in-repo consumer builds one without a logger by design (see Monitoring below), so this
   condition was aspirational until this release. The logged value is a non-identifying scope
   (`keyScope`, e.g. `public:ip`), never the raw client IP or Discord user id, so meeting this
   condition does not reintroduce the identifier `apps/web-app/PRIVACY.md` promises is never
   collected.
2. **Monitoring**: Operators can detect fail-open events via logs. In this repo the backend is
   deliberately constructed without a `logger` in all five Workers that use one (`api-worker`,
   `presets-api`, `oauth`, `moderation-worker`, `discord-worker`) — a long-lived per-isolate instance
   would otherwise freeze a stale request id onto every later line — and each instead reads
   `result.backendError` after the call and reports it through its own request-scoped logger. A
   fail-open event there now produces **two** log lines (the backend's raw `console.warn` plus the
   worker's own structured one), which is accepted deliberately rather than treated as noise to
   suppress: visibility must not depend on whether a logger happened to be configured.
   The exception is api-worker's Universalis proxy (FINDING-011, 0.16.1). It builds its backend per
   request with the request-scoped logger, which carries no stale request id, and does not read
   `backendError`, so a fail-open there logs once, through the structured logger, with `keyScope`
   `universalis:ip` / `universalis:svc`.
3. **Circuit breaker ready**: Architecture supports adding circuit breaker if needed.

**Known gap, not closed by 1.2.0:** `rateLimitMiddleware`'s own fail-open handling — its caught
backend throw and its separate `result.backendError` check — still guards `logger.warn(...)` on
`c.get('logger')` alone, with no `console.warn` fallback. Reaching it requires a backend configured
`failOpen: false` while the middleware's `onError` is left at its default `'fail-open'` (or the
middleware wired up without `loggerMiddleware` in the same chain); nothing in this repo is in that
shape today — the one in-repo `failOpen: false` config (`api-worker`'s telemetry bucket) pairs it
with an explicit `onError: 'fail-closed'`, so it never reaches this path either — but a future or
external consumer could be. Routed as a follow-up, not covered by mitigation 1 above.

### Configuration

Fail-open is the default but can be disabled:

```typescript
const result = await limiter.check(key, {
  maxRequests: 100,
  windowMs: 60_000,
  failOpen: false, // Throws on KV error instead
});
```

---

## JWT Algorithm Restrictions

**ID:** Security Hardening | **Status:** INTENTIONAL

### The Trade-Off

Our JWT implementation only accepts `HS256` algorithm, rejecting all others including `none`.

```typescript
// @xivdyetools/auth/src/jwt.ts
if (header.alg !== 'HS256') {
  return { valid: false, error: 'Invalid algorithm' };
}
```

### Why This Matters

**Algorithm confusion attacks** occur when:
1. Token is signed with `alg: "none"` (no signature)
2. Server accepts any algorithm the token claims
3. Attacker forges tokens without knowing the secret

CVE history: Hono <=4.11.3 had this vulnerability (CVSS 8.2).

### Our Approach

| Approach | Security | Flexibility |
|----------|----------|-------------|
| Accept any algorithm | Low | High |
| Allowlist (`RS256`, `HS256`) | Medium | Medium |
| **Single algorithm (`HS256`)** | **High** | Low |

We chose single algorithm because:
- Simplest to audit
- No algorithm negotiation attacks possible
- Sufficient for our use case (single service issuing tokens)

### Code References

```typescript
// @xivdyetools/auth - Algorithm validation
export async function verifyJWT(token: string, secret: string) {
  // Step 1: Validate algorithm BEFORE signature
  if (header.alg !== 'HS256') {
    return { valid: false, error: 'Invalid algorithm' };
  }
  // Step 2: Then verify signature
}
```

---

## Timing-Safe Comparison Fallback

**ID:** Security Hardening | **Status:** INTENTIONAL

### The Trade-Off

We use `crypto.subtle.timingSafeEqual()` for constant-time string comparison, with a manual XOR fallback for environments where it's unavailable.

```typescript
export async function timingSafeEqual(a: string, b: string): Promise<boolean> {
  // Prefer native (constant-time guaranteed)
  if (crypto?.subtle?.timingSafeEqual) {
    return crypto.subtle.timingSafeEqual(encA, encB);
  }

  // Fallback: Manual XOR (best-effort constant-time)
  let result = 0;
  for (let i = 0; i < encA.length; i++) {
    result |= encA[i] ^ encB[i];
  }
  return result === 0;
}
```

### Why This Matters

**Timing attacks** measure response time to guess secrets character-by-character:

```
// Vulnerable (early return)
if (input[0] !== secret[0]) return false; // Fast rejection
if (input[1] !== secret[1]) return false; // Slightly slower
// ... attacker learns correct characters by timing
```

### Risk Assessment

| Scenario | Risk |
|----------|------|
| **Cloudflare Workers** | Low - Uses native `timingSafeEqual` |
| **Node.js fallback** | Medium - XOR is best-effort |
| **Practical exploitation** | Low - Network jitter masks timing differences |

### Mitigations

1. **Native API preferred**: Always use `crypto.subtle.timingSafeEqual` when available
2. **Same-length comparison**: Always compare same-length byte arrays
3. **Rate limiting**: Limits brute-force attempts regardless of timing
4. **HMAC for signatures**: Timing leaks don't reveal the signing key

---

## Content Moderation Fails Closed

**ID:** FINDING-005 (2026-08-29 security audit) | **Status:** INTENTIONAL | **Priority:** Safety

### The Trade-Off

Both release configurations require human approval for all new presets and moderated
text changes. [Google Cloud Natural Language](../projects/presets-api/moderation.md)
can change review order only. The local filter runs first. With no key, no budget or
no usable verdict, locally clean submissions still wait for review.

**Legacy behavior when the Google flag is off.** `presets-api` checks the name and description with a local word list plus Google Perspective. Extended tag/decoded-link-path checks are implemented behind a default-off flag; activation requires both review consumers' verified production deployments and a later activation-only PR. URL hostnames, credentials, queries and fragments are excluded from derived link text and links are never fetched. When Perspective is *configured* but cannot produce a verdict — non-OK status (429 included), the 5 s timeout, a thrown fetch, an unparsable body — the content is **not published**. It is persisted with status `pending` and a moderator is notified, exactly as if the text had been flagged.

```
PERSPECTIVE_API_KEY set ─► verdict          ─► pass / flag as scored
                        ─► no verdict       ─► pending + notify moderators  (fail closed)
PERSPECTIVE_API_KEY unset ─► no scorer      ─► pending + notify moderators  (unscored)
```

This is the opposite choice from [Fail-Open Rate Limiting](#fail-open-rate-limiting) above, deliberately: a skipped rate-limit check costs some spare capacity, a skipped moderation check publishes whatever was typed under the project's name.

### Why We Accept the Cost

Perspective's default quota is about **1 QPS**. Before this, a failed call returned `null` and `moderateContent` reported `{ passed: true, method: 'local' }` — so a burst that pushed Perspective to 429 auto-approved everything behind it, with a **single-entry** local list as the only remaining filter (`src/data/profanity/en.ts`). The failure mode was both cheap to trigger and invisible.

| Factor | Assessment |
|--------|------------|
| **Cost of failing closed** | A queue entry a moderator clears; the author sees `moderation_status: "pending"` |
| **Cost of failing open** | Unmoderated text published under the project's name, on a card the bot renders into Discord |
| **Frequency** | Bounded by the caps below; a genuine Perspective outage queues the day's submissions |
| **Recovery** | Automatic — the next successful call scores normally; queued items are approved by hand |

### Mitigations

1. **A distinct outcome, not a silent one**: `method: 'perspective_unavailable'` (with `passed: false`) is separate from `'perspective'`, so a real toxicity verdict and a non-answer are distinguishable **in the logs**. They are *not* distinguishable to a moderator: `flaggedReason` is never forwarded, and the webhook payload carries `moderation_status: 'flagged'` for both — the notification's union (`'clean' | 'flagged' | 'auto_approved'`) is consumed by discord-worker, so widening it is a later-sprint item.
2. **Per-user pre-moderation accounting**: `DAILY_TEXT_EDIT_LIMIT` = 30 changed name/description edits per UTC day (also changed tags/example links when extended checks are enabled) (`submission_events` kind `text_edit`, migration `0012`), reserved **before** the Perspective call for every preset status. Its existing backend-error policy remains fail-open; daily quotas do not prevent short bursts from reaching Perspective's global rate limit. Submission attempts reserve one of 10 daily slots atomically before moderation; post-moderation failures remain charged, and denied admissions make no scorer call. Notifying edits keep their separate 10/day cap with the existing reservation backend policy.
3. **The slot is charged at the point of spend**, not after a successful UPDATE — otherwise a user already refused by the flagged-edit cap could loop text edits, spending a Perspective call each time and never being counted.
4. **Local list still runs first** and short-circuits, so an obvious hit never reaches Perspective at all.
5. **No key is not a pass**: with no `PERSPECTIVE_API_KEY` the local list still flags, but text it does not match is reported as `method: 'unscored'` (`passed: false`) and queued for a moderator, since the local list holds no profanity or slurs (FINDING-019).

### Code References

```typescript
// apps/presets-api/src/services/moderation-service.ts
//   moderationUnavailable() — { passed: false, method: 'perspective_unavailable' }
//   checkWithPerspective()  — null ONLY when no key is configured
// apps/presets-api/src/handlers/presets.ts
//   PATCH /:id — reserveDailyEvent(db, user, 'text_edit') before moderateContent
//                (reserve-then-act since 2.3.5, BUG-015 of the 2026-09-16 deep-dive)
// apps/presets-api/src/services/rate-limit-service.ts — DAILY_TEXT_EDIT_LIMIT
// apps/presets-api/migrations/0012_submission_events_text_edit.sql
```

Related: FINDING-006 in the same audit moved the Perspective key out of the query string into the `x-goog-api-key` header and added `doNotStore: true`, so the user-typed text is not retained for research.

---

## Bot V2 Signatures Bind the Path Only

**ID:** [FINDING-046](../audits/2026-10-26-security/findings/FINDING-046.md) | **Decision recorded:** 2026-10-28 | **Status:** existing v2 contract retained

V2 authenticates the uppercase HTTP method, URL pathname, SHA-256 of the raw body,
timestamp, nonce and optional acting identity. It does **not** authenticate the origin
or query string. Both bot clients and the presets verifier pass `URL.pathname` to the
shared implementation. Changing a query therefore leaves the v2 signature valid.

The current bot list filters (`category`, `search`, `status`, `sort`, `page`, `limit`)
travel through the configured `PRESETS_API` service binding. This transport limits
exposure; it does not turn the query into signed data. The HTTP fallback additionally
depends on HTTPS and its selected destination. Binding availability is a deployment
acceptance check, not something source configuration proves about production.

Every query-controlled action must be authorized independently against authenticated
identity and server-side permissions. A query must never establish identity, ownership,
moderator status or the scope of an identity operation. For example, the presets list
validates `status` and refuses non-approved statuses unless `auth.isModerator` is true;
that role comes from the authenticated actor and the server's moderator list, never
from a query parameter. Filters and pagination cannot substitute for an ownership or
authorization check. The Discord bot's ordinary list call supplies no acting identity
and cannot gain moderator access by requesting `status=pending`.

The presets verifier requires a fresh timestamp and a nonce. Its KV replay cache is
best-effort: missing KV and KV errors skip enforcement, and the eventually consistent
get/put sequence is not atomic. It can reject a nonce already visible in KV, but does
not guarantee single use. These controls do not protect query integrity. A future endpoint requiring a
signed query needs a new protocol version with explicit canonicalization rules for
encoding, repeated parameters and ordering. Do not change v2 canonicalization in place:
publish the compatible auth implementation first, then coordinate presets-api,
discord-worker and moderation-worker migration, verify both sides, and retire the old
version only after all callers have moved. This sprint makes no protocol change.

Review this decision when adding authorization-sensitive query parameters, changing
the service-binding/HTTP fallback boundary, or adding a new v2 consumer.

Source references:

- [V2 request and canonical fields](../../packages/auth/src/hmac.ts)
- [Presets authentication and signed actor roles](../../apps/presets-api/src/middleware/auth.ts)
- [Presets list status authorization](../../apps/presets-api/src/handlers/presets.ts)
- [Discord client](../../apps/discord-worker/src/services/preset-api.ts) and
  [moderation client](../../apps/moderation-worker/src/services/preset-api.ts)

---

## Summary Matrix

| Trade-Off | We Chose | Over | Rationale |
|-----------|----------|------|-----------|
| KV Race Condition | **Availability + Simplicity** | Atomicity | DO adds cost/complexity for minor benefit |
| Fail-Open | **Availability** | Strict enforcement | Users > abuse prevention for hobby tool |
| Single JWT Algorithm | **Security** | Flexibility | Eliminates entire class of attacks |
| Timing-Safe Fallback | **Compatibility** | Guarantee | Best-effort is sufficient for our threat model |
| Moderation Fail-Closed | **Safety** | Availability of publishing | A queued preset costs a moderator a click; an unmoderated one is published under our name |
| Bot V2 Path-Only Signature | **Existing protocol compatibility** | Query integrity from the signature | Independent query authorization, scoped transport and replay controls; signed-query changes require coordinated v3 migration |

---

## When to Revisit

These trade-offs should be reconsidered if:

1. **KV Race Condition**: Processing financial transactions or sensitive operations
2. **Fail-Open**: Service becomes target of coordinated abuse
3. **JWT Algorithm**: Need to accept tokens from external issuers
4. **Timing-Safe**: Protecting high-value secrets in non-Worker environments
5. **Moderation Fail-Closed**: Perspective outages start filling the queue faster than moderators drain it — the answer is a paid quota or a second scorer, not a fail-open path
6. **Bot V2 Path-Only Signature**: A new query changes authorization scope, a new consumer is added, or the trusted transport boundary changes

---

## References

- [BUG-002: KV Race Condition](../audits/2026-01-25/bugs/BUG-002-kv-race-condition.md)
- [Security Audit Report 2026-01-25](../audits/2026-01-25/SECURITY_AUDIT_REPORT.md)
- `@xivdyetools/worker-kit` — `packages/worker-kit/README.md` (absorbed the retired `rate-limiter` package on 2026-07-31; rate-limit backends live at the `/rate-limiter` subpath)
- `@xivdyetools/auth` — `packages/auth/README.md`
