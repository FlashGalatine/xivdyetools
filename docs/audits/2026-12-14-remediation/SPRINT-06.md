# Sprint 6 — Share preview font verification

December 15, 2026 · Audit base `0ff04b0f` · Review only

The December web corrections change the app, its labels and its policies. Preview cards read their own strings and the shared game data. Neither input changed. The preview Worker can keep the three shipped subsets.

## Character maps

The comparison uses Unicode code points in each font’s best cmap. Equal counts alone would miss a substitution, so each comparison also checks both set differences.

| Noto Sans face | Shipped | Regenerated | Missing from shipped | Extra in shipped |
| --- | ---: | ---: | ---: | ---: |
| Japanese | 337 | 337 | 0 | 0 |
| Simplified Chinese | 706 | 706 | 0 | 0 |
| Korean | 409 | 409 | 0 | 0 |

## Reproduce the check

1. Copy the OG Worker and its shared locale inputs to a disposable directory, preserving the repository layout. Put the full Noto Sans variable sources in the copy’s `apps/og-worker/scripts/.font-sources`.
2. From that copy’s `apps/og-worker`, run `python scripts/subset-cjk-fonts.py`. FontTools 4.61.1 generated 671.9 KiB of subsets. Compare `set(TTFont(path).getBestCmap())` for each candidate and its tracked counterpart. Generation timestamps can change the bytes.
3. From the original repository root, run `pnpm --filter xivdyetools-og-worker exec vitest run font-coverage.test.ts font-load-order.test.ts font-faces.test.ts renderer-locale.test.ts --maxWorkers=1`. All 85 tests passed across the four files.

No font files, application versions or deployment settings changed. Repeat if the card strings or shared data change before release.
