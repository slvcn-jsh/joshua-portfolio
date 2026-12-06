import { ArrowUpRight } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

export function BarionShowcase({ href }: { href: string }) {
  const [started, setStarted] = useState(false)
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
  }, [started])

  const media = (
    <video
      ref={player}
      controls
      playsInline
      preload="none"
      width="1280"
      height="720"
      poster="/demos/barion/media/poster.jpg"
      aria-label="Barion live web walkthrough with narration and English captions"
      aria-describedby="recording-context"
    >
      <source src="/demos/barion/media/barion-avp.mp4" type="video/mp4" />
      <track
        kind="captions"
        src="/demos/barion/media/walkthrough.vtt"
        srcLang="en"
        label="English"
        default
      />
      Your browser cannot play this walkthrough. Use the download link or read
      the transcript below.
    </video>
  )

  return (
    <section className="barion-showcase" aria-labelledby="barion-demo-title">
      <div className="barion-demo-panel">
        <span className="status-label">
          Live web application · Isolated browser storage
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
          <li>
            <strong>Start studying right away.</strong> Select{' '}
            <em>Study now</em> on the sample deck, attempt recall, reveal the
            answer, and expand <em>Source</em> to inspect the excerpt.
          </li>
          <li>
            <strong>Test FSRS scheduling and undo.</strong> Rate a card with
            Again, Hard, Good, or Easy, then try <em>Undo last rating</em> or
            explore Study Modes and Match practice.
          </li>
          <li>
            <strong>Import your own notes locally.</strong> Add text or a
            selectable-text PDF in <em>Sources</em> to generate extractive cards
            offline and review held drafts before studying.
          </li>
        </ol>
        <p className="small muted barion-demo-boundary">
          Local study, FSRS scheduling, backups, and extractive note import work
          without an account. Optional sign-in unlocks cloud AI study guides,
          smart card generation, and Bari AI Tutor on the connected gateway.
          Study aid only, not medical advice.
        </p>
      </div>

      <details
        className="recording-disclosure barion-avp-disclosure"
        onToggle={(event) => {
          if (event.currentTarget.open) setStarted(true)
          else player.current?.pause()
        }}
      >
        <summary>
          Watch the Barion AVP{' '}
          <span className="small muted">
            Narrated walkthrough · Captions included
          </span>
        </summary>
        <div className="recording-layout barion-avp-layout">
          {started ? media : <noscript>{media}</noscript>}
          <div className="barion-avp-notes">
            <h4>What the walkthrough covers</h4>
            <ol>
              <li>
                Open the live dashboard and start active recall on the built-in
                curated sample deck.
              </li>
              <li>
                Reveal the answer, inspect linked source provenance, and rate
                with TS-FSRS or instant undo.
              </li>
              <li>
                Switch between long-term FSRS, cramming, sources, and held-draft
                review gates.
              </li>
              <li>
                Inspect Bari Tutor mode boundaries and local SQLite backup and
                privacy controls.
              </li>
            </ol>
            <p id="recording-context" className="small muted">
              81-second narrated HD walkthrough (1280×720) built from live
              captures of barion-lemon.vercel.app (commit 0a86e2c) using the
              built-in sample deck. Local synthetic speech narration with
              English WebVTT captions; study aid only, not medical or
              native-release validation.
            </p>
            <div className="barion-avp-links">
              <a className="text-link" href="/demos/barion/transcript.html">
                Read the full transcript
              </a>
              <a
                className="text-link"
                href="/demos/barion/media/barion-avp.mp4"
                download
              >
                Download recording (MP4, 2.6 MB)
              </a>
            </div>
          </div>
        </div>
      </details>
    </section>
  )
}
