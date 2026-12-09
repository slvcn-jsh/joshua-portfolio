import { ChevronDown, Download, Play } from 'lucide-react'
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import {
  ShowcaseVideoPlayer,
  type CaptionLoadStatus,
} from './ShowcaseVideoPlayer'

export interface ExperienceWalkthroughCardProps {
  projectName: string
  className?: string
  bodyClassName?: string
  active?: boolean
  defaultOpen?: boolean
  src: string
  poster: string
  width?: number
  height?: number
  durationLabel: string
  resolution?: string
  fileSizeLabel?: string
  silent?: boolean
  captionsSrc?: string
  captionsDefault?: boolean
  captionsOptional?: boolean
  ariaLabel: string
  contextId?: string
  contextNote: ReactNode
  chapters?: readonly string[]
  chaptersHeading?: string
  transcriptHref?: string
  transcriptLabel?: string
  inlineTranscriptLabel?: string
  inlineTranscript?: ReactNode
  downloadHref?: string
  downloadLabel?: string
  fallbackText?: string
  openActionLabel?: string
  collapseActionLabel?: string
}

export function ExperienceWalkthroughCard({
  projectName,
  className = '',
  bodyClassName = '',
  active = true,
  defaultOpen = false,
  src,
  poster,
  width = 1280,
  height = 720,
  durationLabel,
  fileSizeLabel,
  silent = false,
  captionsSrc,
  captionsDefault = false,
  captionsOptional = false,
  ariaLabel,
  contextId: providedContextId,
  contextNote,
  chapters,
  chaptersHeading = 'What the walkthrough covers',
  transcriptHref,
  transcriptLabel = 'Read full transcript',
  inlineTranscriptLabel,
  inlineTranscript,
  downloadHref,
  downloadLabel = 'Download recording',
  fallbackText = 'Your browser cannot play this walkthrough. Use the download link or read the transcript below.',
  openActionLabel = 'Watch application',
  collapseActionLabel = 'Collapse video',
}: ExperienceWalkthroughCardProps) {
  const generatedId = useId()
  const contextId = providedContextId ?? `${generatedId}-context`
  const detailsRef = useRef<HTMLDetailsElement>(null)
  const [open, setOpen] = useState(defaultOpen)
  const [started, setStarted] = useState(defaultOpen)
  const [captionStatus, setCaptionStatus] = useState<CaptionLoadStatus>('idle')

  useEffect(() => {
    const syncWatchHash = () => {
      const hash = window.location.hash.replace(/^#/, '').toLowerCase()
      if (hash === 'watch' || hash === 'recording') {
        if (detailsRef.current) detailsRef.current.open = true
        setOpen(true)
        setStarted(true)
      }
    }
    syncWatchHash()
    window.addEventListener('hashchange', syncWatchHash)
    return () => window.removeEventListener('hashchange', syncWatchHash)
  }, [])

  const captionSummary = !captionsSrc
    ? null
    : captionStatus === 'error'
      ? 'Captions unavailable'
      : captionsOptional
        ? 'Optional English captions'
        : 'Captions included'

  const metaParts = [
    durationLabel,
    silent ? 'Silent walkthrough' : 'Narrated walkthrough',
    ...(captionSummary ? [captionSummary] : []),
  ]

  const staticFallbackVideo = (
    <video
      controls
      playsInline
      preload="none"
      width={width}
      height={height}
      poster={poster}
      aria-label={ariaLabel}
      aria-describedby={contextId}
    >
      <source src={src} type="video/mp4" />
      {captionsSrc && (
        <track
          kind="captions"
          src={captionsSrc}
          srcLang="en"
          label="English"
          default={captionsDefault}
        />
      )}
      {fallbackText}
    </video>
  )

  return (
    <details
      ref={detailsRef}
      className={`recording-disclosure exp-watch-card ${className}`.trim()}
      onToggle={(event) => {
        const nextOpen = event.currentTarget.open
        setOpen(nextOpen)
        if (nextOpen) {
          setStarted(true)
        } else {
          window.dispatchEvent(
            new CustomEvent('portfolio-video-play', {
              detail: { origin: null },
            }),
          )
        }
      }}
    >
      <summary className="exp-watch-header">
        <span className="exp-watch-poster" aria-hidden="true">
          <img
            src={poster}
            alt=""
            width={width}
            height={height}
            loading="lazy"
            decoding="async"
          />
          <span className="exp-watch-play">
            <Play size={16} fill="currentColor" aria-hidden="true" />
          </span>
        </span>
        <span className="exp-watch-copy">
          <strong>Watch the {projectName} walkthrough</strong>
          <span className="exp-watch-meta">{metaParts.join(' · ')}</span>
          <span className="exp-watch-action">
            {open ? collapseActionLabel : openActionLabel}
          </span>
        </span>
        <ChevronDown
          size={20}
          className="exp-card-chevron"
          aria-hidden="true"
        />
      </summary>

      <div className={`exp-watch-body ${bodyClassName}`.trim()}>
        <div className="exp-watch-player-wrap">
          {started ? (
            <ShowcaseVideoPlayer
              src={src}
              poster={poster}
              preload="none"
              width={width}
              height={height}
              ariaLabel={ariaLabel}
              ariaDescribedBy={contextId}
              active={active && open}
              sizeLabel={fileSizeLabel}
              captionsSrc={captionsSrc}
              captionsDefault={captionsDefault}
              transcriptHref={transcriptHref}
              transcriptLabel={transcriptLabel}
              downloadHref={downloadHref}
              downloadLabel={downloadLabel}
              fallbackText={fallbackText}
              onCaptionStatusChange={setCaptionStatus}
            />
          ) : (
            <noscript>{staticFallbackVideo}</noscript>
          )}
        </div>

        {(chapters?.length ||
          contextNote ||
          transcriptHref ||
          downloadHref) && (
          <div className="exp-watch-details">
            {chapters && chapters.length > 0 && (
              <div className="exp-watch-chapters">
                <h4>{chaptersHeading}</h4>
                <ol>
                  {chapters.map((chapter) => (
                    <li key={chapter}>{chapter}</li>
                  ))}
                </ol>
              </div>
            )}
            <p id={contextId} className="small muted">
              {contextNote}
            </p>
            {inlineTranscript && (
              <details className="android-showcase-transcript">
                <summary>{inlineTranscriptLabel ?? transcriptLabel}</summary>
                {inlineTranscript}
              </details>
            )}
            <div className="exp-watch-links">
              {transcriptHref && (
                <a className="text-link" href={transcriptHref}>
                  {transcriptLabel}
                </a>
              )}
              {downloadHref && (
                <a className="text-link" href={downloadHref} download>
                  <Download size={15} aria-hidden="true" />
                  {downloadLabel}
                </a>
              )}
            </div>
          </div>
        )}
      </div>
    </details>
  )
}
