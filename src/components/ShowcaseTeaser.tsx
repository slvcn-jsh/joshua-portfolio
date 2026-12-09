import { Pause, Play } from 'lucide-react'
import { useCallback, useEffect, useId, useRef, useState } from 'react'
import {
  clearActiveTeaserStopper,
  setActiveTeaserStopper,
  stopAllTeasers,
  type ShowcaseTeaserMeta,
} from '../content/teaser-index'

export function ShowcaseTeaser({
  teaser,
  sizes,
  loading = 'lazy',
  fetchPriority,
  className = '',
}: {
  teaser: ShowcaseTeaserMeta
  sizes: string
  loading?: 'eager' | 'lazy'
  fetchPriority?: 'high' | 'low' | 'auto'
  className?: string
}) {
  const [playing, setPlaying] = useState(false)
  const [failed, setFailed] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const descId = useId()

  const stopSelf = useCallback(() => {
    const video = videoRef.current
    if (video) {
      video.pause()
    }
    setPlaying(false)
  }, [])

  useEffect(() => {
    if (!playing) return

    setActiveTeaserStopper(stopSelf)

    const handleVisibility = () => {
      if (document.hidden) {
        stopAllTeasers()
      }
    }
    document.addEventListener('visibilitychange', handleVisibility)

    const node = containerRef.current
    let observer: IntersectionObserver | undefined
    if (node && typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) {
              stopAllTeasers()
            }
          }
        },
        { threshold: 0.15 },
      )
      observer.observe(node)
    }

    const video = videoRef.current
    if (video) {
      void video.play().catch(() => {
        // Explicit user click handles playback; avoid uncaught promise rejections if interrupted
      })
    }

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility)
      observer?.disconnect()
      clearActiveTeaserStopper(stopSelf)
    }
  }, [playing, stopSelf])

  useEffect(() => {
    return () => {
      clearActiveTeaserStopper(stopSelf)
    }
  }, [stopSelf])

  function handleToggle(event: React.MouseEvent<HTMLButtonElement>) {
    event.preventDefault()
    event.stopPropagation()
    if (failed) return

    if (playing) {
      stopAllTeasers()
      return
    }

    stopAllTeasers()
    setPlaying(true)
  }

  return (
    <div
      ref={containerRef}
      className={`showcase-teaser ${playing ? 'is-playing' : ''} ${className}`.trim()}
      data-teaser-slug={teaser.slug}
      data-playing={playing ? 'true' : 'false'}
    >
      <img
        className="teaser-poster"
        src={teaser.poster800}
        srcSet={`${teaser.poster480} 480w, ${teaser.poster800} 800w`}
        sizes={sizes}
        width={teaser.width}
        height={teaser.height}
        alt={teaser.posterAlt}
        loading={loading}
        fetchPriority={fetchPriority}
        decoding="async"
      />

      {playing && !failed && (
        <video
          ref={videoRef}
          className="teaser-video"
          src={teaser.videoSrc}
          poster={teaser.poster800}
          width={teaser.width}
          height={teaser.height}
          muted
          playsInline
          autoPlay
          preload="metadata"
          aria-label={teaser.actionDescription}
          onEnded={() => stopAllTeasers()}
          onError={() => {
            setFailed(true)
            stopAllTeasers()
          }}
        />
      )}

      <span className="teaser-badge" aria-hidden="true">
        {teaser.badgeLabel}
      </span>

      {!failed && (
        <button
          type="button"
          className="teaser-toggle"
          aria-pressed={playing}
          aria-describedby={descId}
          aria-label={
            playing
              ? `Pause preview: ${teaser.name}`
              : `Play preview: ${teaser.name}`
          }
          onClick={handleToggle}
        >
          {playing ? (
            <Pause size={14} aria-hidden="true" />
          ) : (
            <Play size={14} aria-hidden="true" />
          )}
          <span>{playing ? 'Pause preview' : 'Play preview'}</span>
        </button>
      )}

      <p id={descId} className="sr-only">
        {teaser.actionDescription}
      </p>

      {failed && (
        <p className="teaser-status" role="status" aria-live="polite">
          Preview clip unavailable; open Case study for full walkthrough.
        </p>
      )}
    </div>
  )
}
