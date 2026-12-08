import {
  ArrowRight,
  ArrowUpRight,
  Expand,
  Play,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Video,
  X,
} from 'lucide-react'
import { useCallback, useEffect, useId, useRef, useState } from 'react'
import type { ProjectSummary } from '../content/project-index'
import { getShowcaseContract } from '../content/showcase-contract'
import { ProjectIdentity } from './ProjectIdentity'
import {
  ShowcaseVideoPlayer,
  type CaptionLoadStatus,
} from './ShowcaseVideoPlayer'

export type QuickExploreTab = 'overview' | 'watch' | 'try'

const TABS: readonly { id: QuickExploreTab; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'watch', label: 'Watch' },
  { id: 'try', label: 'Try' },
]

export function QuickExplore({
  project,
  initialTab = 'overview',
  returnFocusTo,
  onClose,
}: {
  project: ProjectSummary | null
  initialTab?: QuickExploreTab
  returnFocusTo?: HTMLElement | null
  onClose: () => void
}) {
  const [activeTab, setActiveTab] = useState<QuickExploreTab>(initialTab)
  const [zoomedCaptureSrc, setZoomedCaptureSrc] = useState<string | null>(null)
  const [captionStatus, setCaptionStatus] = useState<CaptionLoadStatus>('idle')
  const [frameKey, setFrameKey] = useState(0)
  const [frameStatus, setFrameStatus] = useState<
    'loading' | 'loaded' | 'timeout'
  >('loading')
  const [resetAnnouncement, setResetAnnouncement] = useState('')

  const dialogRef = useRef<HTMLDialogElement>(null)
  const frameRef = useRef<HTMLIFrameElement>(null)
  const frameCleanupRef = useRef<(() => void) | null>(null)
  const tabRefs = useRef<Record<QuickExploreTab, HTMLButtonElement | null>>({
    overview: null,
    watch: null,
    try: null,
  })

  const titleId = useId()
  const baseId = useId()

  useEffect(() => {
    const dialog = dialogRef.current
    if (!project || !dialog) return
    const prevOverflow = document.body.style.overflow
    if (!dialog.open) dialog.showModal()
    document.body.style.overflow = 'hidden'
    return () => {
      frameCleanupRef.current?.()
      frameCleanupRef.current = null
      if (dialog.open) dialog.close()
      document.body.style.overflow = prevOverflow
      window.focus()
      returnFocusTo?.focus({ preventScroll: true })
    }
  }, [project, returnFocusTo])

  const attachFrameEscape = useCallback(() => {
    frameCleanupRef.current?.()
    frameCleanupRef.current = null
    const iframe = frameRef.current
    if (!iframe) return
    try {
      const childWin = iframe.contentWindow
      const childDoc = iframe.contentDocument ?? childWin?.document
      if (
        !childWin ||
        !childDoc ||
        childWin.location.origin !== window.location.origin
      ) {
        return
      }
      const handleChildKeyDown = (event: KeyboardEvent) => {
        if (event.key !== 'Escape' || event.defaultPrevented) return
        // Respect inner app modals (FocusLoop #reset-dialog, FreshKeep #editor)
        // so the first Escape closes the child modal cleanly before closing Quick Explore.
        if (childDoc.querySelector('dialog[open]')) return
        event.preventDefault()
        window.focus()
        onClose()
      }
      childWin.addEventListener('keydown', handleChildKeyDown)
      frameCleanupRef.current = () => {
        childWin.removeEventListener('keydown', handleChildKeyDown)
      }
    } catch {
      // Cross-origin frame access is intentionally blocked by browser security boundaries.
    }
  }, [onClose])

  useEffect(() => {
    if (activeTab !== 'try') {
      frameCleanupRef.current?.()
      frameCleanupRef.current = null
      return
    }
    if (frameRef.current?.contentDocument?.readyState === 'complete') {
      attachFrameEscape()
    }
    return () => {
      frameCleanupRef.current?.()
      frameCleanupRef.current = null
    }
  }, [activeTab, frameKey, attachFrameEscape])

  useEffect(() => {
    if (!project || activeTab !== 'try' || frameStatus !== 'loading') return
    const contract = getShowcaseContract(project.slug)
    if (
      contract.tryExperience.kind !== 'embedded-preview' ||
      !contract.tryExperience.embedUrl
    ) {
      return
    }
    const timeoutId = window.setTimeout(() => {
      setFrameStatus((current) => (current === 'loading' ? 'timeout' : current))
    }, 12000)
    return () => window.clearTimeout(timeoutId)
  }, [project, activeTab, frameStatus, frameKey])

  if (!project) return null
  const contract = getShowcaseContract(project.slug)

  function switchTab(nextTab: QuickExploreTab) {
    setActiveTab(nextTab)
    setZoomedCaptureSrc(null)
    setResetAnnouncement('')
    if (nextTab === 'watch') setCaptionStatus('idle')
    if (nextTab === 'try') setFrameStatus('loading')
  }

  function handleTabKeyDown(
    event: React.KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) {
    let nextIndex: number
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % TABS.length
    else if (event.key === 'ArrowLeft')
      nextIndex = (index - 1 + TABS.length) % TABS.length
    else if (event.key === 'Home') nextIndex = 0
    else if (event.key === 'End') nextIndex = TABS.length - 1
    else return

    event.preventDefault()
    const nextTab = TABS[nextIndex].id
    switchTab(nextTab)
    tabRefs.current[nextTab]?.focus()
  }

  return (
    <dialog
      ref={dialogRef}
      className="quick-explore-dialog"
      aria-labelledby={titleId}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          const box = event.currentTarget.getBoundingClientRect()
          if (
            event.clientX < box.left ||
            event.clientX > box.right ||
            event.clientY < box.top ||
            event.clientY > box.bottom
          ) {
            onClose()
          }
        }
      }}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
    >
      <div className="quick-explore-header">
        <div className="quick-explore-title-row">
          <ProjectIdentity project={project} />
          <div>
            <p className="quick-explore-eyebrow">
              {project.platform} · {project.status}
            </p>
            <h2 id={titleId}>{project.name}</h2>
          </div>
        </div>
        <button
          type="button"
          className="quick-explore-close"
          aria-label={`Close ${project.name} quick explore`}
          onClick={onClose}
        >
          <X size={18} aria-hidden="true" />
        </button>
      </div>

      <div
        className="quick-explore-tabs"
        role="tablist"
        aria-label={`${project.name} quick explore views`}
      >
        {TABS.map((tab, index) => {
          const selected = activeTab === tab.id
          return (
            <button
              key={tab.id}
              ref={(el) => {
                tabRefs.current[tab.id] = el
              }}
              id={`${baseId}-tab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={`${baseId}-panel-${tab.id}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => switchTab(tab.id)}
              onKeyDown={(e) => handleTabKeyDown(e, index)}
            >
              {tab.id === 'overview' && (
                <Sparkles size={14} aria-hidden="true" />
              )}
              {tab.id === 'watch' && <Video size={14} aria-hidden="true" />}
              {tab.id === 'try' && <Play size={14} aria-hidden="true" />}
              <span>{tab.label}</span>
            </button>
          )
        })}
      </div>

      <div className="quick-explore-body">
        <section
          id={`${baseId}-panel-overview`}
          role="tabpanel"
          aria-labelledby={`${baseId}-tab-overview`}
          hidden={activeTab !== 'overview'}
          className="quick-explore-panel"
        >
          {activeTab === 'overview' && (
            <>
              <div className="qe-badge-row">
                <span className="qe-badge">{contract.experienceTypeLabel}</span>
                {contract.experienceBadges
                  .filter((badge) => badge !== contract.experienceTypeLabel)
                  .map((badge) => (
                    <span key={badge} className="qe-badge qe-badge-subtle">
                      {badge}
                    </span>
                  ))}
              </div>
              <p className="qe-headline">{project.headline}</p>
              <p className="qe-summary">{project.summary}</p>

              <div className="qe-callout-grid">
                <div className="qe-callout">
                  <p className="qe-callout-label">Signature capability</p>
                  <p>{contract.signatureCapability}</p>
                </div>
                <div className="qe-callout">
                  <p className="qe-callout-label">Engineering highlight</p>
                  <p>{contract.engineeringHighlight}</p>
                </div>
              </div>

              <div className="qe-captures">
                {project.screenshots.map((shot) => {
                  const isZoomed = zoomedCaptureSrc === shot.src
                  return (
                    <figure
                      key={shot.src}
                      className={`qe-capture-card ${isZoomed ? 'is-zoomed' : ''}`}
                    >
                      <button
                        type="button"
                        className="qe-capture-toggle"
                        aria-expanded={isZoomed}
                        aria-label={`${isZoomed ? 'Collapse' : 'Enlarge'} preview image: ${shot.alt}`}
                        onClick={() =>
                          setZoomedCaptureSrc(isZoomed ? null : shot.src)
                        }
                      >
                        <img
                          src={shot.src}
                          alt={shot.alt}
                          width={shot.width}
                          height={shot.height}
                          loading="lazy"
                        />
                        <span
                          className="qe-capture-zoom-pill"
                          aria-hidden="true"
                        >
                          <Expand size={13} />{' '}
                          {isZoomed ? 'Normal size' : 'Enlarge'}
                        </span>
                      </button>
                      <figcaption>{shot.caption}</figcaption>
                    </figure>
                  )
                })}
              </div>

              <div className="qe-provenance">
                <p>
                  <strong>Tested snapshot:</strong>{' '}
                  {contract.revisions.testedRevision ?? 'Recorded locally'}
                  {contract.revisions.testedDate
                    ? ` (${contract.revisions.testedDate})`
                    : ''}
                </p>
                <p>
                  <strong>Observed deployed:</strong>{' '}
                  {contract.revisions.observedDeployedRevision
                    ? `${contract.revisions.observedDeployedRevision}${contract.revisions.observedDeployedAt ? ` (${contract.revisions.observedDeployedAt})` : ''}`
                    : 'Unavailable / not separately verified'}
                </p>
                <p className="small muted">
                  {contract.revisions.deploymentStatusNote}{' '}
                  {contract.revisions.attributionNote}
                </p>
              </div>
            </>
          )}
        </section>

        <section
          id={`${baseId}-panel-watch`}
          role="tabpanel"
          aria-labelledby={`${baseId}-tab-watch`}
          hidden={activeTab !== 'watch'}
          className="quick-explore-panel"
        >
          {activeTab === 'watch' &&
            (contract.avp.status === 'approved' ? (
              <>
                <div className="qe-badge-row">
                  <span className="qe-badge">{contract.avp.durationLabel}</span>
                  <span className="qe-badge qe-badge-subtle">
                    {contract.avp.resolution}
                  </span>
                  <span className="qe-badge qe-badge-subtle">
                    {captionStatus === 'error'
                      ? 'Captions unavailable'
                      : contract.avp.captions.mode === 'webvtt'
                        ? 'English WebVTT captions'
                        : contract.avp.captions.mode === 'burned-in'
                          ? 'Burned-in captions'
                          : 'Silent captions'}
                  </span>
                </div>

                <ShowcaseVideoPlayer
                  className="qe-video-wrap"
                  src={contract.avp.src}
                  poster={contract.avp.poster}
                  preload="metadata"
                  ariaLabel={`${project.name} application walkthrough video`}
                  active={activeTab === 'watch'}
                  pauseWhenOffscreen={false}
                  sizeLabel={contract.avp.fileSizeLabel}
                  captionsSrc={contract.avp.captions.vttSrc}
                  captionsDefault={Boolean(contract.avp.captions.vttSrc)}
                  transcriptHref={contract.avp.captions.transcriptHref}
                  transcriptLabel={
                    contract.avp.captions.transcriptLabel ?? 'Open transcript'
                  }
                  downloadHref={contract.avp.downloadHref}
                  downloadLabel={contract.avp.downloadLabel ?? 'Download MP4'}
                  fallbackText="Your browser cannot play this video. Open the written overview or transcript link below."
                  onCaptionStatusChange={setCaptionStatus}
                />

                <div className="qe-chapters">
                  <p className="qe-callout-label">
                    What this presentation covers
                  </p>
                  <ol>
                    {contract.avp.chapters.map((chapter) => (
                      <li key={chapter}>{chapter}</li>
                    ))}
                  </ol>
                </div>

                {contract.avp.captions.transcriptItems && (
                  <details className="qe-inline-transcript">
                    <summary>Read spoken walkthrough outline</summary>
                    <ol>
                      {contract.avp.captions.transcriptItems.map((line) => (
                        <li key={line}>{line}</li>
                      ))}
                    </ol>
                  </details>
                )}

                <div className="qe-watch-links">
                  {contract.avp.captions.transcriptHref && (
                    <a
                      className="text-link"
                      href={contract.avp.captions.transcriptHref}
                    >
                      {contract.avp.captions.transcriptLabel ??
                        'Read transcript'}{' '}
                      <ArrowRight size={14} aria-hidden="true" />
                    </a>
                  )}
                  {contract.avp.downloadHref && (
                    <a
                      className="text-link"
                      href={contract.avp.downloadHref}
                      download
                    >
                      {contract.avp.downloadLabel ?? 'Download MP4'}
                    </a>
                  )}
                </div>

                <div className="qe-provenance">
                  <p>
                    <strong>Recording provenance:</strong>{' '}
                    {contract.avp.provenanceLabel}
                  </p>
                  <p className="small muted">{contract.avp.caveat}</p>
                </div>
              </>
            ) : (
              <div className="qe-pending-avp">
                <div className="qe-badge-row">
                  <span className="qe-badge">AVP pending</span>
                  <span className="qe-badge qe-badge-subtle">
                    Reviewed captures available
                  </span>
                </div>
                <img
                  src={contract.avp.poster}
                  alt={`${project.name} reviewed application capture`}
                  className="qe-pending-poster"
                  loading="lazy"
                />
                <div className="qe-recovery-banner">
                  <p>{contract.avp.reason}</p>
                  <div className="qe-recovery-actions">
                    <button
                      type="button"
                      className="button button-primary"
                      onClick={() =>
                        switchTab(
                          contract.avp.status === 'pending'
                            ? contract.avp.fallbackTab
                            : 'try',
                        )
                      }
                    >
                      Switch to Try <ArrowRight size={15} aria-hidden="true" />
                    </button>
                    <a className="text-link" href={contract.avp.fallbackHref}>
                      Open Experience section
                    </a>
                  </div>
                </div>
              </div>
            ))}
        </section>

        <section
          id={`${baseId}-panel-try`}
          role="tabpanel"
          aria-labelledby={`${baseId}-tab-try`}
          hidden={activeTab !== 'try'}
          className="quick-explore-panel"
        >
          {activeTab === 'try' && (
            <>
              <div className="qe-badge-row">
                <span className="qe-badge">
                  {contract.tryExperience.experienceTypeLabel}
                </span>
                {contract.tryExperience.kind === 'embedded-preview' && (
                  <span className="qe-badge qe-badge-subtle">
                    {contract.tryExperience.resetSupported
                      ? 'Resettable memory preview'
                      : 'App-managed state'}
                  </span>
                )}
              </div>

              <div className="qe-chapters">
                <p className="qe-callout-label">
                  Guided journey — {contract.signatureJourneyTitle}
                </p>
                <ol>
                  {contract.guidedSteps.map((step) => (
                    <li key={step.title}>
                      <strong>{step.title}.</strong> {step.instruction}
                    </li>
                  ))}
                </ol>
              </div>

              {contract.tryExperience.kind === 'external-launch' ? (
                <div className="qe-external-card">
                  <p>{contract.tryExperience.isolationSummary}</p>
                  {contract.tryExperience.sharedDataWarning && (
                    <p className="qe-warning-note">
                      <strong>Shared demo boundary:</strong>{' '}
                      {contract.tryExperience.sharedDataWarning}
                    </p>
                  )}
                  {contract.tryExperience.coldWakeSeconds && (
                    <p className="small muted">
                      Free hosting can sleep between visits; initial wake takes
                      roughly 40–60 seconds.
                    </p>
                  )}
                  <p className="small muted">
                    {contract.tryExperience.resetNote}
                  </p>
                  <div className="qe-external-actions">
                    {contract.tryExperience.url ? (
                      <a
                        className="button button-primary"
                        href={contract.tryExperience.url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {contract.tryExperience.ctaLabel}{' '}
                        <ArrowUpRight size={16} aria-hidden="true" />
                        <span className="sr-only"> (opens in a new tab)</span>
                      </a>
                    ) : (
                      <p className="qe-recovery-banner">
                        {contract.tryExperience.unavailableMessage}
                      </p>
                    )}
                    <a
                      className="text-link"
                      href={`/projects/${project.slug}#product`}
                    >
                      Full Experience details
                    </a>
                  </div>
                </div>
              ) : contract.tryExperience.embedUrl ? (
                <div className="qe-embed-wrap">
                  <div className="qe-embed-toolbar">
                    <span className="small muted">
                      {frameStatus === 'loading' && 'Loading preview shell…'}
                      {frameStatus === 'loaded' && 'Preview frame loaded'}
                      {frameStatus === 'timeout' &&
                        'Preview is taking longer than expected — retry or open full view.'}
                    </span>
                    <div className="qe-embed-controls">
                      <button
                        type="button"
                        className="qe-control-btn"
                        onClick={() => {
                          setFrameStatus('loading')
                          setFrameKey((k) => k + 1)
                        }}
                      >
                        <RefreshCw size={13} aria-hidden="true" /> Retry
                      </button>
                      {contract.tryExperience.resetSupported && (
                        <button
                          type="button"
                          className="qe-control-btn"
                          onClick={() => {
                            setFrameStatus('loading')
                            setFrameKey((k) => k + 1)
                            setResetAnnouncement(
                              `${project.name} preview reset to initial sample state.`,
                            )
                          }}
                        >
                          <RotateCcw size={13} aria-hidden="true" /> Reset
                          preview
                        </button>
                      )}
                    </div>
                  </div>
                  {resetAnnouncement && (
                    <p
                      className="qe-status-note"
                      role="status"
                      aria-live="polite"
                    >
                      {resetAnnouncement}
                    </p>
                  )}
                  <iframe
                    key={`${project.slug}-${frameKey}`}
                    ref={frameRef}
                    className="quick-explore-frame"
                    src={contract.tryExperience.embedUrl}
                    title={contract.tryExperience.embedTitle}
                    width="390"
                    height="620"
                    referrerPolicy="strict-origin-when-cross-origin"
                    allow="clipboard-write"
                    onLoad={() => {
                      setFrameStatus('loaded')
                      attachFrameEscape()
                    }}
                  />
                  {!contract.tryExperience.embedUrl.startsWith('/') && (
                    <p className="small muted">
                      Browser cross-origin isolation keeps Escape scoped inside
                      this companion preview; use Shift+Tab or Tab to reach the
                      parent Close button.
                    </p>
                  )}
                  <div className="qe-watch-links">
                    {contract.tryExperience.fullViewUrl && (
                      <a
                        className="text-link"
                        href={contract.tryExperience.fullViewUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Open full view{' '}
                        <ArrowUpRight size={14} aria-hidden="true" />
                        <span className="sr-only"> (opens in a new tab)</span>
                      </a>
                    )}
                    {contract.tryExperience.secondaryUrl && (
                      <a
                        className="text-link"
                        href={contract.tryExperience.secondaryUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {contract.tryExperience.secondaryLabel ??
                          'Open microsite'}{' '}
                        <ArrowUpRight size={14} aria-hidden="true" />
                        <span className="sr-only"> (opens in a new tab)</span>
                      </a>
                    )}
                  </div>
                  <p className="small muted">
                    {contract.tryExperience.persistenceLabel}{' '}
                    {contract.tryExperience.resetNote}
                  </p>
                </div>
              ) : (
                <div className="qe-recovery-banner">
                  <p>{contract.tryExperience.unavailableMessage}</p>
                  <div className="qe-recovery-actions">
                    <button
                      type="button"
                      className="button button-primary"
                      onClick={() => switchTab('watch')}
                    >
                      Switch to Watch{' '}
                      <ArrowRight size={15} aria-hidden="true" />
                    </button>
                    <a
                      className="text-link"
                      href={`/projects/${project.slug}#product`}
                    >
                      Open Experience section
                    </a>
                  </div>
                </div>
              )}
            </>
          )}
        </section>
      </div>

      <footer className="quick-explore-footer">
        <a
          className="button button-primary"
          href={`/projects/${project.slug}`}
          onClick={onClose}
        >
          Open full case study <ArrowRight size={15} aria-hidden="true" />
        </a>
        <button
          type="button"
          className="button button-secondary"
          onClick={onClose}
        >
          Close
        </button>
      </footer>
    </dialog>
  )
}
