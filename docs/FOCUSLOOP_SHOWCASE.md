# FocusLoop development showcase

Implemented locally on 2026-12-05 and standardized under the Phase 6 canonical 21-payload showcase contract on 2026-12-08. Historical release and live verification from December 6 are preserved unchanged in `docs/FOCUSLOOP_RELEASE_VERIFICATION.json`.

## Experience

`/projects/focusloop` keeps its native screenshots, engineering case study, and sanitized verification record (`/evidence/focusloop-verification.json`). The Experience section includes:

- An embedded same-origin browser simulation (`/demos/focusloop/demo.html`, `1100` px frame height) with explicit Retry and Reset preview controls, plus a labeled full-view link and project preview microsite (`/demos/focusloop/index.html`).
- An inline 86.02-second native-screen walkthrough (`1280×720` H.264/AAC MP4), 22 English WebVTT cues, a standalone verbatim HTML transcript (`/demos/focusloop/media/transcript.html`), a collapsible six-item spoken summary, and an MP4 download.
- Separate attribution for historical native verification (`2026-11-17`, tested commit `6ce5755`), approved media/native snapshot (`0.3-native-ui` / `ac54d8d`, assembled `2026-12-05`), and packaging inputs (`observedDeployedRevision: null`).

The simulation does not run the APK. It uses sample observations, editable intentions, browser session controls, optional reflection, and memory-only demo state. No Android usage permission, account, background reminders, or native persistence is added. The video is assembled from independent synthetic Compose fixture captures with original test banners and local synthetic speech, not a continuous live recording or the owner's voice.

## Update from the canonical producer package

Assemble and validate the canonical 21-payload package in FocusLoop first, then run from this portfolio checkout:

```powershell
node scripts/import-focusloop-showcase.mjs --source <FocusLoop canonical package directory> --dry-run
node scripts/import-focusloop-showcase.mjs --source <FocusLoop canonical package directory>
npm run test:focusloop-importer
npm run check
node scripts/browser-smoke.mjs --suite=focusloop
```

The importer (`scripts/lib/focusloop-showcase-package.mjs` over shared `scripts/lib/showcase-package-common.mjs`) enforces canonical two-space LF `manifest.json` serialization, regular-file allowlist and symlink/junction containment, `utf8-lf` encoding without BOM, text-wide private-repo and secret hygiene (`sourcePublic: false`), lossless `focusloop-html-mount-v1` mounting across `index.html`, `demo.html`, and `media/transcript.html`, independent `P5-M01` prior-state reconstruction across all 21 targets and four deterministic LF outputs (`src/content/generated/focusloop-showcase.json`, `src/content/focusloop-milestone.json`, `docs/focusloop-showcase-manifest.json`, `docs/focusloop-package-import.json`), and staged rollback.

Runtime metadata (`src/content/focusloop-metadata.ts`) loads lazily only in `showcase-contract.ts`, `additional-projects.ts`, and `FocusLoopShowcase.tsx` so initial homepage JavaScript stays strictly below the 325,000-byte budget.

`scripts/check-focusloop-showcase.mjs` validates all 18 bundle files under `demos/focusloop/`, HTML structure and local link/fragment resolution across all three HTML documents, `.mjs` imports, LF-only JSON outputs, 21-payload raw/mounted/`public`/`dist` parity, and sanitized evidence agreement.

`vercel.json` preserves global `X-Frame-Options: DENY` and `frame-ancestors 'none'` across the portfolio, scoping `X-Frame-Options: SAMEORIGIN` and `frame-ancestors 'self'` strictly to `/demos/focusloop/demo` and `/demos/focusloop/demo.html`, plus `Cache-Control: public, max-age=0, must-revalidate` on `/demos/focusloop/(.*)`.

## Local browser verification & known limitations

- `scripts/focusloop-qa.js` verifies 320/390/768/1440 px case-study layouts, embedded simulation loading and `Reset preview`, 86-second video playback with English WebVTT cues, the 8-chapter verbatim HTML transcript, `/evidence/focusloop-verification.json`, Quick Explore (`Overview`, `Watch`, `Try`), standalone demo flow, clean URLs, and production headers with zero runtime errors or CSP violations.
- **P5-L01 / WebKit:** WebKit caption-track default-disabled behavior and native-media/CSP stylesheet diagnostics remain a documented deferred limitation; do not weaken CSP or suppress strict console assertions.
- **Windows WebKit transcript Tab traversal:** Direct Tab traversal on Windows WebKit standalone transcript links remains unverified as documented in the FocusLoop producer acceptance report; programmatic anchor focus and Enter activation are tested instead.
- **P7-LINUX & P7-LINK:** Remain explicitly open, unverified, and release-blocking Phase 7 gates. Native physical-device, TalkBack, folding, and alarm-delivery checks remain separate Android responsibilities.
