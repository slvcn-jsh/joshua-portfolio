# ResolveOps portfolio integration

The case study describes the current private ResolveOps implementation reviewed
on 6 December 2026, based on `a9d8f66` plus uncommitted application work. It replaces
the older November narrative that described worker delivery, SLA reports and the
authenticated interface as unfinished. Those capabilities now exist with local
application evidence. The public application is not deployed.

## Entry and release boundary

`ResolveOpsDemoShowcase` explains the requester → support → requester closure
journey and the private two-hour fictional workspaces. It renders a truthful
preparation state with no disabled or broken demo link while
`src/content/resolveops-demo.ts` exports `undefined`.

After hosted acceptance, replace that reviewed source value with the verified
bare HTTPS application address. Never add credentials, query strings, temporary
authentication links, localhost addresses or private network endpoints. The
value feeds the existing `Project.demoUrl` links and the dedicated **Try
ResolveOps** action. It is deliberately source-controlled rather than loaded
independently from Vite and the Node prerenderer, so static HTML and hydration
agree. No Vite environment variable or extra domain is required.

The existing Vercel portfolio remains the visitor entry. The application backend
and worker require their own approved free hosting; publishing this static case
study does not deploy them. The demonstration uses the ordinary application
source with separate data/configuration. It is not a browser simulation or an
iframe, and no global security-header exception is introduced.

Before enabling the public URL, verify restart recovery, hosted database TLS,
HTTPS/cookies, actual trusted ingress and persistent visitor admission budgets,
worker wake-up, exact approved artifact identity and anonymous visitor workflows.
Preserve the restrictions on security administration, uploads and external
integrations. Free hosting sleeps; do not describe it as always-on.

## Evidence and claims

The downloadable `public/evidence/resolveops-verification.json` is a sanitized
summary of application records, not a new execution by the portfolio. It records
the 117 unit, 129 PostgreSQL and four demo Chromium results after database setup,
the real database/browser lifecycle smoke, and the later 17 supervisor/environment
tests plus actual Nginx spoof/budget and 200/503 health-command checks.

It also preserves the latest failed resource-capped restart check. Fresh startup,
visitor flows and worker-loss handling passed under 512 MiB / 0.1 CPU, but restart
did not reach readiness within 180 seconds. The cause is unresolved. Earlier
complete results remain historical and do not establish current recovery
acceptance. Do not replace this distinction with a production-ready or live claim.

A subsequent readiness follow-up drains response bodies, replaces repeated Node
health-command startup with bounded BusyBox probing, retains stderr/container state
on failure and verifies cleanup. Focused checks pass, but the whole-container run
failed fresh-start readiness within the unchanged deadline. The private API/worker
started and public Nginx logged a cancelled 499 request. Host memory headroom after
the run was about 68 MiB and no container OOM was reported. A single cause remains
unproven; neither failure is waived by the earlier pass.

The current screenshot is the existing historical fictional preview, labeled as
such. It is not proof of the new interactive workspace or current visual parity.
Replace it only with reviewed, fully settled fictional captures and update the
asset provenance/hash records. Do not publish loading-state test captures,
private tickets, account details, database URLs, logs or application source.

## Maintenance and verification

Update only the ResolveOps entries in `project-index.ts`,
`additional-projects.ts` and route metadata in `site.ts`; retain the other project
work. `CaseStudy.tsx` mounts the dedicated showcase without changing its generic
project content API. The showcase reuses the existing layout, labels, buttons and
typography. The ordinary source remains private.

After edits, use the existing lint, type/build/static-site and SEO checks, then
verify the case study at desktop, tablet and phone widths. Check the no-URL state
has no demo CTA and no dead link; after a real URL is enabled, check the generic
and dedicated actions open the same HTTPS destination with a new-tab disclosure
and `noopener noreferrer`. Coordinate publication with concurrent Procura and
FreshKeep work before promoting the existing Vercel project. No source commit,
public promotion or application deployment is established by this document.

The focused `--suite=resolveops` Chromium check passes 19 assertions at 1440x900,
768x1024 and 390x844: pending access, no unverified launch action/private source
link, no horizontal overflow, evidence download, content without JavaScript and
no browser errors or failed resources. The historical capture remains explicitly
labeled. Public verification must run against the eventual promoted revision.
