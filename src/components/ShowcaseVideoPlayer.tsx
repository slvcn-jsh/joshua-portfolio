import { Download, RefreshCw } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { stopAllTeasers } from '../content/teaser-index'

export type VideoLoadStatus =
  'idle' | 'loading' | 'retrying' | 'ready' | 'error'
export type CaptionLoadStatus = 'idle' | 'loading' | 'loaded' | 'error'

export function ShowcaseVideoPlayer({
  src,
  poster,
  preload = 'none',
  width,
  height,
  ariaLabel,
  ariaDescribedBy,
  className,
  active = true,
  pauseWhenOffscreen = true,
  sizeLabel,
  captionsSrc,
  captionsDefault = false,
  transcriptHref,
  transcriptLabel,
  downloadHref,
  downloadLabel,
  fallbackText,
  onCaptionStatusChange,
}: {
  src: string
  poster: string
  preload?: 'none' | 'metadata'
  width?: number | string
  height?: number | string
  ariaLabel: string
  ariaDescribedBy?: string
  className?: string
  active?: boolean
  pauseWhenOffscreen?: boolean
  sizeLabel?: string
  captionsSrc?: string
  captionsDefault?: boolean
  transcriptHref?: string
  transcriptLabel?: string
  downloadHref?: string
  downloadLabel?: string
  fallbackText: string
  onCaptionStatusChange?: (status: CaptionLoadStatus) => void
}) {
  const playerRef = useRef<HTMLVideoElement>(null)
  const trackRef = useRef<HTMLTrackElement>(null)
  const [videoAttempt, setVideoAttempt] = useState(0)
  const [captionAttempt, setCaptionAttempt] = useState(0)
  const [videoStatus, setVideoStatus] = useState<VideoLoadStatus>(() =>
    preload === 'metadata' ? 'loading' : 'idle',
  )
  const [captionStatus, setCaptionStatus] = useState<CaptionLoadStatus>(() =>
    captionsSrc ? 'loading' : 'idle',
  )

  useEffect(() => {
    const element = playerRef.current
    if (!element) return
    if (!active) element.pause()
    const pauseWhenHidden = () => {
      if (document.hidden) element.pause()
    }
    const pauseOnOtherPlay = (event: Event) => {
      const origin = (event as CustomEvent<{ origin: HTMLVideoElement | null }>)
        .detail?.origin
      if (origin !== element && !element.paused) {
        element.pause()
      }
    }
    const notifyPlay = () => {
      stopAllTeasers()
      window.dispatchEvent(
        new CustomEvent('portfolio-video-play', {
          detail: { origin: element },
        }),
      )
    }
    document.addEventListener('visibilitychange', pauseWhenHidden)
    window.addEventListener('portfolio-video-play', pauseOnOtherPlay)
    element.addEventListener('play', notifyPlay)
    const observer =
      !pauseWhenOffscreen || typeof IntersectionObserver === 'undefined'
        ? null
        : new IntersectionObserver((entries) => {
            if (entries.some((entry) => !entry.isIntersecting)) element.pause()
          })
    observer?.observe(element)
    return () => {
      document.removeEventListener('visibilitychange', pauseWhenHidden)
      window.removeEventListener('portfolio-video-play', pauseOnOtherPlay)
      element.removeEventListener('play', notifyPlay)
      observer?.disconnect()
      element.pause()
    }
  }, [src, active, pauseWhenOffscreen, videoAttempt])

  useEffect(() => {
    if (videoAttempt > 0) {
      playerRef.current?.load()
    }
  }, [videoAttempt])

  useEffect(() => {
    if (!captionsSrc) return
    const trackEl = trackRef.current
    if (!trackEl) return

    const markLoaded = () => {
      setCaptionStatus('loaded')
      onCaptionStatusChange?.('loaded')
    }
    const markError = () => {
      setCaptionStatus('error')
      onCaptionStatusChange?.('error')
    }

    if (captionAttempt > 0) {
      trackEl.track.mode = 'showing'
    }
    if (trackEl.readyState === 3) {
      queueMicrotask(markError)
    } else if (trackEl.readyState === 2) {
      queueMicrotask(markLoaded)
    }

    trackEl.addEventListener('load', markLoaded)
    trackEl.addEventListener('error', markError)
    return () => {
      trackEl.removeEventListener('load', markLoaded)
      trackEl.removeEventListener('error', markError)
    }
  }, [captionsSrc, captionAttempt, videoAttempt, onCaptionStatusChange])

  return (
    <div className={className}>
      {videoStatus === 'retrying' ||
      (preload === 'metadata' && videoStatus === 'loading') ? (
        <p className="qe-status-note" role="status" aria-live="polite">
          Loading video stream{sizeLabel ? ` (${sizeLabel})` : ''}…
        </p>
      ) : null}

      {videoStatus === 'error' && (
        <div className="qe-recovery-banner" role="alert">
          <p>
            Could not load the walkthrough video. Retry loading the media stream
            or read the written transcript or overview.
          </p>
          <div className="qe-recovery-actions">
            <button
              type="button"
              className="button button-secondary"
              onClick={() => {
                setVideoStatus('retrying')
                setVideoAttempt((n) => n + 1)
              }}
            >
              <RefreshCw size={15} aria-hidden="true" /> Retry video
            </button>
            {transcriptHref && (
              <a className="text-link" href={transcriptHref}>
                {transcriptLabel ?? 'Read the transcript'}
              </a>
            )}
            {downloadHref && (
              <a className="text-link" href={downloadHref} download>
                <Download size={15} aria-hidden="true" />{' '}
                {downloadLabel ?? 'Download video'}
              </a>
            )}
          </div>
        </div>
      )}

      {captionsSrc && captionStatus === 'error' && (
        <div className="qe-recovery-banner" role="alert">
          <p>
            Captions failed to load. Retry loading the caption track or read the
            written transcript.
          </p>
          <div className="qe-recovery-actions">
            <button
              type="button"
              className="button button-secondary"
              onClick={() => {
                setCaptionStatus('loading')
                onCaptionStatusChange?.('loading')
                setCaptionAttempt((n) => n + 1)
              }}
            >
              <RefreshCw size={15} aria-hidden="true" /> Retry captions
            </button>
            {transcriptHref && (
              <a className="text-link" href={transcriptHref}>
                {transcriptLabel ?? 'Read the transcript'}
              </a>
            )}
          </div>
        </div>
      )}

      <video
        key={videoAttempt}
        ref={playerRef}
        src={src}
        controls
        playsInline
        preload={preload}
        width={width}
        height={height}
        poster={poster}
        aria-label={ariaLabel}
        aria-describedby={ariaDescribedBy}
        onLoadedData={() => setVideoStatus('ready')}
        onCanPlay={() => setVideoStatus('ready')}
        onError={() => setVideoStatus('error')}
      >
        {captionsSrc && (
          <track
            key={captionAttempt}
            ref={trackRef}
            kind="captions"
            src={captionsSrc}
            srcLang="en"
            label="English"
            default={captionsDefault}
            onLoad={() => {
              setCaptionStatus('loaded')
              onCaptionStatusChange?.('loaded')
            }}
            onError={() => {
              setCaptionStatus('error')
              onCaptionStatusChange?.('error')
            }}
          />
        )}
        {fallbackText}
      </video>
    </div>
  )
}
