# Procura live demo and canonical showcase package

The Procura case study presents the live procurement demonstration at
`https://procura-mauve.vercel.app` alongside its canonical 9-payload Phase 6
showcase package (`docs/procura-package-import.json`,
`src/content/generated/procura-showcase.json`).

## Visitor paths and boundaries

- The Procura home-carousel slide, project collection card, case-study header,
  and **Try the procurement workflow** showcase link to
  `https://procura-mauve.vercel.app` in a new tab with `noopener noreferrer`
  (no signup or manual password entry).
- **Watch the Procura AVP** mounts an opt-in `72 seconds` (`1280×720`)
  walkthrough recorded locally on a temporary PostgreSQL 17 cluster
  (`DEMO_MODE=1`, synthetic speech via Microsoft Zira Desktop, 16 English
  WebVTT cues, and verbatim script-free transcript at
  `/demos/procura/transcript.html`).
- Content describes the persisted request → decision → order → receiving →
  inventory → audit/reporting workflow and explicitly preserves private-source
  restrictions (`publishedSourceCommitVerified: false` over unpublished dirty
  working tree on baseline `9e83d7c`), shared fictional database boundaries
  (visitors share one workspace, `resetSupported: false`), and read-only account
  administration.

## Captures, evidence, and retired legacy assets

- **Preserved December 6 captures (`docs/procura-media-manifest.json`):**
  `public/images/projects/procura-workspace.webp` (`1440×1100`, `94,626` B) and
  `public/images/projects/procura-demo-mobile.webp` (`390×844`, `25,400` B)
  plus their three preview derivatives remain preserved byte-for-byte.
- **Preserved & canonical evidence:** Historical Dec 5/6 summary
  `public/evidence/procura-verification.json` (`3,148` B, SHA-256
  `5fda007d5079fdebbe4042d7ee11e5d8280c59747a8d9e138ab4f17cc66efcfb`) remains
  untouched, keeping local PG16 verification (`168` API/PG, `24` client, `6`
  helper, `245` ordinary browser, `24` portfolio browser), Dec 5 hosted PG18
  verification (`27` live checks on `dpl_C5TKBgoRVGe6JQYehepkrixcoKTr`), and
  5-seed DSR comparisons separate from the `2026-12-08` PG17 local AVP
  documented in `/evidence/procura-showcase-verification.json`.
- **Retired unused assets:** `public/images/projects/procura-approval.webp`,
  `public/images/projects/procura-mobile.webp`, and their three preview
  derivatives (`procura-approval-480.webp`, `procura-approval-960.webp`,
  `procura-mobile-390.webp`) have zero active consumers and have been removed
  and blocked by `scripts/check-site.mjs`.

## Verification

- `npm run test:procura-importer`
- `npm run check`
- `node scripts/browser-smoke.mjs --suite=procura`
- `node scripts/browser-smoke.mjs --suite=optimization`
