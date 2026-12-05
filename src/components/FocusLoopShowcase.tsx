import { ArrowRight, Download } from 'lucide-react'
import { useRef } from 'react'
import milestone from '../content/focusloop-milestone.json'

const base = '/demos/focusloop'

/** A separate simulation, intentionally not ProjectRecording's native/live claims. */
export function FocusLoopShowcase() {
  const player = useRef<HTMLVideoElement>(null)
  return (
    <div
      className="focusloop-preview"
      aria-labelledby="focusloop-preview-title"
    >
      <div className="focusloop-preview-intro">
        <span className="status-label">
          In development · Interactive preview
        </span>
        <h3 id="focusloop-preview-title">
          Try the intention → session → reflection flow
        </h3>
        <p>
          Create an intention, pause or extend a session, then reflect or skip.
          This is a separate browser simulation with sample data. No APK,
          account, or access to your device is needed.
        </p>
        <div className="focusloop-preview-actions">
          <a
            className="button button-primary"
            href={`${base}/demo.html`}
            target="_blank"
            rel="noopener noreferrer"
          >
            Try browser simulation <ArrowRight size={16} aria-hidden="true" />
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
          <a
            className="text-link"
            href={`${base}/index.html`}
            target="_blank"
            rel="noopener noreferrer"
          >
            Explore the project preview{' '}
            <ArrowRight size={16} aria-hidden="true" />
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        </div>
        <p className="small muted">
          Android reference {milestone.nativeVersion} · Showcase updated{' '}
          {milestone.updated} · Snapshot {milestone.sourceCommit.slice(0, 7)}.
          Demo records clear on reset or reload. Native permissions, Room
          persistence and background reminders are outside this preview.
        </p>
      </div>
      <details
        className="focusloop-video-disclosure"
        onToggle={(event) => {
          if (!event.currentTarget.open) player.current?.pause()
        }}
      >
        <summary>Watch the native screen walkthrough · 86 seconds</summary>
        <div className="focusloop-video-body">
          <video
            ref={player}
            controls
            playsInline
            preload="none"
            width="1280"
            height="720"
            poster={`${base}/media/walkthrough-poster.jpg`}
            aria-label="FocusLoop native screen walkthrough with synthetic test data"
            aria-describedby="focusloop-video-context"
          >
            <source src={`${base}/media/walkthrough.mp4`} type="video/mp4" />
            <track
              kind="captions"
              src={`${base}/media/walkthrough.vtt`}
              srcLang="en"
              label="English"
              default
            />
            Your browser cannot play the video. Read the written walkthrough
            below.
          </video>
          <p className="small muted" id="focusloop-video-context">
            Representative native Compose test captures with synthetic data and
            local synthetic narration. These independent fixture screens are not
            a continuous live interaction recording. Original test banners
            remain visible. No private usage records or behavioral-effectiveness
            claim.
          </p>
          <details>
            <summary>Read the written walkthrough</summary>
            <ol>
              <li>
                Home keeps sample device observations separate from intentions.
              </li>
              <li>Create an intention with a title and planned duration.</li>
              <li>
                Run one session. Pause, resume, extend or finish voluntarily.
              </li>
              <li>
                Choose an outcome or skip reflection; completion is not
                inferred.
              </li>
              <li>
                Inspect the session summary and separately reported outcome.
              </li>
              <li>
                See compact and expanded native test layouts, with physical fold
                checks still separate.
              </li>
            </ol>
          </details>
          <a
            className="text-link"
            href={`${base}/media/walkthrough.mp4`}
            download
          >
            <Download size={16} aria-hidden="true" /> Download walkthrough (MP4,
            1.62 MB)
          </a>
        </div>
      </details>
    </div>
  )
}
