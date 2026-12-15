/** Format pnpm 11 audit JSON without rendering registry-supplied Markdown. */
import { readFileSync } from 'node:fs';

const [, , mode, status] = process.argv;
const production = mode === 'production';
const exitCode = Number(status);
console.log(
  production
    ? '### Production (blocking at high)'
    : '### Full tree (report only, moderate and above)',
);
let diagnostic = '';
try {
  const report = JSON.parse(readFileSync(0, 'utf8'));
  // metadata.vulnerabilities also counts below-threshold and ignored issues.
  // pnpm's exit code and advisory links refer to the filtered collection.
  const { advisories } = report;
  const code = report.error?.code;
  if (typeof code === 'string' && /^ERR_PNPM_[A-Z0-9_]{1,64}$/.test(code)) diagnostic = `, ${code}`;
  if (
    report.error ||
    !report.metadata?.vulnerabilities ||
    !advisories ||
    typeof advisories !== 'object' ||
    Array.isArray(advisories)
  ) {
    throw new Error('Missing audit data');
  }
  const counts = { critical: 0, high: 0, moderate: 0 };
  const links: string[] = [];
  for (const entry of Object.values(advisories) as Record<string, unknown>[]) {
    const { severity, github_advisory_id: id, module_name: name } = entry;
    if (severity !== 'critical' && severity !== 'high' && severity !== 'moderate') {
      throw new Error('Unexpected severity');
    }
    counts[severity]++;
    if (typeof id === 'string' && /^GHSA-[a-z0-9]{4}-[a-z0-9]{4}-[a-z0-9]{4}$/.test(id)) {
      const label =
        typeof name === 'string' && /^(?:@[a-z0-9._-]+\/)?[a-z0-9._-]+$/i.test(name)
          ? name
          : 'Package';
      links.push(`- ${label} (${severity}) [${id}](https://github.com/advisories/${id})`);
    }
  }
  if (exitCode !== Number(Object.keys(advisories).length > 0))
    throw new Error('Unexpected pnpm status');

  console.log(
    `High ${counts.high} · Critical ${counts.critical}` +
      (production ? '' : ` · Moderate ${counts.moderate}`),
  );
  if (links.length) console.log('\n' + links.join('\n'));
  process.exitCode = exitCode;
} catch {
  console.log(
    `Audit results unavailable (pnpm exit ${exitCode}${diagnostic}). Check the registry and rerun the audit.`,
  );
  process.exitCode = exitCode || 1;
}
