# Release status

## Current production release — Procura integration and coordinated showcases, December 6, 2026

- Public portfolio: **https://joshuasalvacion.dev**. Procura is integrated at **https://joshuasalvacion.dev/projects/procura#product**, with live-demo links on its home-carousel slide, project card and case-study page. The owner authorized implementation and publication to this existing site.
- Runtime revision: `e3c2cf6cd26fb82ea3099cc20d530533877d3403`, pushed to `main`. It preserves the latest FreshKeep release (`1dca5d7` and `b37adeb`) and FocusLoop, and includes the separately authorized ResolveOps portfolio update with truthful pending application access. No ResolveOps application URL was enabled.
- Promoted deployment: `dpl_G9p8SvhMiuZd4yJ9pcHwZyEUZ5mN`, READY, unique URL https://joshua-portfolio-j2fqow4c8-joshua-salvacions-projects.vercel.app. The candidate was built with production settings and `--skip-domain`, inspected through existing deployment protection, then promoted only after exact-revision CI succeeded. No project, domain, DNS, plan or protection policy changed.
- Hosted [feature-branch Portfolio quality](https://github.com/slvcn-jsh/joshua-portfolio/actions/runs/47585981557) and [main Portfolio quality](https://github.com/slvcn-jsh/joshua-portfolio/actions/runs/47586723466) both passed for that exact revision: clean install, lint/types/build/static checks, SEO, all **18 Chromium suites**, Firefox/WebKit compatibility, artifacts and audit. A redacted Gitleaks scan found no leaks; full audit reported zero known vulnerabilities. The earlier local merge-marker mistake was corrected before any push or deployment.
- Anonymous production checks passed all fourteen portfolio routes, headers, canonical URLs, sitemap/robots, true404s, approved resume/certificate/media hashes, immutable assets and theme bootstrap. Procura's two reviewed synthetic captures and three responsive derivatives match their manifests. Source remains private; public verification is a sanitized, dated summary.
- Actual live Procura browser verification passed **51 assertions** at320/390/768/1440px, including case/card/home CTAs, keyboard/image-viewer behavior, shared-data/no-signup guidance and evidence, with zero page errors or failed resources. Production responses were not intercepted. The local suite separately passed53 assertions, including a controlled external-popup safety check.
- Live ResolveOps portfolio checks passed19 assertions, preserving the pending-access state and avoiding an unverified demo link. Live FocusLoop checks passed video playback/captions and the complete demo journey; an initial disclosure-click timeout remains recorded, followed by an unchanged successful rerun. Live FreshKeep checks passed at390/1070/1440px, with actual72-second media, eight caption cues, independent batches and use/history/search/reset behavior. All fourteen FreshKeep public assets, framing rules, clean URLs and206 video range checks passed.
- Evidence: [PROCURA_PORTFOLIO_RELEASE_VERIFICATION.json](PROCURA_PORTFOLIO_RELEASE_VERIFICATION.json), [PROCURA_SHOWCASE.md](PROCURA_SHOWCASE.md), [RESOLVEOPS_SHOWCASE.md](RESOLVEOPS_SHOWCASE.md) and the refreshed FreshKeep verification record. Later documentation-only commits record these results without changing the deployed application source. Application test counts in the public Procura case study remain attributed to December5; the portfolio task does not claim new private application test executions.
- The first candidate upload failed authorization before deployment. Read-only account/project checks refreshed the session; the explicitly scoped retry succeeded. No credential, role or access-policy change was made. Local Windows whole-repository formatting reports pre-existing style/checkout warnings; changed files passed scoped formatting. Hosted action-runtime deprecation annotations remain visible and did not fail the gates.
- Rollback target: FreshKeep deployment `dpl_GgWBtb3KuLcaJgZ5xyLFoWU8SYnT`. No old deployment was deleted. The ten-file clean-baseline snapshot is preserved externally under `before-procura-20261205T163728769Z`. Publication was coordinated through Orca; all app identities and private data remain outside the portfolio.

## Current production release — FreshKeep showcase, December 6, 2026

- Existing public portfolio: **https://joshuasalvacion.dev**. FreshKeep is embedded in its existing case study at **https://joshuasalvacion.dev/projects/freshkeep#product**; no separate website or domain was created.
- Application source: `1dca5d7`, pushed to `main`, preserving the preceding `ee899aa` / FocusLoop release. The ready candidate was built from these reviewed working-tree changes before the feature commit; deployment metadata records its `ee899aa` baseline and working-tree status rather than falsely claiming a different Git source revision.
- Promoted deployment: `dpl_GgWBtb3KuLcaJgZ5xyLFoWU8SYnT`, READY, unique URL https://joshua-portfolio-my0pgtz4f-joshua-salvacions-projects.vercel.app. Production target and owner/project were verified before publication. The public alias was switched only after local verification; unique deployment protection was not changed.
- The existing project still has no Git connection. Publication used its authenticated CLI, followed by promotion; pushing Git alone does not publish this project. No DNS, registrar, plan, access protection or global security allowance was changed.
- FreshKeep uses one same-origin demo iframe, with exact `/demos/freshkeep/demo[.html]` frame-policy exceptions; other pages retain `DENY` / `frame-ancestors 'none'`. Its 72-second AVP is clearly labeled as independent synthetic native screen captures, not a live interaction recording.
- Pre-release verification: clean install reported zero vulnerabilities; lint, type/build, both showcase hash validators, site checks, SEO fixtures and formatting passed. All sixteen Chromium suites passed across the full sweep and resumed suites. The light and dark sweeps each covered 75 route/viewport states. The broader checks found and resolved a missing transcript-link underline and the visible no-JS fallback; no failed assertion was suppressed.
- Anonymous production verification passed all fourteen portfolio routes, canonical/sitemap/robots, security headers, genuine 404s, approved media/PDF integrity, immutable application assets and theme bootstrap. All fourteen FreshKeep public files matched the reviewed hashes and sizes; clean URLs worked, demo framing was same-origin-only, and the video returned 206 for a range request. See `FRESHKEEP_RELEASE_VERIFICATION.json`.
- Actual live FreshKeep browser interaction passed at 390/1070/1440px, including independent batches, entry, over-consumption rejection, stock use/history/search/reset/Escape, actual MP4 playback and eight caption cues. Live FocusLoop checks also passed at 320/390/768/1440px, preserving its previous functionality. These live tests used no response interception or authentication bypass.
- Hosted [Portfolio quality CI for `1dca5d7`](https://github.com/slvcn-jsh/joshua-portfolio/actions/runs/47584875524) completed successfully: clean install, lint/type/build/static checks, SEO fixtures, all sixteen Chromium suites, Firefox/WebKit compatibility, artifact upload and dependency audit. This is confirmed hosted evidence in addition to the separate local and live-production checks.
- Rollback: the previous FocusLoop production deployment remains `dpl_5rtPfdnMps9UiKWYMNN9JgbnFNzY`. No old deployment was deleted. The integration stash was retained as a local recovery copy; unrelated Procura/ResolveOps work in the `char` worktree was not deployed.

## Previous production release — FocusLoop showcase, December 6, 2026

- Primary public portfolio: **https://joshuasalvacion.dev**. The owner authorized
  publishing the completed FocusLoop showcase to this existing project.
- Runtime revision: `db9e72a5c55fc14a290aa5a7a3e23214dbd643df`, pushed to `main`.
- Production deployment: `dpl_5rtPfdnMps9UiKWYMNN9JgbnFNzY`, READY. Unique URL:
  https://joshua-portfolio-2q2h0otzi-joshua-salvacions-projects.vercel.app.
- The candidate was built with production settings and `--skip-domain`; the
  existing public release remained in place until clean CI completed. The same
  ready deployment was then promoted to the existing domain. No project, domain,
  DNS, plan, global security policy or production access setting was added/changed.
- Public entry: https://joshuasalvacion.dev/projects/focusloop#product.
  Interactive sample-data simulation: https://joshuasalvacion.dev/demos/focusloop/demo.
  Full showcase: https://joshuasalvacion.dev/demos/focusloop.
- The native Android build remains separate. The 86-second captioned walkthrough
  uses independent synthetic native captures and local synthetic narration, with
  source labels and no live-recording or behavioral-effectiveness claim.
- Hosted [Portfolio quality run](https://github.com/slvcn-jsh/joshua-portfolio/actions/runs/47540840880)
  completed successfully: clean install, lint/type/build/static validation, SEO,
  all fifteen Chromium suites, Firefox/WebKit compatibility, artifact upload and
  dependency audit. Local targeted checks also passed in all three engines.
- Anonymous production checks passed for all fourteen existing routes, security
  headers, canonical/sitemap/robots, real 404s, existing reviewed media and approved
  document hashes, immutable assets and exact theme bootstrap. All seventeen new
  showcase assets passed SHA-256, size and MIME checks. Video byte-range serving
  returned 206; both extensionless preview routes loaded correctly.
- Actual live FocusLoop browser checks passed in Chromium, Firefox and WebKit at
  320/390/768/1440px: inline video/captions, complete demo session journey,
  optional reflection, original-plan preservation and clean routes. No response
  interception, authentication bypass, runtime error or failed resource was used
  or observed in these live tests. See `FOCUSLOOP_RELEASE_VERIFICATION.json`.
- Runtime metadata lives in `src/content/`; audit documents remain excluded from
  Vercel uploads. Importing the HTML mounts asset URLs under the demo path so the
  existing clean-URL rules work. Imported text uses stable LF bytes and records
  source and output hashes. No private Android source or usage data was uploaded.
- A redacted staged Gitleaks scan found no leaks; npm audit reported zero
  vulnerabilities after the two previously recorded transitive development fixes.
- Rollback target remains the prior ready deployment
  `dpl_9uJkjeKJSfkFUcveTkc3GaGtnCGr`. A complete-history pre-release bundle at
  `output/backups/portfolio-before-focusloop-2026-12-06.bundle` was verified locally.
  Rollback, if needed, uses the existing authenticated CLI and scope; no history
  reset or DNS change is needed. The historical domain-cutover records below are
  preserved.
- Git integration remains unconnected; the authorized direct Vercel deployment
  path was used. Later release-note commits are documentation-only and do not
  change the tested deployment's runtime assets.

Native physical-device, TalkBack, real fold/resize, recovery and reminder-delivery
checks remain separate Android responsibilities. Browser checks and a portfolio
presentation are not native release certification or effectiveness evidence.

## Previous production release — custom domain, November 21, 2026

- Primary public portfolio: **https://joshuasalvacion.dev**.
- Domain registered by the owner at Name.com and explicitly attached to the
  existing Vercel `joshua-portfolio` project, ID
  `prj_9vPtkBnSpTxz4cpzBAxvi2x0808A`. No other project was changed.
- Name.com remains the DNS provider; the owner saved the two root A records
  `216.198.79.1` and `64.29.17.1`. Project-scoped verification now reports
  `configured-correctly`, attached and verified, with no conflicts.
- Vercel automatically issued the managed `joshuasalvacion.dev` certificate with
  automatic renewal enabled. Anonymous browser verification confirms hostname
  match and TLS 1.3. No separate SSL/hosting product was purchased and no TLS
  validation was disabled. The brief initial connection failure ended after the
  managed certificate was provisioned; no DNS workaround was needed.
- Production `SITE_URL` is now `https://joshuasalvacion.dev`. A fresh production
  build uses this origin for canonical/OG/social-image URLs, robots and the
  fourteen-entry sitemap. Preview/unconfigured noindex behavior is preserved.
- Deployment source revision: `ad13d78ad44acfc4804a09f8a1fa45ae4a827f70`.
  Application JS/CSS hashes are unchanged from the verified portfolio checkpoint;
  the source changes are the approved example origin, README and live-test target.
- Deployment: `dpl_9uJkjeKJSfkFUcveTkc3GaGtnCGr`, READY. Unique address:
  https://joshua-portfolio-dyfjqg9mh-joshua-salvacions-projects.vercel.app.
  Use the primary domain for anonymous access; deployment protection can apply to
  the unique address.
- The old public host `joshua-portfolio-phi-lemon.vercel.app` has a project-domain
  redirect to `joshuasalvacion.dev`, status 308. Anonymous checks confirm root,
  project and resume paths plus query strings are preserved; a followed project
  link ends at the matching `.dev` page without a loop. The unrelated generated
  aliases and prior immutable deployments were not removed.
- `npm run check`, `npm run check:seo`, repository formatting and diff checks pass.
  Public `check-deployment.mjs https://joshuasalvacion.dev` passes all fourteen
  routes, security headers, canonical/sitemap/robots, genuine page/asset 404s,
  reviewed media/approved PDF integrity, verification records, immutable caching
  and exact theme bootstrap. Additional canonical/OG/social-image checks pass.
- Anonymous live Chromium suite passes 28 route/viewport states at the `.dev`
  origin, with no browser/policy errors: themes, project/image dialogs, filters,
  scenarios, recording playback, mobile navigation and downloads. Separate
  390/1440px checks pass actual theme controls, one/docked feedback launcher,
  draft retention, absence of Copy message, focus return and intercepted form
  acknowledgments. No real email was sent; inbox activation/receipt remain unverified.
- The original backup tag `portfolio-checkpoint-2026-11-21` and complete-history
  local bundle are preserved. No application repository, project UI, resume,
  registrar contact details, account plan or nameserver was changed in this cutover.
- Completed-domain source/configuration record:
  `portfolio-domain-launch-2026-11-21`. A separate complete-history local bundle is
  saved at `output/backups/joshua-portfolio-domain-2026-11-21.bundle`; the earlier
  pre-cutover bundle was not overwritten. The follow-up release record is docs-only
  and skips repeating CI; deployment source remains `ad13d78`.

Future changes: keep domain renewal under the owner's Name.com account and preserve
these DNS records while hosting on this Vercel project. Re-check live Vercel
recommendations before changing them. To roll back a future domain cutover, first
remove/update the old-host redirect and restore the desired production `SITE_URL`,
then rebuild and verify; restoring Git files alone does not revert external DNS,
environment variables or project-domain settings. Never reset a dirty worktree to
restore a backup.

## Previous production release — before custom-domain cutover, November 21, 2026

- Owner explicitly authorized backup, GitHub publication, production deployment and
  the `joshuasalvacion.dev` setup on November 21. The owner subsequently confirmed
  registration. The domain is explicitly assigned to `joshua-portfolio` in Vercel;
  external DNS setup remains pending as recorded below.
- Runtime revision: `d5142c7f9c058797dcd25d5a706052851dd80542`, pushed to `main`.
- Recoverable source snapshot: annotated tag `portfolio-checkpoint-2026-11-21`,
  also pushed. [Browse the checkpoint](https://github.com/slvcn-jsh/joshua-portfolio/tree/portfolio-checkpoint-2026-11-21)
  or [download its source ZIP](https://github.com/slvcn-jsh/joshua-portfolio/archive/refs/tags/portfolio-checkpoint-2026-11-21.zip).
  A complete-history bundle was created and verified at ignored local path
  `output/backups/joshua-portfolio-2026-11-21.bundle` (4629898 bytes). No environment
  or credential files were added to Git. Restore by cloning the bundle/tag into
  a new folder; do not reset a dirty working tree to recover it.
- Vercel deployment: `dpl_GhjkVGLiyf9r2hBmrUh9izQUsxH4`, READY.
- Public address: https://joshua-portfolio-phi-lemon.vercel.app.
- Unique deployment: https://joshua-portfolio-46nw6p2rk-joshua-salvacions-projects.vercel.app.
  Use the public alias for anonymous access; unique deployment protection may apply.
- Anonymous HTTP verification passes: fourteen content routes, canonical/OG/sitemap/
  robots, configured security headers (including FormSubmit connectivity), real
  missing-page/asset 404s, unchanged approved resume/certificates/media, test records,
  immutable assets and exact theme bootstrap. Anonymous Chromium live checks pass
  28 route/viewport states plus homepage themes/project selection, evidence dialogs,
  filtering, scenario controls, recording playback, mobile navigation and downloads.
  No browser or policy errors were recorded. No real email was submitted.
  Separate 390/1440px live checks also pass the actual theme button, one launcher,
  desktop sidebar docking, absence of Copy message, close/reopen draft retention,
  focus return and one intercepted submission each. Provider requests were mocked;
  these results do not verify activation or inbox delivery.
- The fresh [GitHub quality run](https://github.com/slvcn-jsh/joshua-portfolio/actions/runs/44879578661)
  passes clean install, build/static/SEO checks, all fourteen Chromium suites,
  Firefox/WebKit compatibility, artifact upload and the dependency audit on Linux.
  Direct Vercel deployment was used because this project still has no connected
  Git integration. The release-record follow-up changes only documentation and
  skips repeating CI; it does not change the tested/deployed runtime checkpoint.
- Existing production `SITE_URL` was retained. No canonical URL, primary-host
  redirect, DNS or nameserver was prematurely changed to an unregistered address.
  The registry RDAP lookup returned HTTP 404 / `joshuasalvacion.dev not found` on
  November 21; that is not a checkout availability, price or benefit-eligibility
  guarantee. The owner subsequently confirmed Name.com registration. The domain
  was added to the named portfolio project; TLS/DNS validation is still pending.
- FormSubmit inbox activation and real delivery are still unverified. The resume
  is still publicly downloadable. No application repository, backend or live-demo
  URL was changed in this release.

### Domain connection — project assigned, Name.com DNS action required

On November 21, the owner confirmed completed registration of
`joshuasalvacion.dev`. `vercel domains add joshuasalvacion.dev joshua-portfolio`
assigned it to project `prj_9vPtkBnSpTxz4cpzBAxvi2x0808A` in the existing
`joshua-salvacions-projects` account. Verification explicitly against that project
reports attached/ownership-verified, but invalid DNS configuration. This is not a
random project assignment and is not yet a working HTTPS domain.

Current external nameservers are Name.com's. The root A record still resolves to
parking IP `91.195.240.94`. Vercel's live project-scoped recommendation at this
checkpoint is two root A records: `216.198.79.1` and `64.29.17.1`. The owner must
replace the parking root A record with these in Name.com DNS management, preserving
unrelated email/TXT/subdomain records. Do not change nameservers as well as adding
these records. These are date-specific recommendations; re-run verification before
reusing them for a future reconfiguration.

No registrar credentials were requested or accessed, and no registrar DNS edits
were performed by the agent. No separate SSL product was purchased. Vercel's
automatic certificate provisioning still requires valid propagated DNS. The old
public Vercel address, production `SITE_URL`, deployment and redirects are unchanged
until the `.dev` site is verified working. Next: owner saves DNS, then verify DNS,
certificate and all portfolio routes before canonical/redirect cutover.

### Student benefits worth considering next

Research checked November 21 against the [GitHub Student Developer Pack](https://education.github.com/pack).
Offers, individual eligibility and redemption/expiry must be checked in the owner's
account before activation. These are recommendations, not installed integrations:

| Benefit currently listed                                        | Useful next step for these projects                                                         |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Polypane: individual plan for one year                          | Manual responsive and accessibility review alongside existing automated checks.             |
| LambdaTest: Live plan for one year                              | Broader browser/OS checks; confirm the included device access before relying on it.         |
| Azure: $100 credit and selected services, eligible students 18+ | Evaluate hosting an actual project backend once it works locally; set cost limits first.    |
| Sentry: student error/performance monitoring allowance          | Consider after app release; review data filtering and privacy before instrumentation.       |
| JetBrains: student subscription, renewable annually             | Professional Python/backend IDE tools; Android Studio itself does not require this benefit. |

Priority is this repository's assessment: use testing benefits first, then choose
backend hosting to fit the finished application, not to consume a credit. Do not
replace SQLite or add a managed database simply because another offer exists.
No new cloud resources, subscriptions, monitoring SDKs, cookies or session replay
were activated. Check trial/renewal obligations before redeeming any benefit.

For domain redemption, use [Name.com's official student instructions](https://www.name.com/support/articles/360036364834-signing-up-for-github-student-developer-pack):
start logged out of Name.com, enter via the GitHub Education offer, authenticate
with GitHub, select the domain, then sign in to Name.com at checkout. Leave the
automatically applied student promotion intact. Verify a zero first-year total,
renewal terms, valid registrant details and any privacy options. Do not buy hosting
or a separate SSL product for the current Vercel site.

## Earlier local implementation — November 21, 2026 (before publication above)

Latest selected-plan implementation: earlier authentic case captures, explicit
internship positioning, two featured starting projects with all six retained,
responsive preview assets, larger metadata/controls, one sidebar-docked desktop
feedback launcher, removal of Copy message, page/content code splitting, CSS
ownership cleanup and Firefox/WebKit compatibility gates. Skills redesign,
supporting-page storytelling and application/live-demo development remain deferred.
No resume content was changed. See the newest QA section for measured results.

### Domain decision — researched, not configured

Recommendation: obtain an eligible student `.dev` domain, but **keep Vercel as the
host**. A domain is an address, not a hosting provider; receiving it through GitHub
Education does not require deploying on GitHub Pages. No domain was purchased,
registered or transferred, and no DNS or production settings were changed.

The current [GitHub Student Developer Pack](https://education.github.com/pack)
lists a Name.com offer including selected `.dev` names. This is separate from
Namecheap's `.me` offer. [Name.com's own benefit description](https://github.com/namedotcom/student-pack)
says the first registration year is free, not lifetime registration. Student
eligibility, redemption status, name availability, premium-name exclusions and the
actual renewal/auto-renew terms must be checked in the owner's account/checkout;
none can be confirmed from the repository. Do not commit to an unverified price.

[Vercel supports attaching an existing custom domain](https://vercel.com/docs/domains/working-with-domains/add-a-domain).
The registrar can remain Name.com. Use the DNS records shown for this project in
Vercel, not an assumed universal IP address. The address change alone does not
alter the deployed HTML, CSS, layout or features. It gives a portable branded
address, not an automatic speed or search-ranking improvement. Risks are renewal
cost, losing the name through expiry, and DNS/certificate mistakes during cutover.
Google Registry confirms that [.dev requires HTTPS and a certificate](https://www.registry.google/domains/dev/)
before browsers will load it; verify TLS before redirecting existing traffic.

[GitHub Pages is static hosting](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages)
and [also accepts custom domains](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/about-custom-domains-and-github-pages).
This prerendered site could be adapted to it, but there is no need to migrate to
claim the domain. A migration would require a deployment workflow, verification of
extensionless nested URLs/404 handling and root-relative assets (especially on a
repository-path URL). The current `vercel.json` headers/redirect configuration
would not configure Pages. Both choices still depend on FormSubmit for the present
email feature; the domain itself provides neither an inbox nor a backend. Future
application backends would need their own hosting; Pages does not run them.
Moving now adds setup and regression risk without a demonstrated benefit for this
site. Keeping the current Vercel build, previews and configuration is the lower-risk
option; this recommendation is an assessment of this repository, not a universal
claim that Vercel is faster or always cheaper.

After separate authorization and a domain choice: redeem the benefit, check renewal
terms, attach the domain in Vercel, configure the displayed DNS records, verify TLS
and all direct routes, set the intended primary-host redirect, rebuild with the
approved production `SITE_URL`, and verify canonical/OG/sitemap plus real FormSubmit
delivery from the new origin. Retain the existing host until those checks pass.

### Earlier local implementation details

Implemented the owner-requested fixed/collapsible sidebar, automatic looping project
showcase, day/night scene control, education/logo refinement, portrait navigation
identity and private email feedback. Local validation is recorded in `QA_REPORT.md`.
The follow-up adds a two-column desktop introduction/project layout, smoother
project transitions, aligned technology grids, evidence-only hold/click previews,
an obscured resume cover and in-page FormSubmit messaging. No live-demo URLs are
configured. Inbox activation and a real delivery check are owner actions still
required; automated tests use intercepted responses and send no email. The PDF
remains public; obscuring the page preview is not access control.
The latest density follow-up simplifies the homepage project card, opens its spacing
and removes Contact's duplicate form. The global feedback form mounts on first use.
Fresh local `npm audit --json` reports zero known findings on November 21; older
release audit exceptions below are historical, not the current local audit result.
No commit, push or production deployment was performed for this extension. The
production release below remains the last published version.

## Previous production release — text-only header, November 18, 2026

- Revision: `5651750`; deployment: `dpl_Ctpb27j3wemSq9M8PGPF1TgYq1Ar`, READY.
- Public address: https://joshua-portfolio-phi-lemon.vercel.app.
- Per owner clarification, header shows only the name. Photo remains in browser
  and saved-site icons. Build/static checks and ten local plus ten anonymous
  production width/theme branding checks passed, including header accessibility,
  mobile navigation and icon loading. Existing security exception unchanged.

## Previous production release — portrait branding, November 18, 2026

- Runtime change: `7fc2518`; deployed revision: `c2a940f` (QA formatting follow-up).
- Production deployment: `dpl_7HVAVuGiFRejt6L2LxeRjZkeVmRo`, READY.
- Public address: https://joshua-portfolio-phi-lemon.vercel.app.
- Owner-approved portrait replaces the JS browser icon and accompanies the header
  name; includes an Apple touch icon. Original file untouched; no new dependencies.
- Build, lint, typecheck and static checks passed. Focused local and anonymous
  production browser checks each passed ten width/theme combinations, including
  header accessibility, menu/home navigation and icon responses. No runtime errors.
- Existing build-tool audit exception remains unchanged. Test/release-note commits
  after deployment do not change runtime assets. Git integration remains unconnected.

## Previous production release — themes and showcase, November 18, 2026

- Runtime revision: `2f3fd6e`, pushed to the public portfolio repository.
- Production deployment: `dpl_6cQjr3h9hsQbAsVDWum3wTunBYVm`, READY.
- Public address: https://joshua-portfolio-phi-lemon.vercel.app.
- Unique deployment: https://joshua-portfolio-ox4lfd4do-joshua-salvacions-projects.vercel.app.
- System/light/dark themes, six-project sliding homepage showcase, direct selection,
  touch/keyboard navigation, selective glass and reduced-motion/static fallbacks.
- Anonymous deployment checks passed for all fourteen routes, unchanged security
  headers, canonical/sitemap/robots, genuine missing-route/asset 404s, reviewed
  captures, approved PDF hashes, existing recordings and immutable asset caching.
  The published pre-paint theme initializer matches the reviewed source.
- Full local ten-suite browser report completed at 09:08:12 UTC on 18 November.
  Includes 150 light/dark route/width checks, 60 showcase states, 24 image-dialog
  checks and actual Chromium touch input. See `QA_REPORT.md` for limitations.
- Live browser verification passed 28 route/width combinations at 390px and 1440px.
  All six projects were selected and enlarged in both themes at both widths (24
  showcase/dialog states). Theme changes, focus return, old/new galleries, original
  scenarios, video playback, mobile navigation and PDF downloads passed with zero
  browser or policy errors.
- Runtime CI: https://github.com/slvcn-jsh/joshua-portfolio/actions/runs/44273267763.
  Hosted clean install, build/static checks and SEO passed; browser tests were still
  running at release-note preparation. The full audit gate remains enabled, with
  the owner's existing exception for 11 high development-package findings. Runtime
  dependency audit remains clean; this is not a claim of a green full pipeline.
- All four newer application repositories were rechecked and remain private.
  No application source, screenshot, certificate, resume or dependency was changed.
- Direct authorized Vercel publication; Git integration remains unconnected.
  Later release-note commits do not change deployed application assets.

## Previous six-project release — November 18, 2026

- Runtime revision: `1446c95`, pushed to the public portfolio repository.
- Production deployment: `dpl_GzFoG3d7wkXmuAqCVKD4xwzL2w1i`, READY.
- Public address: https://joshua-portfolio-phi-lemon.vercel.app.
- Unique deployment: https://joshua-portfolio-b7ixh37qz-joshua-salvacions-projects.vercel.app.
- Six case studies, fourteen content routes plus 404, new platform filters and
  skills, seven reviewed captures, unchanged approved PDFs.
- Anonymous production checks passed for all fourteen routes, canonical/sitemap/
  robots, configured headers, real missing-route/asset 404s, original PDF hashes,
  new media hashes, existing recordings/evidence records and immutable asset caching.
- Live browser verification passed 28 page/width combinations at 390px and 1440px:
  filters, new/old dialogs, keyboard focus, mobile navigation, certificate/resume
  downloads and actual video playback. Zero browser or policy errors.
- FocusLoop, ResolveOps, Procura and FreshKeep repository visibility was rechecked:
  all remain private. No application repository was edited, committed or pushed.
- Owner explicitly approved the documented unpatched build-tool audit exception.
  Runtime audit has zero findings; full audit retains 11 high affected-package
  findings. The full CI audit gate remains intact; see `QA_REPORT.md`.
- Runtime CI: https://github.com/slvcn-jsh/joshua-portfolio/actions/runs/44233761853.
  Completed: clean install, build/static checks, SEO and browser suites passed.
  The only failed step was the full dependency audit covered by the approved
  exception. The pipeline is not green.
- Automatic GitHub-to-Vercel deployment remains unconnected; this was an authorized
  direct deployment. No account settings or deployment secrets were changed.

Local reports: `output/playwright/browser-report.json` (03:53:59 UTC) and
`output/playwright/live-report.json` (03:56:40 UTC), 18 November 2026. Reports and
screenshots are ignored local QA artifacts. Subsequent release-note edits do not
alter the deployed application assets.

Previous housekeeping CI run `43797517914` for `8865b07` was rechecked and concluded
successfully. The older production snapshot below is retained as release history.

## Previous production release — November 16, 2026

- Runtime revision: `bc638ae` (sole ownership, concise evidence-first case studies,
  current Barion screenshots and actual recording, compact navigation, automated browser QA).
- Production deployment: `dpl_9LPYeRmmTqw7E9XfT812dwcWYeJ9`, READY.
- Public address: https://joshua-portfolio-phi-lemon.vercel.app — anonymous access verified.
- Unique deployment: https://joshua-portfolio-pcjru1jow-joshua-salvacions-projects.vercel.app.
- Public verification passed: ten routes, sitemap/canonical/robots, configured security
  headers, real missing-page/asset 404s, immutable assets, unchanged resume and certificates,
  four current capture assets with SHA-256 checks and both downloadable test records.
- Live browser sweep passed 20 page/width combinations, scenario/annotation interactions,
  evidence dialogs, PDF downloads, keyboard focus, mobile navigation and real video playback;
  no browser or policy errors were reported.
- The first new CI browser run (`43737842076`) failed before browser checks because ANSI
  formatting split the preview URL. The runner now strips terminal formatting before
  readiness matching. This is test infrastructure only; deployed application code is unchanged.
- Current clean-environment status: [Portfolio quality workflow](https://github.com/slvcn-jsh/joshua-portfolio/actions/workflows/quality.yml).
- Automatic GitHub-to-Vercel deployment remains unconnected. Direct deployment is the
  authorized release path; no account settings or deployment secrets were changed.

The application repositories were inspected and exercised but not edited, committed
or pushed. PCOSina video capture remains pending a connected Android device.
`PROJECT_VERIFICATION.md` distinguishes application evidence from portfolio QA;
`REPOSITORY_HANDOFF.md` contains unapplied README/About recommendations.

## Earlier production records

Owner authorization: public GitHub repository and Vercel deployment after QA,
explicitly confirmed on 2026-11-14.

- Local implementation: complete, including the Behind the interface interactions, editorial refinement, credentials, original event photos, brand marks and restrained motion.
- GitHub: public repository at https://github.com/slvcn-jsh/joshua-portfolio, default branch `main`.
- Vercel: production deployment is READY in the owner's `joshua-salvacions-projects` scope.
- Public website: https://joshua-portfolio-phi-lemon.vercel.app (anonymous access verified).
- Production `SITE_URL`: persisted as a production-only Vercel Config variable using the public origin above. Production indexing and sitemap are enabled; preview builds remain noindex.
- Live checks: ten routes, canonical URLs, ten-entry sitemap, robots, all configured security headers, genuine 404 responses, immutable assets, unchanged resume and both certificate SHA-256 hashes passed.
- Live browser checks: 20 page/viewport combinations (390 and 1440px), both walkthroughs, annotations, modal/Escape/focus, Barion challenge, all five new evidence dialogs, mobile navigation and real PDF downloads passed with no browser/CSP errors.
- GitHub Actions: the initial quality workflow passed clean install, lint/build/static checks, SEO mode checks and dependency audit.
- Automatic GitHub-to-Vercel deployment: not established. Both CLI connection attempts failed; the owner was asked to connect the repository through the project's Git settings. Direct authenticated CLI deployment works and was used for this release.

Latest production deployment verified (2026-11-15): `dpl_5CVPoohBEByvPykUyWBfNxcNimZc`.
Application implementation commit: `a783e18` (credentials, original event evidence, brand details and motion).
The original release was `255409b` / `dpl_7hcFMmTvxXMRmVfJmJEAbDUoZFWU`.
All ten public routes and 20 production browser/viewport combinations passed after
the credential and event update, including security headers, metadata, real 404s,
all three PDF files' integrity and interactive behavior. GitHub Actions run
`43708912668` passed for `a783e18`. An initial network failure and stalled upload
were followed by a successful retry; the verified production state is READY.

## Updating the live site

Until the Git integration is confirmed, pushing to GitHub does **not** update Vercel automatically. After reviewing and passing `npm run check` and `npm run check:seo`, push the commit and run:

```sh
npx vercel deploy --prod --yes --scope joshua-salvacions-projects
node scripts/check-deployment.mjs https://joshua-portfolio-phi-lemon.vercel.app
```

The local `.vercel/` link and `.env.local` credential file are ignored by Git; `.vercelignore` excludes local environment files, browser artifacts and build caches from upload. Do not publish or copy their credentials.

No application repository was modified. No domains were purchased, and no account
plan or unrelated account settings were changed.
