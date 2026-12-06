# Android project showcases

PCOSina, FreshKeep, and FocusLoop use `AndroidProjectShowcase`. Keep each wrapper
focused on project content and evidence: introduction, three suggested tasks,
version/source details, an embedded browser companion, a full-view link, and a
native walkthrough with accurate captions and written-material labels.

Use the existing project theme token (`pcosina`, `freshkeep`, or `focusloop`).
The shared stylesheet defines project colors as CSS custom properties without
inline styles. Import it from `src/main.tsx`, never the component: the static
renderer runs in Node and must not import CSS or access browser globals.

Each embed needs a descriptive title. Iframes load lazily; videos use manual
controls and `preload="none"`. Playback pauses when the page is hidden, the video
leaves the viewport, its disclosure collapses, or the component unmounts. Retain a
full-view link because embedded storage and browser permissions vary. Do not
enable autoplay or request native device permissions for a showcase.

## Evidence labels

- FreshKeep is a browser prototype with fictional inventory. Its walkthrough is
  a sequence of native screenshot states, not a continuous interaction recording.
- FocusLoop is a separate browser simulation. Its native walkthrough uses
  independent test captures and synthetic sample data. Native reminders and Room
  persistence are outside that simulation.
- PCOSina is a browser companion to the Android project. Its supplied AVP is an
  edited project presentation with original audio and burned-in captions. The
  written overview describes inspected footage; it is not a verified transcript.

Preserve those distinctions when updating copy. Do not call a simulation the
native app, manually rebuild screenshots to imply capture parity, fabricate a
captions file, or describe planned features as demonstrated behavior. Import
approved source artifacts through the existing project import workflow instead
of copying isolated screens or changing a reviewed media bundle by hand.

## Connecting PCOSina

The prepared public origin is `https://pcosina.joshuasalvacion.dev`. It is a
separate deployment from the portfolio. Preparing the domain or configuring the
portfolio does not establish that the app is deployed or its planner works.

Leave `PCOSINA_PREVIEW_URL` empty in a public build until that application is
deployed, reachable over HTTPS, and its planning flow has been tested. The
portfolio then renders the project video and an honest unavailable-preview
message, with no broken iframe or full-view link.

After verifying that separate deployment, set:

```text
PCOSINA_PREVIEW_URL=https://pcosina.joshuasalvacion.dev
```

Rebuild the portfolio. Use an origin only: no credentials, route path, query,
fragment, or unrelated domain. The shared resolver generates `/?demo=1&embed=1`
for the iframe and `/?demo=1` for full view. Vite and the static renderer use the
same explicit value to avoid hydration differences.

For local development only, an explicit HTTP loopback origin such as
`http://127.0.0.1:5173` is accepted. Never carry it into production settings.
Local access demonstrates the developer setup, not a publicly available service.

Three independent policies need to agree before the hosted embed works:

1. The portfolio's `frame-src` permits only its same-origin demos and the
   prepared PCOSina origin. Portfolio pages remain protected by
   `frame-ancestors 'none'` and `X-Frame-Options: DENY`.
2. The separately hosted PCOSina app must permit the portfolio origin in its
   own frame-ancestor policy. Do not publish an incompatible `DENY` or
   `SAMEORIGIN` header on that cross-origin app.
3. The planning backend's CORS policy must permit the browser app's origin.
   Authentication, App Check, and solver hard constraints remain enforced.

CORS does not grant iframe permission, and iframe permission does not grant API
access. FreshKeep and FocusLoop are same-origin exceptions only at their exact
`/demos/<project>/demo` and `/demo.html` routes; do not broaden exceptions to the
whole portfolio.

## Verification

After a production build, run:

```powershell
npx tsx scripts/check-android-showcases.ts
```

The check validates URL boundaries, static-rendered showcase/media counts,
lazy-loading and manual playback markup, accurate overview labels, frame
policies, a PCOSina output allowlist, and derivative/poster size and SHA256 hashes.
It checks source audio preservation evidence recorded by the media import; it
does not replace listening to the output or inspecting caption legibility.

Optionally set `PCOSINA_SOURCE_MASTER` to the local master file before running
the check to compare its current size and SHA256 against import metadata. The
master stays outside `public/` and `dist/`; only the optimized derivative ships.
Never commit a private source path or the master to make verification pass.

Browser checks still need to cover each project's preview journey, video play
and pause, captions or burned-in caption visibility, written overview links,
keyboard use, narrow and desktop layouts, and actual deployed framing headers.
Local static checks do not establish hosted availability or Android feature
parity.
