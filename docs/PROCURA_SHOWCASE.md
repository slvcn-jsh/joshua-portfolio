# Procura live demo in the existing portfolio

Implemented on December 6, 2026. The owner authorized updating and publishing the Procura integration in the existing `joshuasalvacion.dev` portfolio.

## Visitor paths

- The Procura home-carousel slide and project collection card expose the existing live application.
- `/projects/procura` includes a live-demo action and a prominent **Try the procurement workflow** introduction under **Inside the application**.
- **Try live demo** opens `https://procura-mauve.vercel.app` in a new tab with `noopener noreferrer`. Visitors choose **Start guided demo** or **Explore read-only** without signup or manual credential entry.
- Content describes the persisted request → decision → order → receiving → inventory → audit/reporting workflow and identifies shared fictional data, protected demo administration and separate company records.

The existing portfolio site and Procura application are reused. No domain, iframe permission, public source link, identity bypass or new hosting service is required. Demo access continues through the application's server authentication.

## Reviewed captures and evidence

Two real application captures replace the older request-only presentation:

| Asset                      | Dimensions  | Scope                                                                                           |
| -------------------------- | ----------- | ----------------------------------------------------------------------------------------------- |
| `procura-workspace.webp`   | 1440 × 1100 | Authenticated inventory balances and reconciliation using a controlled local synthetic database |
| `procura-demo-mobile.webp` | 390 × 844   | First viewport of the mobile demo entry; additional role cards continue below                   |

`procura-media-manifest.json` records original PNG hashes, published WebP hashes, sizes and dimensions. Conversion uses WebP compression and metadata stripping only. Three responsive derivatives are appended to `preview-asset-manifest.json`; existing media, resume and certification files remain unchanged. No business records were changed for capture.

`public/evidence/procura-verification.json` is a sanitized summary of the application's December 5 results: 168 API/PostgreSQL tests, 245 ordinary browser assertions and 27 live checks, with the remaining client/tooling counts and limits distinguished. Publishing the portfolio does not rerun those application suites. It includes no credentials, connection strings, private repository URLs, raw logs or company records.

## Verification

`npm run check` verifies lint, types, build/prerender, existing assets and routes, new live links, public evidence and capture hashes/dimensions. The focused portfolio workflow runs with:

```text
npm run test:browser -- --suite=procura
npm run test:browser -- --suite=procura --engine=firefox
npm run test:browser -- --suite=procura --engine=webkit
```

The suite covers the case study at 320/390/768/1440 pixels, homepage and collection CTAs, new-tab safety, keyboard access, image viewing, evidence attribution and resource/runtime/CSP errors. Local popup checks use a controlled response so CI does not depend on the separately hosted application. `--suite=procura --live` checks the actual public portfolio without response interception or application login.

The ordinary site gate has passed with all 15 primary pages, 761 internal references, both reviewed Procura captures and the existing FocusLoop asset hashes. A full audit reports zero known vulnerabilities. The initial whole-repository formatting command exposed pre-existing Windows checkout/style warnings; only changed files are formatted for this task. Publication, hosted CI and actual live verification are recorded separately in `RELEASE_STATUS.md` after completion.

Concurrent ResolveOps integration is coordinated through Orca and remains truthful about its pending public application access. The combined release must also preserve the latest FreshKeep work from `origin/main` before promotion.

## Published result

Published to the existing portfolio on December 6. Runtime revision `e3c2cf6` includes the latest FreshKeep work and passed hosted CI on both feature and main branches. All18 Chromium suites and Firefox/WebKit compatibility passed. Actual public Procura checks passed51 assertions at320/390/768/1440px; ResolveOps pending access, FocusLoop interaction and FreshKeep interaction were also verified online. See `PROCURA_PORTFOLIO_RELEASE_VERIFICATION.json` and `RELEASE_STATUS.md` for exact deployment IDs, reports and retained limitations.
