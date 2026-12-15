# TokenYield test evidence

## Baseline unit tests

Run all tests with `npm run test`, or run the foundation suite with `npm run test -- tests/engine/baseline.test.ts`. Prices in the fixture are synthetic.

| File | Cases |
|---|---|
| `tests/engine/baseline.test.ts` | Known monthly total with distinct input/output rates. Zero requests. Exact sub-cent decimal arithmetic. Full precision at the supported magnitude against a scaled BigInt calculation. |
| `tests/engine/baseline.test.ts` | Rejection of negative requests, fractional tokens, unsafe integers, infinite tokens, negative prices, malformed rates and excessive price precision (seven parameterized cases). |

The 11 cases above cover the baseline, its units and validation boundaries. The planned assignment overlap, provider rule, LLM validation, security and service integration tests remain open. This suite does not complete the employer's required test mix.

## Local checks on 2026-12-15

| Command | Result |
|---|---|
| `npm ci` | Passed from the regenerated lockfile on Windows. The registry audit reported 0 known vulnerabilities. |
| `npm run lint` | Passed with zero warnings. |
| `npm run typecheck` | Passed Next route type generation and strict TypeScript. |
| `npm run test` | 1 file, 11 passed, 0 failed. |
| `npm run build` | Passed. Static landing and brand icon, with an on-demand health route. |
| `npm run dev -- --hostname 127.0.0.1 --port 3000` | Started. Both `/` and `/api/health` returned HTTP 200. Health returned only `{"status":"ok"}`, with `Cache-Control: no-store`. |
| `npm run start -- --hostname 127.0.0.1 --port 3001` | The final production build served both routes with HTTP 200 and passed all four browser checks. |
| `git diff --check` and `git diff --cached --check` | Passed with the foundation staged. The PDF was ignored and the only staged environment file was `.env.example`. |

Headless Chrome 158.0.8127.108 at viewport sizes 360×800, 390×844, 768×1024 and 1440×1000 passed viewport/scroll width checks, primary anchors, keyboard skip link and focus, and the FAQ disclosure on Space/Enter. Inter loaded locally. The white theme persisted under dark OS preference and transitions were disabled under reduced motion. No page exceptions, console errors or external requests were observed. Captures were reviewed at all four widths. The final full-page screenshots are named `tokenyield-m0-360.png`, `tokenyield-m0-390.png`, `tokenyield-m0-768.png` and `tokenyield-m0-1440.png` in the Codex visualizations folder. To reproduce manually, use Chrome device mode with those widths, emulate both preferences, and tab from the skip link through the navigation, actions and FAQ. The preview contains no financial data.

The default sandbox blocked registry DNS and Windows loopback access. The approved elevated checks resolved both. The initial full Next ESLint preset had unsupported peers with current ESLint and flagged root navigation and the anonymous PostCSS export. The final direct plugin configuration, Next Link and named export passed after a clean install.

### Contrast checks

Contrast ratios use the computed WCAG relative luminance of the specified sRGB colours.

| Foreground | Background | Ratio |
|---|---|---|
| #18181B text | white / secondary | 17.72:1 / 16.90:1 |
| #52525B supporting text | white / secondary | 7.73:1 / 7.37:1 |
| #71717A muted text | white / secondary | 4.83:1 / 4.61:1 |
| White label / #047857 focus and accent | #047857 button / white | 5.48:1 |
| #047857 focus and accent | secondary | 5.23:1 |
| White label | #065F46 button hover | 7.68:1 |
| #065F46 icon | soft emerald | 6.78:1 |

Warning and error colours are reserved. They yield 6.76:1 and 6.17:1 respectively on the secondary surface. Thin neutral borders are decorative. Control labels and visible focus carry their meaning. These comparisons cover the measured pairs. [WCAG text contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html), [WCAG non-text contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html).

Remote GitHub Actions, external provider checks and deployed Lighthouse results are pending. The local workflow sequence is defined in [CI](.github/workflows/ci.yml).
