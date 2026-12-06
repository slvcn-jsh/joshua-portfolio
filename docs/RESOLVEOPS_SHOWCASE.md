# ResolveOps portfolio integration

The case study presents the live ResolveOps portfolio demonstration at
`https://resolveops-2vpc.onrender.com`, built from published `main` revision
`a52efee` and verified on 6 December 2026.

## Entry and release boundary

`ResolveOpsDemoShowcase` explains the requester → support → requester closure
journey and the private two-hour fictional workspaces. Because
`src/content/resolveops-demo.ts` exports the verified bare HTTPS URL
(`https://resolveops-2vpc.onrender.com`), both the case-study header action
(**Live demo**) and the dedicated showcase action (**Try ResolveOps**) link to
the same destination with `target="_blank"`, `rel="noopener noreferrer"`, a
new-tab screen-reader disclosure, and a free-hosting cold-wake disclosure. The
value is source-controlled so Vite and the Node prerenderer stay aligned.

The existing Vercel portfolio remains the visitor entry, while the application
backend and separate worker run on Render Free (Ohio) backed by a dedicated
isolated Neon Free database (`resolveops_demo`) using fictional data only. It is
not a browser simulation or an iframe, and no global security-header exception
is introduced.

## Evidence and claims

The downloadable `public/evidence/resolveops-verification.json` is a sanitized
summary of reviewed application and hosted-acceptance records, not a fresh
execution by the portfolio. For published `main` revision `a52efee`:

- **Exact-revision CI:** `foundation-checks` (`47615196672`) and
  `portfolio-demo` (`47615196666` / `47615633719`), including 18
  supervisor/environment checks and real Nginx ingress/privacy checks.
- **Public HTTP smoke:** `/api/health`, `/api/health/ready`, `/api/health/demo`,
  `/api/v1/demo/info`, and `/api/v1/releases/current` (`a52efee`) return 200;
  two visitors receive separate workspaces, Secure/HttpOnly/SameSite host
  cookies, cross-visitor 404, real lifecycle/audit/outbox updates, and scoped
  reset.
- **Provider sleep/wake recovery:** 15-minute idle shutdown confirmed in
  provider logs; next wake request started a new instance in 40.5 seconds (single
  drill, not an uptime or performance promise) with preserved session/ticket and
  post-wake worker processing.
- **Trusted ingress & spoof resistance:** 24 verified CIDRs (`127.0.0.1/32`,
  `10.0.0.0/8`, official Cloudflare IPv4/IPv6 ranges) configured with temporary
  `DEMO_INGRESS_DIAGNOSTICS` returned to `0`. Read-only Neon verification
  confirms `demo-ip:127.0.0.1` and forged/proxy buckets stay unchanged while
  ordinary and forged-header entries bill the canonical visitor-IP bucket
  (probed from one operator network alongside CI's multi-IP Nginx fixture).
- **Hosted browser acceptance:** human-paced Playwright Chromium smoke passes at
  `1440x900`, `768x1024`, and `390x844` (landing, keyboard entry, all three role
  dashboards with zero overflow, `What's new` `0.6.0` / `Build a52efee`, blocked
  settings/webhooks, full ticket lifecycle, reset modal with `Escape` and
  confirmed replacement, zero `pageerror`, zero `5xx`). Headless Chromium does
  not establish Safari/VoiceOver or Canva visual parity.

The current screenshot remains the labeled historical fictional preview and
retains its SHA-256 integrity entry in `docs/preview-asset-manifest.json`. Do
not publish private tickets, raw visitor IPs, credentials, database URLs, or
private source links.

## Maintenance and verification

Update only the ResolveOps entries in `resolveops-demo.ts`, `project-index.ts`,
`additional-projects.ts`, `public/evidence/resolveops-verification.json`, and
`scripts/resolveops-qa.js`; retain the other project work.

After edits, run `npm run format:check`, `npm run check`, `npm run check:seo`,
`node scripts/browser-smoke.mjs --suite=resolveops`, and
`node scripts/browser-smoke.mjs --suite=expansion`. The `--suite=resolveops`
Chromium check verifies at `1440x900`, `768x1024`, and `390x844` that both
**Live demo** and **Try ResolveOps** target `https://resolveops-2vpc.onrender.com`
with `noopener noreferrer` and new-tab disclosure, sleep expectation is shown,
no private source link exists, no horizontal overflow occurs, the evidence JSON
reports `publicDemo.status === 'live'` and `cleanPublishedRevisionVerified === true`,
no-JS fallback works, and zero runtime errors or failed resources occur.
