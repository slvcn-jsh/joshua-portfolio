import {
  ArrowRight,
  ChevronDown,
  RefreshCw,
  RotateCcw,
  Smartphone,
} from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { ExperienceWalkthroughCard } from './ExperienceWalkthroughCard'

type ShowcaseLink = { href: string; label: string }

export interface AndroidProjectShowcaseProps {
  id: string
  name: string
  eyebrow: string
  title: string
  description: ReactNode
  tryCardTitle: string
  tryCardSummary: string
  openActionLabel?: string
  tasks: Array<{ title: string; description: ReactNode }>
  note: ReactNode
  version: ReactNode
  theme?: 'freshkeep' | 'focusloop' | 'pcosina'
  active?: boolean
  resetSupported?: boolean
  embed?: { src: string; title: string; height?: number } | null
  fullView?: ShowcaseLink | null
  secondaryLink?: ShowcaseLink
  video: {
    src: string
    poster: string
    width?: number
    height?: number
    durationLabel: string
    fileSizeLabel?: string
    silent?: boolean
    label: string
    title: string
    description: ReactNode
    captionsSrc?: string
    captionsDefault?: boolean
    captionsOptional?: boolean
    note?: ReactNode
    chapters?: readonly string[]
    transcriptHref?: string
    transcript?: ReactNode
    transcriptLabel?: string
    inlineTranscriptLabel?: string
    download?: ShowcaseLink
  }
}

export function AndroidProjectShowcase({
  id,
  name,
  eyebrow,
  title,
  description,
  tryCardTitle,
  tryCardSummary,
  openActionLabel = 'Open preview',
  tasks,
  note,
  version,
  theme,
  active = true,
  resetSupported = false,
  embed,
  fullView,
  secondaryLink,
  video,
}: AndroidProjectShowcaseProps) {
  const [embedOpen, setEmbedOpen] = useState(false)
  const [frameKey, setFrameKey] = useState(0)
  const [frameStatus, setFrameStatus] = useState<
    'loading' | 'loaded' | 'timeout'
  >('loading')
  const [resetMessage, setResetMessage] = useState('')

  useEffect(() => {
    if (!active || !embed || !embedOpen || frameStatus !== 'loading') return
    const timer = window.setTimeout(() => {
      setFrameStatus((s) => (s === 'loading' ? 'timeout' : s))
    }, 12000)
    return () => window.clearTimeout(timer)
  }, [active, embed, embedOpen, frameStatus, frameKey])

  return (
    <section
      className={`android-project-showcase exp-stack ${id}-preview`}
      data-showcase-theme={theme ?? id}
      aria-labelledby={`${id}-preview-title`}
    >
      <ExperienceWalkthroughCard
        projectName={name}
        className={`${id}-video-disclosure`}
        bodyClassName={`${id}-video-body`}
        active={active}
        src={video.src}
        poster={video.poster}
        width={video.width ?? 1280}
        height={video.height ?? 720}
        durationLabel={video.durationLabel}
        fileSizeLabel={video.fileSizeLabel}
        silent={video.silent}
        captionsSrc={video.captionsSrc}
        captionsDefault={video.captionsDefault}
        captionsOptional={video.captionsOptional}
        ariaLabel={video.label}
        contextId={`${id}-video-context`}
        contextNote={
          <>
            {video.description}
            {video.note ? ` ${video.note}` : ''}
          </>
        }
        chapters={video.chapters}
        transcriptHref={video.transcriptHref}
        transcriptLabel={video.transcriptLabel}
        inlineTranscriptLabel={video.inlineTranscriptLabel}
        inlineTranscript={video.transcript}
        downloadHref={video.download?.href}
        downloadLabel={video.download?.label}
      />

      {embed && (
        <details
          className="exp-try-card exp-embed-disclosure"
          onToggle={(event) => {
            const nextOpen = event.currentTarget.open
            setEmbedOpen(nextOpen)
            if (nextOpen) {
              setFrameStatus('loading')
              window.dispatchEvent(
                new CustomEvent('portfolio-video-play', {
                  detail: { origin: null },
                }),
              )
            }
          }}
        >
          <summary className="exp-try-summary">
            <span className="exp-try-icon" aria-hidden="true">
              <Smartphone size={21} strokeWidth={1.65} />
            </span>
            <span className="exp-try-copy">
              <strong id={`${id}-preview-title`}>{tryCardTitle}</strong>
              <span className="exp-try-desc">{tryCardSummary}</span>
              <span className="exp-try-action">
                {embedOpen ? 'Collapse preview' : openActionLabel}
              </span>
            </span>
            <ChevronDown
              size={20}
              className="exp-card-chevron"
              aria-hidden="true"
            />
          </summary>

          <div
            className="exp-embed-body android-showcase-surface-box"
            data-showcase-theme={theme ?? id}
          >
            <div className={`android-showcase-grid ${id}-preview-grid`}>
              <div className={`android-showcase-intro ${id}-preview-intro`}>
                <p className={`android-showcase-eyebrow ${id}-preview-eyebrow`}>
                  {eyebrow}
                </p>
                <h3>{title}</h3>
                <p>{description}</p>
                <ol className={`android-showcase-tasks ${id}-preview-tasks`}>
                  {tasks.map((task) => (
                    <li key={task.title}>
                      <strong>{task.title}</strong> {task.description}
                    </li>
                  ))}
                </ol>
                <p className={`android-showcase-note ${id}-preview-note`}>
                  {note}
                </p>
                <div
                  className={`android-showcase-actions ${id}-preview-actions`}
                >
                  {fullView && (
                    <a
                      className="text-link"
                      href={fullView.href}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {fullView.label}{' '}
                      <ArrowRight size={16} aria-hidden="true" />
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
                          setResetMessage(
                            `${name} preview reset to sample state.`,
                          )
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
                <div className={`android-showcase-device ${id}-preview-device`}>
                  {active && embedOpen ? (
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
                    <noscript>
                      <iframe
                        src={embed.src}
                        title={embed.title}
                        loading="lazy"
                        width="390"
                        height={embed.height ?? 800}
                        referrerPolicy="strict-origin-when-cross-origin"
                        allow="clipboard-write"
                      />
                    </noscript>
                  )}
                </div>
              </div>
            </div>
          </div>
        </details>
      )}
    </section>
  )
}
