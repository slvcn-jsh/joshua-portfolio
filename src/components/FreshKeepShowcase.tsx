import { ArrowRight } from 'lucide-react'
import preview from '../../public/demos/freshkeep/showcase.json'

const base = '/demos/freshkeep'

/** The browser prototype is isolated from the portfolio and native Room storage. */
export function FreshKeepShowcase() {
  return (
    <div
      className="freshkeep-preview"
      aria-labelledby="freshkeep-preview-title"
    >
      <div className="freshkeep-preview-grid">
        <div className="freshkeep-preview-intro">
          <p className="freshkeep-preview-eyebrow">
            In development · Android inventory
          </p>
          <h3 id="freshkeep-preview-title">
            Know what you have. Use what you need.
          </h3>
          <p>
            A calmer way to keep track of food, quantities, storage and recorded
            dates. Try a small part of FreshKeep without installing an APK.
          </p>
          <ol className="freshkeep-preview-tasks">
            <li>
              <strong>Take a look around.</strong> Open Eggs to see separate
              batches with different dates.
            </li>
            <li>
              <strong>Make it your pantry.</strong> Add food, search for it and
              adjust a batch quantity.
            </li>
            <li>
              <strong>See what changed.</strong> Open Settings → Inventory
              history. Reset whenever you like.
            </li>
          </ol>
          <p className="freshkeep-preview-note">
            Browser prototype with fictional data. Changes clear on reset or
            reload. The real Android app stores inventory locally with Room.
          </p>
          <a
            className="text-link"
            href={`${base}/demo.html`}
            target="_blank"
            rel="noopener noreferrer"
          >
            Open preview in full view{' '}
            <ArrowRight size={16} aria-hidden="true" />
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
          <p className="freshkeep-preview-version">
            {preview.showcaseVersion} · Android {preview.android.version} /{' '}
            {preview.android.sourceCommit} · Updated {preview.updated}
          </p>
        </div>
        <div className="freshkeep-preview-device">
          <iframe
            src={`${base}/demo.html`}
            title="FreshKeep interactive browser prototype with temporary sample inventory"
            loading="lazy"
            width="390"
            height="800"
          />
        </div>
      </div>
      <div className="freshkeep-preview-video">
        <p className="freshkeep-preview-eyebrow">Inside the Android app</p>
        <h3>See the native screens.</h3>
        <p id="freshkeep-video-context">
          A {preview.walkthrough.durationSeconds}-second silent screen-state
          tour, assembled from independent native screenshots with synthetic
          sample data. This is not a continuous interaction recording.
        </p>
        <video
          controls
          playsInline
          preload="none"
          width="1280"
          height="720"
          poster={`${base}/media/poster.jpg`}
          aria-label="FreshKeep native screen-state walkthrough"
          aria-describedby="freshkeep-video-context"
        >
          <source
            src={`${base}/media/freshkeep-walkthrough.mp4`}
            type="video/mp4"
          />
          <track
            kind="captions"
            src={`${base}/media/walkthrough.vtt`}
            srcLang="en"
            label="English"
          />
          Your browser cannot play this video. Read the transcript below.
        </video>
        <p className="freshkeep-preview-note">
          Silent with on-screen explanations · Optional English captions ·{' '}
          <a href={`${base}/transcript.html`}>Read the transcript</a>
        </p>
      </div>
    </div>
  )
}
