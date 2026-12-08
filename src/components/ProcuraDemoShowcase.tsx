import { ArrowUpRight } from 'lucide-react'
import { useState } from 'react'
import { getShowcaseContract } from '../content/showcase-contract'
import {
  ShowcaseVideoPlayer,
  type CaptionLoadStatus,
} from './ShowcaseVideoPlayer'

export function ProcuraDemoShowcase({
  href,
  active = true,
}: {
  href: string
  active?: boolean
}) {
  const [started, setStarted] = useState(false)
  const [disclosureOpen, setDisclosureOpen] = useState(false)
  const [captionStatus, setCaptionStatus] = useState<CaptionLoadStatus>('idle')
  const contract = getShowcaseContract('procura')
  const avp = contract.avp

  const staticFallbackMedia =
    avp.status === 'approved' ? (
      <video
        controls
        playsInline
        preload="none"
        width="1280"
        height="720"
        poster={avp.poster}
        aria-label="Procura local disposable-instance walkthrough with narration and English captions"
        aria-describedby="procura-recording-context"
      >
        <source src={avp.src} type="video/mp4" />
        {avp.captions.vttSrc && (
          <track
            kind="captions"
            src={avp.captions.vttSrc}
            srcLang="en"
            label="English"
            default
          />
        )}
        Your browser cannot play this walkthrough. Use the download link or read
        the transcript below.
      </video>
    ) : null

  return (
    <section className="procura-showcase" aria-labelledby="procura-demo-title">
      <div className="procura-demo-showcase">
        <span className="status-label">
          Live application · Fictional shared data
        </span>
        <h3 id="procura-demo-title">Try the procurement workflow</h3>
        <p>
          Follow a request through approval, purchasing, receiving and its audit
          trail. No signup or password entry: ready-made accounts and example
          records are waiting in the live application.
        </p>
        <div className="procura-demo-actions">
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
            Choose <strong>Start guided demo</strong> to try the workflow, or{' '}
            <strong>Explore read-only</strong> to inspect it as an Auditor.
          </p>
        </div>
        <p className="small muted">
          Records are shared between visitors. Use fictional details; company
          records stay separate. Role changes are server authenticated and demo
          account administration is read-only.
        </p>
      </div>

      {avp.status === 'approved' && (
        <details
          className="recording-disclosure procura-avp-disclosure"
          onToggle={(event) => {
            const open = event.currentTarget.open
            setDisclosureOpen(open)
            if (open) setStarted(true)
          }}
        >
          <summary>
            Watch the Procura AVP{' '}
            <span className="small muted">
              {captionStatus === 'error'
                ? 'Narrated walkthrough · Captions unavailable'
                : 'Narrated walkthrough · Captions included'}
            </span>
          </summary>
          <div className="recording-layout barion-avp-layout">
            {started ? (
              <ShowcaseVideoPlayer
                src={avp.src}
                poster={avp.poster}
                preload="none"
                width={1280}
                height={720}
                ariaLabel="Procura local disposable-instance walkthrough with narration and English captions"
                ariaDescribedBy="procura-recording-context"
                active={active && disclosureOpen}
                sizeLabel={avp.fileSizeLabel}
                captionsSrc={avp.captions.vttSrc}
                captionsDefault={Boolean(avp.captions.vttSrc)}
                transcriptHref={
                  avp.captions.transcriptHref ??
                  '/demos/procura/transcript.html'
                }
                transcriptLabel={
                  avp.captions.transcriptLabel ?? 'Read full transcript'
                }
                downloadHref={avp.downloadHref ?? avp.src}
                downloadLabel={
                  avp.downloadLabel ?? 'Download recording (MP4, 2.3 MB)'
                }
                fallbackText="Your browser cannot play this walkthrough. Use the download link or read the transcript below."
                onCaptionStatusChange={setCaptionStatus}
              />
            ) : (
              <noscript>{staticFallbackMedia}</noscript>
            )}
            <div className="barion-avp-notes">
              <h4>What the walkthrough covers</h4>
              <ol>
                {avp.chapters.map((chapter) => (
                  <li key={chapter}>{chapter}</li>
                ))}
              </ol>
              <p id="procura-recording-context" className="small muted">
                {avp.durationLabel} ({avp.resolution}) · {avp.provenanceLabel}.
                Baseline: {contract.revisions.testedRevision} (
                {contract.revisions.testedDate}). {avp.caveat}
              </p>
              <div className="barion-avp-links">
                <a
                  className="text-link"
                  href={
                    avp.captions.transcriptHref ??
                    '/demos/procura/transcript.html'
                  }
                >
                  {avp.captions.transcriptLabel ?? 'Read full transcript'}
                </a>
                <a
                  className="text-link"
                  href={avp.downloadHref ?? avp.src}
                  download
                >
                  {avp.downloadLabel ?? 'Download recording (MP4, 2.3 MB)'}
                </a>
              </div>
            </div>
          </div>
        </details>
      )}
    </section>
  )
}
