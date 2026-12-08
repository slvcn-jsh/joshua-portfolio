# ResolveOps portfolio integration

The case study presents the live ResolveOps portfolio demonstration at
`https://resolveops-2vpc.onrender.com`, tested at published `main` revision
`a52efee` (verified 6 December 2026), alongside a canonical 9-payload showcase
package assembled at documentation-only baseline `23e28a7` (`showcase/` in the
ResolveOps repository).

## Entry and release boundary

`ResolveOpsDemoShowcase` explains the requester → support → requester closure
journey, the private two-hour fictional workspaces, and the opt-in **Watch the
ResolveOps AVP** presentation (`82 seconds`, `1280×720`, synthetic speech
narration via Microsoft Zira Desktop, 17 English WebVTT cues, and verbatim
script-free transcript at `/demos/resolveops/transcript.html`). Because
`src/content/resolveops-demo.ts` exports the verified bare HTTPS URL
(`https://resolveops-2vpc.onrender.com`), both the case-study header action
(**Live demo**) and the dedicated showcase action (**Try ResolveOps**) link to
the same destination with `target="_blank"`, `rel="noopener noreferrer"`, a
new-tab screen-reader disclosure, and a free-hosting cold-wake disclosure.

The existing Vercel portfolio remains the visitor entry, while the application
backend and separate worker run on Render Free (Ohio) backed by a dedicated
isolated Neon Free database (`resolveops_demo`) using fictional data only. It is
not a browser simulation or an iframe, and no global security-header exception
is introduced (`/demos/resolveops/(.*)` uses `Cache-Control: public, max-age=0, must-revalidate`).

## Captures, evidence, and retirement of legacy preview

- **Canonical 9-payload package (`docs/resolveops-package-import.json`, `src/content/generated/resolveops-showcase.json`):**
  Imports the 81.9 s MP4 AVP, poster, 17-cue WebVTT, overview stylesheet,
  metadata sidecar, verbatim transcript, two 2026-12-08 local disposable-instance
  captures (`resolveops-current-workspace.webp` at `1440×900` and
  `resolveops-current-mobile.webp` at `390×844` plus responsive preview
  derivatives), and sanitized producer evidence at
  `/evidence/resolveops-showcase-verification.json`.
- **Scope separation:** Tested revision `a52efee` (CI runs `47615196672`,
  `47615196666`, `47615633719`, 117 unit + 129 PostgreSQL integration + 4 demo
  Chromium tests, and 2026-12-06 hosted acceptance), local disposable-instance
  2026-12-08 media captures (temporary PostgreSQL cluster, not hosted-behavior
  evidence), and docs-only packaging baseline `23e28a7` are attributed
  separately.
- **Preserved historical record & retired preview:** Historical
  `public/evidence/resolveops-verification.json` (`6,501` B, SHA-256
  `9dc2bf668f2c294fc29e31239aa882cf282ec02e6eea86a40f208f7232392f6e`) remains
  untouched. The superseded historical React preview
  `public/images/projects/resolveops-queue.webp` and its `480`/`960` preview
  derivatives have been retired and blocked from shipping. Do not publish
  private tickets, raw visitor IPs, credentials, database URLs, or private
  source links.

## Maintenance and verification

Re-import canonical producer updates via `node scripts/import-resolveops-showcase.mjs --source <showcase-dir>`, update lightweight card fields in `src/content/project-index.ts` to match `src/content/generated/resolveops-showcase.json` (enforced by `scripts/check-showcase-contract.ts`), and verify with:

- `npm run test:resolveops-importer`
- `npm run check`
- `node scripts/browser-smoke.mjs --suite=resolveops`
- `node scripts/browser-smoke.mjs --suite=optimization`
