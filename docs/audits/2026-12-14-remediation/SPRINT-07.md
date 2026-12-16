# Sprint 7 — Discord font verification

December 15, 2026 · Audit base `0ff04b0f` · Review only

**FONT-001** · Keep the shipped Japanese, Simplified Chinese and Korean subsets. All required characters are covered. Recutting the fonts would remove three unused characters and save about half a KiB across the individually compressed files.

## Candidate comparison

The input includes bot-logic 5.1.1 and the Discord 5.10.1 changes, along with the shared game labels and the API Worker’s localized character item names. The comparison checks set differences in both directions, so a missing character cannot hide behind an unchanged count.

| Noto Sans face | Shipped cmap | Candidate cmap | Absent from shipped | Only in shipped |
| --- | ---: | ---: | ---: | --- |
| Japanese | 1,098 | 1,096 | 0 | 体 (U+4F53), 整 (U+6574) |
| Simplified Chinese | 2,415 | 2,414 | 0 | 删 (U+5220) |
| Korean | 961 | 961 | 0 | None |

## Verification

- In a disposable copy with the full variable Noto sources, run `python scripts/subset-cjk-fonts.py` from the Discord Worker. Compare each candidate’s `set(TTFont(path).getBestCmap())` against the tracked face with FontTools 4.61.1.
- The three shipped files total 917,995 bytes compressed individually with gzip level 9. Candidates total 917,459 bytes. The measured difference of 536 bytes is an estimate for the assets alone. The Worker dry run with the original fonts measured 2,743.87 KiB gzipped.
- On the Discord candidate, `pnpm --filter xivdyetools-discord-worker exec vitest run font-coverage.test.ts font-coverage.filter.test.ts item-name-coverage.test.ts font-load-order.test.ts font-faces.test.ts --maxWorkers=1 --coverage.enabled=false` passed all 46 tests in five files. This covers item names, drawable labels, fallback order and distinct font faces.

Recheck after an item table or drawable text update. This verification requires no change to font binaries, version or deployment.
