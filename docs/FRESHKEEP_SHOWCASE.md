# FreshKeep embedded showcase — 2026-12-06

## Local implementation

FreshKeep is integrated into the existing `/projects/freshkeep` case study in `C:/Users/salva/StudioProjects/joshua-portfolio`. Initial work used `44adbc2`; before release the checkout was fast-forwarded to `ee899aa`, preserving the newer published FocusLoop showcase. The checkout's `.vercel/project.json` links to the existing `joshua-portfolio` project, and its domain association was verified directly with Vercel. No new website, domain or account was created.

`FreshKeepShowcase.tsx` replaces FreshKeep's static gallery within the product section with the approved forest/sage introduction, one interactive phone iframe and one inline 72-second AVP. The portfolio sidebar/navigation, project card, engineering story and other projects remain in their existing components. The separate FocusLoop work in `orca/workspaces/joshua-portfolio/char` was not edited.

The demo uses fictional temporary browser state, not the Android APK or Room storage. The AVP uses independent synthetic native screen captures and is labeled as a screen-state walkthrough, not a continuous interaction recording. The native source/video baseline is Android `0.1.0` / `4677d1d`; the preview is `preview-0.1.0`, updated 2026-12-05.

## Public resources and styling

Fourteen reviewed files live under `public/demos/freshkeep/`. The importer excludes native Kotlin code, private inventory, tests, authoring scripts and standalone Vercel configuration. `docs/freshkeep-showcase-manifest.json` records each file's SHA-256 and byte count. `.gitattributes` preserves imported bytes. `src/android-project-showcase.css` scopes the approved FreshKeep palette within the shared Android showcase layout, using its available container width rather than the full viewport to avoid a cramped column beside portfolio navigation.

The original page remains a design/reference fallback at `/demos/freshkeep/index.html`; it is not a second project entry in primary navigation. Only the demo document is embedded. The walkthrough, captions and transcript are served from the same portfolio origin.

## Frame-policy exception

The existing global `DENY` / `frame-ancestors 'none'` policies remain in the global rule. Two exact later rules permit `SAMEORIGIN` / `frame-ancestors 'self'` for `/demos/freshkeep/demo` and `/demos/freshkeep/demo.html`, covering clean and explicit HTML URLs. Other routes retain their restrictions. Imported stable-name assets request cache revalidation.

Local browser QA applies the ordered Vercel configuration to HTTP responses and exercises the iframe under that policy. Actual Vercel header precedence, clean-URL redirects and signed-out production access still require verification after publication. No `unsafe-inline`, wildcard frame allowance or external service was introduced.

## Refresh from FreshKeep

After reviewing and testing the source showcase, run from this portfolio checkout:

```powershell
node scripts/import-freshkeep-showcase.mjs --source C:/Users/salva/orca/workspaces/freshkeep/kelpie/showcase
npm run check
```

The importer validates all inputs and existing managed copies before writing. If a copied file has been independently edited in the portfolio, it refuses to overwrite that work. It records the refreshed hashes and metadata. Adapted React/CSS portfolio components are not overwritten by asset refreshes.

## Executed verification

- `npm run check`: lint, TypeScript, Vite build, 15 prerendered portfolio pages and static checks passed. Raw preview documents have a separate exact-file/hash/dependency contract; the original page checks remain enforced for all 15 portfolio pages and unexpected HTML.
- Following the layout correction, `npm run build`, `npm run lint` and `npm run check:site` passed again.
- With the built preview at port 4182: `$env:FRESHKEEP_PREVIEW_ORIGIN='http://127.0.0.1:4182'; npm run test:browser -- --suite=freshkeep --reuse-preview` passed at **390, 1070 and 1440px**. Tests exercise separate batches, entry, rejected overspend, valid stock use, history, search, reset and Escape; no page/iframe horizontal overflow, console errors, resource failures or CSP violations were found.
- Actual MP4 playback advanced; duration was **72 seconds**, `readyState=4`, and all **8 caption cues** loaded. The transcript responded successfully. The simulated route headers allow same-origin embedding of only the demo while retaining `DENY` on `/projects`.
- Desktop and compact panel captures were visually inspected. Reports/captures remain ignored local artifacts under `output/playwright/`.
- `npm run format:check` passed for the repository. `npm run check:seo` passed production canonical/OG/sitemap, preview noindex and unconfigured noindex in isolated fixtures. The focused browser report is retained as `output/playwright/freshkeep-browser-report.json`.

The first browser run exposed iframe viewport positioning during automated clicks; the test now brings the actual phone into view rather than the entire taller panel. The visible desktop layout also exposed that viewport-based columns ignored sidebar space; the component now uses a container query. The corrected complete browser suite above passed. A one-off formatter invocation included `.gitattributes`, which has no supported parser; subsequent formatting targets recognized source files, without changing that text file.

The new `freshkeep` suite is included in the default browser runner for future verification. Before release, all sixteen Chromium suites were exercised across the full sweep and resumed focused runs: browser, enhanced, identity, interaction, editorial, nojs, csp, refinement, expansion, design, portrait, experience, layout-preview, optimization, focusloop and freshkeep. The light/dark sweeps each covered 75 route/width states. The no-JS test now checks the actual visible fallback/video/transcript rather than an obsolete gallery. The source preview's fallback was moved into the visible main area. The inline transcript link is underlined. No Android build/device or broad assistive-technology certification is claimed.

The importer mounts HTML attribute URLs under `/demos/freshkeep/` for clean-URL redirects, recording both source and mounted hashes. Module paths remain relative within the mounted directory. Stable-name resources revalidate. A clean `npm ci` reported zero vulnerabilities, and lint/static/SEO/formatting checks passed after reconciliation. Prior FocusLoop release evidence was formatted without changing its parsed JSON values.

## Publication status

The owner requested publication on the actual portfolio domain. A production candidate was built in the existing Vercel project with `--skip-domain`, retaining the previous FocusLoop deployment until verification and promotion. The reviewed candidate is `dpl_GgWBtb3KuLcaJgZ5xyLFoWU8SYnT`; rollback baseline is `dpl_5rtPfdnMps9UiKWYMNN9JgbnFNzY`. Record the final promotion and anonymous checks in `RELEASE_STATUS.md` and `FRESHKEEP_RELEASE_VERIFICATION.json`. Deployment protection for unique URLs is unchanged; public checks must target `joshuasalvacion.dev` without bypass credentials.

Published 2026-12-06: the existing production domain now serves this candidate. [FreshKeep project page](https://joshuasalvacion.dev/projects/freshkeep#product) includes the embedded preview and AVP. Source commit `1dca5d7` is pushed to `main`. Actual anonymous checks passed all 14 existing portfolio routes, all 14 FreshKeep asset hashes, same-origin-only iframe headers, clean URLs and 206 video-range delivery. Live browser tests passed the complete FreshKeep journey at 390/1070/1440px with video/captions, and separately reconfirmed FocusLoop at 320/390/768/1440px. No response interception, protection bypass or new domain was used in those checks. Hosted [Portfolio quality CI](https://github.com/slvcn-jsh/joshua-portfolio/actions/runs/47584875524) completed successfully for the source commit, including clean install, lint/type/build/static checks, SEO, all sixteen Chromium suites, Firefox/WebKit compatibility and dependency audit.
