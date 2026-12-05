# FocusLoop development showcase

Implemented locally on 2026-12-05. The owner authorized publication to the existing `joshuasalvacion.dev` portfolio on 2026-12-06. Actual release revision, deployment and live verification are recorded in `RELEASE_STATUS.md`.

## Experience

`/projects/focusloop` keeps its native screenshots and engineering case study. The product section now includes:

- An explicitly labeled browser simulation link at `/demos/focusloop/demo.html`.
- A full project preview at `/demos/focusloop/index.html`.
- An inline 86-second native-screen walkthrough, captions, written alternative and MP4 download.
- Current showcase date and native snapshot, independent from historical Android test dates.

The simulation does not run the APK. It uses sample observations, editable intentions, browser session controls, optional reflection and per-tab demo history. No Android usage, account, background reminders or native persistence is added. The video is assembled from existing independent synthetic Compose fixture captures with their test banners and local synthetic narration. It is not a live interaction recording or the owner's voice.

## Update from the native project

Review and test the source showcase first. From this portfolio checkout:

```powershell
node scripts/import-focusloop-showcase.mjs --source C:/Users/salva/orca/workspaces/FocusLoop/goby/showcase
npm run check
npm run test:browser -- --suite=focusloop
```

The importer reads only 17 explicitly reviewed public-facing files. It records hashes and milestone metadata in `docs/focusloop-showcase-manifest.json`. On refresh it first verifies existing managed assets, so it refuses to overwrite independent portfolio edits. Missing source files or mismatched video/source milestone metadata fail before copying. Native source, private records, authoring scripts and dependencies are not imported.

Imported HTML asset URLs are mounted under `/demos/focusloop/`, and imported text uses stable LF endings; both original and output SHA-256 values are recorded. This keeps assets working after Vercel's extensionless directory-index redirects and keeps reviewed bytes consistent across platforms. The demo's own brand asset resolves relative to its JavaScript module. Runtime milestone metadata is generated under `src/content/`, since `docs/` is excluded from deployment uploads. Audit provenance remains in `docs/`.

The two bundled HTML pages have a separate strict validation contract in `scripts/check-focusloop-showcase.mjs`. The existing fifteen portfolio-page metadata, heading, bootstrap, route-count and link checks remain enforced. The extra validator checks bundle file count, every asset hash, local references, module imports and milestone agreement. Static runtime assets are protected against Git line-ending conversion by `.gitattributes`.

The portfolio's global Vercel CSP and frame policy remain unchanged. The interaction opens on a dedicated same-origin page in a labeled new tab, retaining the case study and avoiding the host's cross-document transition into a separate static experience. No iframe security exception or backend is added. Do not set `Project.demoUrl` for this simulation: existing generic buttons call that a live demo of the project, while this case needs the explicit browser-simulation label.

## Local browser verification

The `focusloop` suite checks the new case-study panel at 320/390/768/1440px, actual video playback and English captions, complete browser interaction, source disclosures, resource failures and the existing production CSP applied to local responses. It is included in the default browser suite.

If port 4173 is occupied, use a different port for this focused suite:

```powershell
$env:PORTFOLIO_PREVIEW_PORT = '4180'
npm run test:browser -- --suite=focusloop
```

Use `--engine=firefox` or `--engine=webkit` for the same focused workflow in those engines. Older suites still name port 4173 explicitly, so use the default port for them. Do not stop another application's server simply to free the port.

After an authorized release, run `npm run test:browser -- --suite=focusloop --live` for anonymous checks against `https://joshuasalvacion.dev`. This mode does not intercept or rewrite production responses. It verifies actual media, captions, demo controls and extensionless routes. Focused reports use `output/playwright/[live-]focusloop-<engine>-report.json`.

## Ancillary validation fixes

Windows `core.autocrlf=true` had converted the reviewed Procura/ResolveOps SVGs to CRLF, breaking existing byte hashes. Their LF bytes were verified against both Git HEAD and the existing manifest before restoration. `.gitattributes` pins that representation; the existing hash checks are unchanged.

The pre-existing development lockfile contained advisories for transitive `cross-spawn` and `minimatch`. Only those allowed dependency versions were refreshed (`7.1.2` and `11.0.10`), without changing direct dependencies. npm audit subsequently reported zero vulnerabilities. These toolchain fixes are separate from FocusLoop's native implementation.

## Limits

Portfolio tests do not refresh native physical-device evidence, prove behavioral effectiveness, certify accessibility, or certify a production release. Review synthetic narration pronunciation and the visual preview before public publication. Historical Android manual-accessibility, fold/resize, recovery and reminder-delivery limitations remain stated in the case study.
