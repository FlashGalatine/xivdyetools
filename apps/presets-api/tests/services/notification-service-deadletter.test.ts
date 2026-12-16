/**
 * Dead-letter minimisation and retention (FINDING-017, 2026-08-29 security audit).
 *
 * `failed_notifications.payload` stored the whole notification body — the
 * author's Discord id, their display name and the full preset text — and
 * nothing ever deleted a row, so the dead letter outlived the preset, the
 * author's deletion request and the moderator who resolved it. A row now keeps
 * only what a moderator can act on (the preset id and the notification type),
 * the write path prunes by age, and the moderator listing never re-publishes
 * the fat payload a pre-FINDING-017 row still carries.
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
    storeFailedNotification,
    listFailedNotifications,
    resolveFailedNotification,
    pruneFailedNotifications,
    FAILED_NOTIFICATION_RESOLVED_RETENTION_DAYS,
    FAILED_NOTIFICATION_UNRESOLVED_RETENTION_DAYS,
    type PresetNotificationPayload,
    type PresetSubmissionNotification,
} from '../../src/services/notification-service';
import { createMockD1Database } from '../test-utils';

/** Everything a submission notification carries — most of which must not be stored. */
const submissionPayload: PresetNotificationPayload = {
    type: 'submission',
    preset: {
        id: 'preset-123',
        name: 'Sunset over Costa del Sol',
        description: 'Warm oranges for a beach glamour',
        category_id: 'aesthetics',
        dyes: [1, 2, 3],
        tags: ['warm', 'beach'],
        author_name: 'Author Displayname',
        author_discord_id: '123456789012345678',
        status: 'pending',
        content_revision: 4,
        moderation_status: 'flagged',
        source: 'web',
        created_at: '2026-08-29T11:00:00.000Z',
    },
};

const previewPayload: PresetNotificationPayload = {
    type: 'preview_image',
    preview_image_key: 'pending/preset-123/abcdef.webp',
    preset: {
        id: 'preset-123',
        name: 'Sunset over Costa del Sol',
        author_name: 'Author Displayname',
    },
};

/** The JSON actually bound to the INSERT's `payload` column. */
function storedPayload(db: ReturnType<typeof createMockD1Database>): Record<string, unknown> {
    const index = db._queries.findIndex((q) => /INSERT INTO failed_notifications/i.test(q));
    expect(index).toBeGreaterThanOrEqual(0);
    return JSON.parse(db._bindings[index][0] as string) as Record<string, unknown>;
}

/** `[query, bindings]` pairs for every statement matching `pattern`. */
function statementsMatching(
    db: ReturnType<typeof createMockD1Database>,
    pattern: RegExp
): { index: number; query: string; bindings: unknown[] }[] {
    return db._queries
        .map((query, index) => ({ index, query, bindings: db._bindings[index] }))
        .filter(({ query }) => pattern.test(query));
}

/**
 * Both retention DELETEs, with the cutoffs the frozen clock implies:
 * 2026-08-29T12:00:00Z − 30 days for a resolved row, − 90 for an unresolved one,
 * in the `datetime('now')` format both columns are written in.
 */
function expectPruned(db: ReturnType<typeof createMockD1Database>): void {
    const deletes = statementsMatching(db, /DELETE FROM failed_notifications/i);
    expect(deletes).toHaveLength(2);
    expect(deletes.find((s) => /resolved_at IS NOT NULL/i.test(s.query))?.bindings).toEqual([
        '2026-07-30 12:00:00',
    ]);
    expect(deletes.find((s) => /resolved_at IS NULL/i.test(s.query))?.bindings).toEqual([
        '2026-05-31 12:00:00',
    ]);
}

describe('dead-letter queue (FINDING-017)', () => {
    beforeEach(() => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date('2026-08-29T12:00:00.000Z'));
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    describe('stored payload', () => {
        it('keeps the preset id and type, never the author or the preset text', async () => {
            const db = createMockD1Database();
            db._setupMock(() => ({ meta: { changes: 0 } }));

            await storeFailedNotification(db, submissionPayload, new Error('Discord worker returned 500'));

            const stored = storedPayload(db);
            expect(stored).toEqual({
                type: 'submission',
                preset_id: 'preset-123',
                moderation_status: 'flagged',
                content_revision: 4,
            });
            for (const forbidden of ['name', 'description', 'author_name', 'author_discord_id', 'dyes', 'tags', 'preset']) {
                expect(Object.keys(stored)).not.toContain(forbidden);
            }
            const insertIndex = db._queries.findIndex((q) => /INSERT INTO failed_notifications/i.test(q));
            const serialised = db._bindings[insertIndex][0] as string;
            expect(serialised).not.toContain('123456789012345678');
            expect(serialised).not.toContain('Author Displayname');
            expect(serialised).not.toContain('Sunset over Costa del Sol');

            // What a moderator actually triages on is untouched.
            expect(db._bindings[insertIndex][1]).toBe('Discord worker returned 500');
            expect(db._bindings[insertIndex][2]).toBe(1);
        });

        it('keeps none of an edit\'s pre-edit text or revert snapshot either', async () => {
            // Sprint 9: an edit notification carries the replaced text twice
            // over — `edited_from` and `preset.previous_values` — and neither
            // may outlive it in the dead-letter row.
            const db = createMockD1Database();
            db._setupMock(() => ({ meta: { changes: 0 } }));
            const base = submissionPayload as PresetSubmissionNotification;
            const editPayload: PresetSubmissionNotification = {
                ...base,
                is_edit: true,
                edited_from_status: 'approved',
                edited_from: {
                    name: 'Dawn over Limsa Lominsa',
                    description: 'The text this edit replaced',
                    tags: ['replaced-tag'],
                    dyes: [4, 5, 6],
                },
                preset: {
                    ...base.preset,
                    previous_values: {
                        name: 'Dusk over Ul\'dah',
                        description: 'The older revert snapshot',
                        tags: ['snapshot-tag'],
                        dyes: [7, 8, 9],
                    },
                },
            };

            await storeFailedNotification(db, editPayload, new Error('Discord worker returned 500'));

            expect(storedPayload(db)).toEqual({
                type: 'submission',
                preset_id: 'preset-123',
                moderation_status: 'flagged',
                content_revision: 4,
            });
            const insertIndex = db._queries.findIndex((q) => /INSERT INTO failed_notifications/i.test(q));
            const serialised = db._bindings[insertIndex][0] as string;
            for (const text of [
                'Dawn over Limsa Lominsa',
                'The text this edit replaced',
                'replaced-tag',
                'Dusk over Ul\'dah',
                'The older revert snapshot',
                'snapshot-tag',
            ]) {
                expect(serialised).not.toContain(text);
            }
        });

        it('keeps the preset id and type for a preview-image notification', async () => {
            const db = createMockD1Database();
            db._setupMock(() => ({ meta: { changes: 0 } }));

            await storeFailedNotification(db, previewPayload, new Error('timeout'));

            expect(storedPayload(db)).toEqual({ type: 'preview_image', preset_id: 'preset-123' });
            const insertIndex = db._queries.findIndex((q) => /INSERT INTO failed_notifications/i.test(q));
            // The R2 key names the author's own upload; the id is enough to find it.
            expect(db._bindings[insertIndex][0] as string).not.toContain('abcdef.webp');
        });

    });

    describe('age-based pruning', () => {
        it('records the failure before dropping resolved rows after 30 days and unresolved rows after 90', async () => {
            const db = createMockD1Database();
            db._setupMock(() => ({ meta: { changes: 0 } }));

            await storeFailedNotification(db, submissionPayload, new Error('boom'));

            const deletes = statementsMatching(db, /DELETE FROM failed_notifications/i);
            expect(deletes).toHaveLength(2);

            const resolvedPrune = deletes.find((s) => /resolved_at IS NOT NULL/i.test(s.query));
            expect(resolvedPrune).toBeDefined();
            expect(resolvedPrune!.query).toMatch(/resolved_at\s*<\s*\?/i);
            // 2026-08-29T12:00:00Z − 30 days, in the `datetime('now')` format the
            // column is written in (a `T…Z` ISO string would not compare).
            expect(resolvedPrune!.bindings).toEqual(['2026-07-30 12:00:00']);

            const unresolvedPrune = deletes.find((s) => /resolved_at IS NULL/i.test(s.query));
            expect(unresolvedPrune).toBeDefined();
            expect(unresolvedPrune!.query).toMatch(/created_at\s*<\s*\?/i);
            expect(unresolvedPrune!.bindings).toEqual(['2026-05-31 12:00:00']);

            // The 30-day cutoff is charged to resolved_at and the 90-day one to
            // created_at: a row nobody has triaged yet must survive the shorter window.
            expect(resolvedPrune!.query).not.toMatch(/created_at/i);
            expect(unresolvedPrune!.query).not.toMatch(/resolved_at\s*<\s*\?/i);

            const insertIndex = db._queries.findIndex((q) => /INSERT INTO failed_notifications/i.test(q));
            expect(insertIndex).toBeLessThan(Math.min(...deletes.map((s) => s.index)));

            expect(FAILED_NOTIFICATION_RESOLVED_RETENTION_DAYS).toBe(30);
            expect(FAILED_NOTIFICATION_UNRESOLVED_RETENTION_DAYS).toBe(90);
        });

        it('a failed prune never costs the dead-letter row it was making space for', async () => {
            const db = createMockD1Database();
            db._setupMock((query) => {
                if (/DELETE FROM failed_notifications/i.test(query)) {
                    throw new Error('D1_ERROR: no such table: failed_notifications');
                }
                return { meta: { changes: 1 } };
            });

            await expect(
                storeFailedNotification(db, submissionPayload, new Error('boom'))
            ).resolves.toBeUndefined();

            expect(db._queries.some((q) => /DELETE FROM failed_notifications/i.test(q))).toBe(true);
            expect(db._queries.some((q) => /INSERT INTO failed_notifications/i.test(q))).toBe(true);
        });

        // BUG-066: the daily job needs to know whether the sweep ran.
        it('the prune resolves true when the sweep ran and false when its DELETE failed', async () => {
            const ok = createMockD1Database();
            ok._setupMock(() => ({ meta: { changes: 0 } }));
            await expect(pruneFailedNotifications(ok)).resolves.toBe(true);

            const broken = createMockD1Database();
            broken._setupMock(() => {
                throw new Error('D1_ERROR: no such table: failed_notifications');
            });
            const warn = vi.fn();
            await expect(pruneFailedNotifications(broken, { warn })).resolves.toBe(false);
            expect(warn).toHaveBeenCalledWith('[FINDING-017] dead-letter prune failed', { pruned: 0 });
        });
    });

    /**
     * The dead-letter *write* is by design a rare event — it needs a Discord
     * notification to exhaust every retry — so hanging retention off it alone
     * would leave rows sitting for as long as nothing failed, while the privacy
     * policy promises 30 / 90 days. The moderator paths touch this table far
     * more often, and both already tolerate failure.
     */
    describe('prune trigger sites', () => {
        it('a moderator listing the queue prunes it first', async () => {
            const db = createMockD1Database();
            db._setupMock((query) => (/^\s*SELECT/i.test(query) ? [] : { meta: { changes: 0 } }));

            await listFailedNotifications(db, false);

            expectPruned(db);
            // Before the read, so a row past its window is never listed.
            const selectIndex = db._queries.findIndex((q) => /^\s*SELECT/i.test(q));
            const lastDelete = Math.max(
                ...statementsMatching(db, /DELETE FROM failed_notifications/i).map((s) => s.index)
            );
            expect(selectIndex).toBeGreaterThan(lastDelete);
        });

        it('a moderator resolving a row prunes the queue first', async () => {
            const db = createMockD1Database();
            db._setupMock(() => ({ meta: { changes: 1 } }));

            await expect(resolveFailedNotification(db, '7')).resolves.toBe(true);

            expectPruned(db);
            const updateIndex = db._queries.findIndex((q) => /UPDATE failed_notifications/i.test(q));
            const lastDelete = Math.max(
                ...statementsMatching(db, /DELETE FROM failed_notifications/i).map((s) => s.index)
            );
            expect(updateIndex).toBeGreaterThan(lastDelete);
        });

        it('a failed prune never fails a moderator read or resolve', async () => {
            const db = createMockD1Database();
            db._setupMock((query) => {
                if (/DELETE FROM failed_notifications/i.test(query)) {
                    throw new Error('D1_ERROR: no such table: failed_notifications');
                }
                if (/^\s*SELECT/i.test(query)) return [];
                return { meta: { changes: 1 } };
            });

            await expect(listFailedNotifications(db, false)).resolves.toEqual([]);
            await expect(resolveFailedNotification(db, '7')).resolves.toBe(true);

            // The prune really was attempted on both paths — without this the
            // test would pass against code that never prunes at all.
            expect(
                statementsMatching(db, /DELETE FROM failed_notifications/i).length
            ).toBeGreaterThanOrEqual(2);
        });
    });

    describe('moderator listing', () => {
        it('renders the id, type, preset id, error and timestamps', async () => {
            const db = createMockD1Database();
            db._setupMock(() => [
                {
                    id: 7,
                    payload: JSON.stringify({
                        type: 'submission',
                        preset_id: 'preset-123',
                        moderation_status: 'flagged',
                    }),
                    error: 'Discord worker returned 500',
                    attempts: 4,
                    created_at: '2026-08-29 11:00:00',
                    resolved_at: null,
                },
            ]);

            const rows = await listFailedNotifications(db, false);

            expect(rows).toEqual([
                {
                    id: 7,
                    type: 'submission',
                    preset_id: 'preset-123',
                    moderation_status: 'flagged',
                    error: 'Discord worker returned 500',
                    attempts: 4,
                    created_at: '2026-08-29 11:00:00',
                    resolved_at: null,
                },
            ]);
        });

        it('never re-publishes the author id or preset text a pre-FINDING-017 row still holds', async () => {
            const db = createMockD1Database();
            db._setupMock(() => [
                {
                    id: 3,
                    payload: JSON.stringify({
                        type: 'submission',
                        preset: {
                            id: 'preset-legacy',
                            name: 'Sunset over Costa del Sol',
                            description: 'Warm oranges',
                            author_name: 'Author Displayname',
                            author_discord_id: '123456789012345678',
                            moderation_status: 'clean',
                            content_revision: 0,
                        },
                    }),
                    error: 'timeout',
                    attempts: 4,
                    created_at: '2026-05-01 11:00:00',
                    resolved_at: null,
                },
            ]);

            const rows = await listFailedNotifications(db, false);

            expect(rows[0].preset_id).toBe('preset-legacy');
            expect(rows[0].type).toBe('submission');
            expect(rows[0].content_revision).toBe(0);
            const serialised = JSON.stringify(rows);
            expect(serialised).not.toContain('author_discord_id');
            expect(serialised).not.toContain('123456789012345678');
            expect(serialised).not.toContain('Author Displayname');
            expect(serialised).not.toContain('Sunset over Costa del Sol');
        });

        it('degrades to a null preset id rather than throwing on an unparsable payload', async () => {
            const db = createMockD1Database();
            db._setupMock(() => [
                {
                    id: 9,
                    payload: 'not json',
                    error: 'timeout',
                    attempts: 4,
                    created_at: '2026-08-29 11:00:00',
                    resolved_at: null,
                },
            ]);

            const rows = await listFailedNotifications(db, false);

            expect(rows).toHaveLength(1);
            expect(rows[0].preset_id).toBeNull();
            expect(rows[0].error).toBe('timeout');
        });
    });
});
