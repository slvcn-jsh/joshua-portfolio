# PCOSina portfolio integration

PCOSina remains an independently hosted application. The portfolio owns the
case study, shared Android showcase, and optimized project AVP. Its iframe uses
the preview's own origin, storage, authentication, and planner connection.

## Prepared addresses

- Portfolio: `https://joshuasalvacion.dev/projects/pcosina#product`
- Application: `https://pcosina.joshuasalvacion.dev/?demo=1`
- Embedded application: `https://pcosina.joshuasalvacion.dev/?demo=1&embed=1`
- Existing API reference: `https://pcosina-backend.onrender.com`

The preview subdomain is prepared in code; this change does not provision DNS,
create a cloud project, publish either repository, or enable hosted Firebase.

## Local integration

Start the real application and disposable local backend from the PCOSina checkout:

```powershell
.\scripts\start_portfolio_demo.ps1
```

Then start the portfolio from this checkout:

```powershell
$env:PCOSINA_PREVIEW_URL = 'http://127.0.0.1:5173'
npm run dev -- --host 127.0.0.1 --port 4174 --strictPort
```

Open `http://127.0.0.1:4174/projects/pcosina#product`. The app runs inside the
portfolio while the URL and server serving its document remain independent.
The loopback override is accepted only in development. Do not set it for a
production build; production configuration permits only the selected HTTPS host.

## Activate public embedding

1. Deploy the PCOSina browser client as a separate static project, with its
   `web/vercel.json` response headers, following that repository's
   `docs/portfolio-embedding.md` and `docs/portfolio-demo.md`.
2. Attach `pcosina.joshuasalvacion.dev` to that project. Use the DNS record supplied
   by the hosting provider and verify HTTPS; no DNS target is guessed here.
3. Configure the client API URL, Firebase Anonymous Authentication, registered
   web application, and App Check. Keep backend authentication enforced. Register
   the preview origin with Firebase and backend CORS. The backend must include
   the validated `/recipes/swap-plan` endpoint.
4. Test the standalone app first, then the portfolio embed. The preview host's
   `frame-ancestors` permits only itself and the exact portfolio domains. The
   portfolio's `frame-src` permits itself and the selected preview origin.
   Portfolio pages remain protected by `frame-ancestors 'none'` and XFO `DENY`.
5. After deployed checks pass, set the portfolio hosting environment variable
   `PCOSINA_PREVIEW_URL=https://pcosina.joshuasalvacion.dev` and rebuild. Vite and
   prerendering consume the same setting, keeping static and hydrated HTML equal.

Until activation, public builds show the project video and a truthful prepared
preview state instead of an unreachable iframe. Local development can already
exercise the real cross-server integration. A full-view link provides recovery
if browser privacy settings prevent storage/authentication inside an iframe.

## Existing AVP

The supplied `PCOSINA_AVP_FINAL_MASTER_4K_CAPTIONED.mp4` is retained unchanged.
Its optimized derivative is 1080p H.264/AAC, 160 seconds, approximately 22.88 MB,
with faststart, original audio packets, and burned-in captions preserved. It is
an edited project AVP, not a continuous native interaction recording. No new
AVP was generated. The linked written overview is explicitly not a verbatim
transcript. See `docs/pcosina-media-manifest.json` for hashes and limitations.

## Verification

```powershell
npm run check
npm run check:android-showcases
```

The shared showcase checker validates all three Android project sections,
configured/unconfigured URL boundaries, iframe policies, and media provenance.
The PCOSina repository separately verifies its actual planner and app behavior.
No build alone proves public deployment, DNS, hosted authentication, or Android
device parity. Existing dependency findings and bundle warnings remain separate
release work.

Local browser verification on 6 December 2026 confirmed a newly generated week
inside the cross-origin portfolio iframe, AVP playback at 1920 pixels wide for
160 seconds, and automatic pause when the video scrolls out of view. All three
showcases fit 390, 768, and 1440 pixel portfolio viewports without horizontal
overflow. PCOSina Home and Plan also fit a 290 pixel embedded viewport after
removing the minimum document width specifically for portfolio embeds. Both
configured HTTPS-preview and unconfigured fallback production builds passed the
shared showcase checker. The public JSON verification record captures these
checks and their deployment/device limitations.
