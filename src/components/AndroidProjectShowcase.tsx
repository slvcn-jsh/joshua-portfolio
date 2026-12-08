import { ArrowRight, Download, RefreshCw, RotateCcw } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { ShowcaseVideoPlayer } from './ShowcaseVideoPlayer'

type ShowcaseLink = { href: string; label: string }

export interface AndroidProjectShowcaseProps {
  id: string
  name: string
  eyebrow: string
  title: string
  description: ReactNode
  tasks: Array<{ title: string; description: ReactNode }>
  note: ReactNode
  version: ReactNode
  theme?: 'freshkeep' | 'focusloop' | 'pcosina'
  active?: boolean
  resetSupported?: boolean
  embed?: { src: string; title: string; height?: number } | null
  fullView?: ShowcaseLink | null
  secondaryLink?: ShowcaseLink
  previewFallback?: ReactNode
  video: {
    src: string
    poster: string
    width?: number
    height?: number
    label: string
    title: string
    description: ReactNode
    captionsSrc?: string
    captionsDefault?: boolean
    note?: ReactNode
    transcriptHref?: string
    transcript?: ReactNode
    transcriptLabel?: string
    inlineTranscriptLabel?: string
    download?: ShowcaseLink
    collapsible?: boolean
    summary?: string
  }
}

/** Shared chrome; each project keeps its own clearly labeled demo and evidence. */
export function AndroidProjectShowcase({
  id,
  name,
  eyebrow,
  title,
  description,
  tasks,
  note,
  version,
  theme,
  active = true,
  resetSupported = false,
  embed,
  fullView,
  secondaryLink,
  previewFallback,
  video,
}: AndroidProjectShowcaseProps) {
  const [frameKey, setFrameKey] = useState(0)
  const [frameStatus, setFrameStatus] = useState<
    'loading' | 'loaded' | 'timeout'
  >('loading')
  const [videoOpen, setVideoOpen] = useState(!video.collapsible)
  const [resetMessage, setResetMessage] = useState('')

  useEffect(() => {
    if (!active || !embed || frameStatus !== 'loading') return
    const timer = window.setTimeout(() => {
      setFrameStatus((s) => (s === 'loading' ? 'timeout' : s))
    }, 12000)
    return () => window.clearTimeout(timer)
  }, [active, embed, frameStatus, frameKey])

  const videoContent = (
    <div className={`android-showcase-video-body ${id}-video-body`}>
      <p className="android-showcase-eyebrow">Inside the Android app</p>
      <h3>{video.title}</h3>
      <p id={`${id}-video-context`}>{video.description}</p>
      <ShowcaseVideoPlayer
        src={video.src}
        poster={video.poster}
        preload="none"
        width={video.width ?? 1280}
        height={video.height ?? 720}
        ariaLabel={video.label}
        ariaDescribedBy={`${id}-video-context`}
        active={active && videoOpen}
        captionsSrc={video.captionsSrc}
        captionsDefault={video.captionsDefault}
        transcriptHref={video.transcriptHref}
        transcriptLabel={video.transcriptLabel}
        downloadHref={video.download?.href}
        downloadLabel={video.download?.label}
        fallbackText="Your browser cannot play this video. Read the written walkthrough below."
      />
      {video.note && <p className="android-showcase-note">{video.note}</p>}
      {video.transcriptHref && (
        <a className="text-link" href={video.transcriptHref}>
          {video.transcriptLabel ?? 'Read the transcript'}
        </a>
      )}
      {video.transcript && (
        <details className="android-showcase-transcript">
          <summary>
            {video.inlineTranscriptLabel ??
              video.transcriptLabel ??
              'Read the transcript'}
          </summary>
          {video.transcript}
        </details>
      )}
      {video.download && (
        <a className="text-link" href={video.download.href} download>
          <Download size={16} aria-hidden="true" /> {video.download.label}
        </a>
      )}
    </div>
  )

  return (
    <section
      className={`android-project-showcase ${id}-preview`}
      data-showcase-theme={theme ?? id}
      aria-labelledby={`${id}-preview-title`}
    >
      <div className={`android-showcase-grid ${id}-preview-grid`}>
        <div className={`android-showcase-intro ${id}-preview-intro`}>
          <p className={`android-showcase-eyebrow ${id}-preview-eyebrow`}>
            {eyebrow}
          </p>
          <h3 id={`${id}-preview-title`}>{title}</h3>
          <p>{description}</p>
          <ol className={`android-showcase-tasks ${id}-preview-tasks`}>
            {tasks.map((task) => (
              <li key={task.title}>
                <strong>{task.title}</strong> {task.description}
              </li>
            ))}
          </ol>
          <p className={`android-showcase-note ${id}-preview-note`}>{note}</p>
          <div className={`android-showcase-actions ${id}-preview-actions`}>
            {fullView && (
              <a
                className="text-link"
                href={fullView.href}
                target="_blank"
                rel="noopener noreferrer"
              >
                {fullView.label} <ArrowRight size={16} aria-hidden="true" />
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            )}
            {secondaryLink && (
              <a
                className="text-link"
                href={secondaryLink.href}
                target="_blank"
                rel="noopener noreferrer"
              >
                {secondaryLink.label}{' '}
                <ArrowRight size={16} aria-hidden="true" />
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            )}
          </div>
          <p className={`android-showcase-version ${id}-preview-version`}>
            {version}
          </p>
        </div>
        <div className="android-showcase-device-col">
          {embed && (
            <div className="android-showcase-embed-bar">
              <span className="android-showcase-embed-status">
                {frameStatus === 'loading' && 'Loading preview shell…'}
                {frameStatus === 'loaded' && 'Preview frame loaded'}
                {frameStatus === 'timeout' &&
                  'Taking longer than expected — retry or open full view'}
              </span>
              <div className="android-showcase-embed-controls">
                <button
                  type="button"
                  onClick={() => {
                    setFrameStatus('loading')
                    setFrameKey((k) => k + 1)
                  }}
                >
                  <RefreshCw size={13} aria-hidden="true" /> Retry
                </button>
                {resetSupported && (
                  <button
                    type="button"
                    onClick={() => {
                      setFrameStatus('loading')
                      setFrameKey((k) => k + 1)
                      setResetMessage(`${name} preview reset to sample state.`)
                    }}
                  >
                    <RotateCcw size={13} aria-hidden="true" /> Reset preview
                  </button>
                )}
              </div>
              {resetMessage && (
                <p className="sr-only" role="status" aria-live="polite">
                  {resetMessage}
                </p>
              )}
            </div>
          )}
          <div className={`android-showcase-device ${id}-preview-device`}>
            {embed ? (
              <iframe
                key={frameKey}
                src={embed.src}
                title={embed.title}
                loading="lazy"
                width="390"
                height={embed.height ?? 800}
                referrerPolicy="strict-origin-when-cross-origin"
                allow="clipboard-write"
                onLoad={() => setFrameStatus('loaded')}
              />
            ) : (
              <div className="android-showcase-fallback">
                <img
                  src={video.poster}
                  alt={`${name} Android app preview`}
                  loading="lazy"
                  width={video.width ?? 1280}
                  height={video.height ?? 720}
                />
                <div className="android-showcase-fallback-note">
                  {previewFallback ??
                    'Interactive preview is not connected yet.'}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
      {video.collapsible ? (
        <details
          className={`android-showcase-video ${id}-preview-video ${id}-video-disclosure`}
          onToggle={(event) => setVideoOpen(event.currentTarget.open)}
        >
          <summary>{video.summary ?? 'Watch the Android walkthrough'}</summary>
          {videoContent}
        </details>
      ) : (
        <div className={`android-showcase-video ${id}-preview-video`}>
          {videoContent}
        </div>
      )}
    </section>
  )
}
