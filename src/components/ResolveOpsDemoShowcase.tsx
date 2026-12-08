import { ArrowUpRight } from 'lucide-react'
import { useState } from 'react'
import { getShowcaseContract } from '../content/showcase-contract'
import {
  ShowcaseVideoPlayer,
  type CaptionLoadStatus,
} from './ShowcaseVideoPlayer'

export function ResolveOpsDemoShowcase({
  href,
  active = true,
}: {
  href?: string
  active?: boolean
}) {
  const [started, setStarted] = useState(false)
  const [disclosureOpen, setDisclosureOpen] = useState(false)
  const [captionStatus, setCaptionStatus] = useState<CaptionLoadStatus>('idle')
  const contract = getShowcaseContract('resolveops')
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
        aria-label="ResolveOps local disposable-instance walkthrough with narration and English captions"
        aria-describedby="resolveops-recording-context"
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
    <section
      className="resolveops-showcase"
      aria-labelledby="resolveops-demo-title"
    >
      <div className="project-brief">
        <div>
          <span className="status-label">
            {href
              ? 'Interactive application · Fictional data'
              : 'Interactive access in preparation'}
          </span>
          <h3 id="resolveops-demo-title">
            Follow a request from report to resolution
          </h3>
          <p>
            The demo brings requester, support agent and administrator views
            into one temporary workspace. Report a fictional issue, switch to
            the support role to handle it, then return as the requester to
            confirm the resolution.
          </p>
          {href ? (
            <a
              className="button button-primary"
              href={href}
              target="_blank"
              rel="noopener noreferrer"
            >
              Try ResolveOps <ArrowUpRight size={16} aria-hidden="true" />
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          ) : (
            <p className="small muted">
              The working demo has been exercised locally. Public access is
              being prepared; explore the workflow and verification record on
              this page.
            </p>
          )}
        </div>
        <div>
          <h3>A workspace of your own</h3>
          <p>
            No signup or password entry is needed in the demo. Each visitor gets
            a private fictional workspace for up to two hours, with role
            switching and a reset for starting again.
          </p>
          <p className="small muted">
            Use fictional details. Account security changes, file uploads and
            external integrations are restricted in the demonstration.
          </p>
          {href && (
            <p className="small muted">
              Free hosting can sleep between visits, so the first opening may
              take longer. Background work resumes when the application wakes.
            </p>
          )}
        </div>
      </div>

      {avp.status === 'approved' && (
        <details
          className="recording-disclosure resolveops-avp-disclosure"
          onToggle={(event) => {
            const open = event.currentTarget.open
            setDisclosureOpen(open)
            if (open) setStarted(true)
          }}
        >
          <summary>
            Watch the ResolveOps AVP{' '}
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
                ariaLabel="ResolveOps local disposable-instance walkthrough with narration and English captions"
                ariaDescribedBy="resolveops-recording-context"
                active={active && disclosureOpen}
                sizeLabel={avp.fileSizeLabel}
                captionsSrc={avp.captions.vttSrc}
                captionsDefault={Boolean(avp.captions.vttSrc)}
                transcriptHref={
                  avp.captions.transcriptHref ??
                  '/demos/resolveops/transcript.html'
                }
                transcriptLabel={
                  avp.captions.transcriptLabel ?? 'Read full transcript'
                }
                downloadHref={avp.downloadHref ?? avp.src}
                downloadLabel={
                  avp.downloadLabel ?? 'Download recording (MP4, 2.7 MB)'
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
              <p id="resolveops-recording-context" className="small muted">
                {avp.durationLabel} ({avp.resolution}) · {avp.provenanceLabel}.
                Tested revision: {contract.revisions.testedRevision} (
                {contract.revisions.testedDate}). {avp.caveat}
              </p>
              <div className="barion-avp-links">
                <a
                  className="text-link"
                  href={
                    avp.captions.transcriptHref ??
                    '/demos/resolveops/transcript.html'
                  }
                >
                  {avp.captions.transcriptLabel ?? 'Read full transcript'}
                </a>
                <a
                  className="text-link"
                  href={avp.downloadHref ?? avp.src}
                  download
                >
                  {avp.downloadLabel ?? 'Download recording (MP4, 2.7 MB)'}
                </a>
              </div>
            </div>
          </div>
        </details>
      )}
    </section>
  )
}
