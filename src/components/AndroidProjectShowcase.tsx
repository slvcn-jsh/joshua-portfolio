import { ArrowRight, Download } from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'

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
  embed?: { src: string; title: string; height?: number } | null
  fullView?: ShowcaseLink | null
  secondaryLink?: ShowcaseLink
  previewFallback?: ReactNode
  video: {
    src: string
    poster: string
    label: string
    title: string
    description: ReactNode
    captionsSrc?: string
    captionsDefault?: boolean
    note?: ReactNode
    transcriptHref?: string
    transcript?: ReactNode
    transcriptLabel?: string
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
  embed,
  fullView,
  secondaryLink,
  previewFallback,
  video,
}: AndroidProjectShowcaseProps) {
  const player = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    const element = player.current
    if (!element) return
    const pauseWhenHidden = () => {
      if (document.hidden) element.pause()
    }
    document.addEventListener('visibilitychange', pauseWhenHidden)
    const observer =
      typeof IntersectionObserver === 'undefined'
        ? null
        : new IntersectionObserver((entries) => {
            if (entries.some((entry) => !entry.isIntersecting)) element.pause()
          })
    observer?.observe(element)
    return () => {
      document.removeEventListener('visibilitychange', pauseWhenHidden)
      observer?.disconnect()
      element.pause()
    }
  }, [video.src])

  const videoContent = (
    <div className={`android-showcase-video-body ${id}-video-body`}>
      <p className="android-showcase-eyebrow">Inside the Android app</p>
      <h3>{video.title}</h3>
      <p id={`${id}-video-context`}>{video.description}</p>
      <video
        ref={player}
        controls
        playsInline
        preload="none"
        width="1280"
        height="720"
        poster={video.poster}
        aria-label={video.label}
        aria-describedby={`${id}-video-context`}
      >
        <source src={video.src} type="video/mp4" />
        {video.captionsSrc && (
          <track
            kind="captions"
            src={video.captionsSrc}
            srcLang="en"
            label="English"
            default={video.captionsDefault}
          />
        )}
        Your browser cannot play this video. Read the written walkthrough below.
      </video>
      {video.note && <p className="android-showcase-note">{video.note}</p>}
      {video.transcriptHref && (
        <a className="text-link" href={video.transcriptHref}>
          {video.transcriptLabel ?? 'Read the transcript'}
        </a>
      )}
      {video.transcript && (
        <details className="android-showcase-transcript">
          <summary>{video.transcriptLabel ?? 'Read the transcript'}</summary>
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
        <div className={`android-showcase-device ${id}-preview-device`}>
          {embed ? (
            <iframe
              src={embed.src}
              title={embed.title}
              loading="lazy"
              width="390"
              height={embed.height ?? 800}
              referrerPolicy="strict-origin-when-cross-origin"
              allow="clipboard-write"
            />
          ) : (
            <div className="android-showcase-fallback">
              <img
                src={video.poster}
                alt={`${name} Android app preview`}
                loading="lazy"
                width="1280"
                height="720"
              />
              <div className="android-showcase-fallback-note">
                {previewFallback ?? 'Interactive preview is not connected yet.'}
              </div>
            </div>
          )}
        </div>
      </div>
      {video.collapsible ? (
        <details
          className={`android-showcase-video ${id}-preview-video ${id}-video-disclosure`}
          onToggle={(event) => {
            if (!event.currentTarget.open) player.current?.pause()
          }}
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
