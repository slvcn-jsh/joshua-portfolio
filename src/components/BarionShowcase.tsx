import { ArrowUpRight } from 'lucide-react'
import { useState } from 'react'
import { getShowcaseContract } from '../content/showcase-contract'
import {
  ShowcaseVideoPlayer,
  type CaptionLoadStatus,
} from './ShowcaseVideoPlayer'

export function BarionShowcase({
  href,
  active = true,
}: {
  href: string
  active?: boolean
}) {
  const [started, setStarted] = useState(false)
  const [disclosureOpen, setDisclosureOpen] = useState(false)
  const [captionStatus, setCaptionStatus] = useState<CaptionLoadStatus>('idle')
  const contract = getShowcaseContract('barion')
  const avp = contract.avp
  if (avp.status !== 'approved') return null

  const {
    src,
    poster,
    durationLabel,
    resolution,
    fileSizeLabel,
    provenanceLabel,
    caveat,
    chapters,
    captions: {
      vttSrc,
      transcriptHref = '/demos/barion/transcript.html',
      transcriptLabel,
    },
    downloadHref = src,
    downloadLabel = 'Download recording (MP4, 2.6 MB)',
  } = avp

  const staticFallbackMedia = (
    <video
      controls
      playsInline
      preload="none"
      width="1280"
      height="720"
      poster={poster}
      aria-label="Barion live web walkthrough with narration and English captions"
      aria-describedby="recording-context"
    >
      <source src={src} type="video/mp4" />
      {vttSrc && (
        <track
          kind="captions"
          src={vttSrc}
          srcLang="en"
          label="English"
          default
        />
      )}
      Your browser cannot play this walkthrough. Use the download link or read
      the transcript below.
    </video>
  )

  return (
    <section className="barion-showcase" aria-labelledby="barion-demo-title">
      <div className="barion-demo-panel">
        <span className="status-label">
          {contract.tryExperience.experienceTypeLabel} · Isolated browser
          storage
        </span>
        <h3 id="barion-demo-title">Try Barion in your browser</h3>
        <p>
          Open the deployed application to study the built-in curated sample
          deck with local SQLite persistence, FSRS scheduling, and expandable
          source excerpts—no signup or password required.
        </p>
        <div className="barion-demo-actions">
          <a
            className="button button-primary"
            href={href}
            target="_blank"
            rel="noopener noreferrer"
          >
            Try live demo <ArrowUpRight size={16} aria-hidden="true" />
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
          <p className="small muted">
            Runs in your own isolated browser OPFS SQLite database. Your reviews
            and imported notes stay separate from other visitors.
          </p>
        </div>
        <ol className="barion-showcase-tasks">
          {contract.guidedSteps.map((step) => (
            <li key={step.title}>
              <strong>{step.title}.</strong> {step.instruction}
            </li>
          ))}
        </ol>
        <p className="small muted barion-demo-boundary">
          Local study, FSRS scheduling, backups, and extractive note import work
          without an account. Optional sign-in unlocks cloud AI study guides,
          smart card generation, and Bari AI Tutor on the connected gateway.{' '}
          {caveat}
        </p>
      </div>

      <details
        className="recording-disclosure barion-avp-disclosure"
        onToggle={(event) => {
          const open = event.currentTarget.open
          setDisclosureOpen(open)
          if (open) setStarted(true)
        }}
      >
        <summary>
          Watch the Barion AVP{' '}
          <span className="small muted">
            {captionStatus === 'error'
              ? 'Narrated walkthrough · Captions unavailable'
              : 'Narrated walkthrough · Captions included'}
          </span>
        </summary>
        <div className="recording-layout barion-avp-layout">
          {started ? (
            <ShowcaseVideoPlayer
              src={src}
              poster={poster}
              preload="none"
              width={1280}
              height={720}
              ariaLabel="Barion live web walkthrough with narration and English captions"
              ariaDescribedBy="recording-context"
              active={active && disclosureOpen}
              sizeLabel={fileSizeLabel}
              captionsSrc={vttSrc}
              captionsDefault={Boolean(vttSrc)}
              transcriptHref={transcriptHref}
              transcriptLabel={transcriptLabel ?? 'Read the full transcript'}
              downloadHref={downloadHref}
              downloadLabel={downloadLabel}
              fallbackText="Your browser cannot play this walkthrough. Use the download link or read the transcript below."
              onCaptionStatusChange={setCaptionStatus}
            />
          ) : (
            <noscript>{staticFallbackMedia}</noscript>
          )}
          <div className="barion-avp-notes">
            <h4>What the walkthrough covers</h4>
            <ol>
              {chapters.map((chapter) => (
                <li key={chapter}>{chapter}</li>
              ))}
            </ol>
            <p id="recording-context" className="small muted">
              {durationLabel} ({resolution}) · {provenanceLabel}. Tested
              revision: {contract.revisions.testedRevision} (
              {contract.revisions.testedDate}).
            </p>
            <div className="barion-avp-links">
              <a className="text-link" href={transcriptHref}>
                {transcriptLabel ?? 'Read the full transcript'}
              </a>
              <a className="text-link" href={downloadHref} download>
                {downloadLabel}
              </a>
            </div>
          </div>
        </div>
      </details>
    </section>
  )
}
