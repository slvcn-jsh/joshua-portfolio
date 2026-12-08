import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  RefreshCw,
  RotateCcw,
  X,
} from 'lucide-react'
import { Component, useEffect, useId, useRef, useState } from 'react'
import type { ProjectSummary } from '../content/project-index'
import type { QuickExploreTab } from './QuickExplore'
import { ProjectIdentity } from './ProjectIdentity'

type QuickExploreComponent = typeof import('./QuickExplore').QuickExplore

// Only cache resolved components. Rejections are never memoized so transient
// chunk failures remain user-retryable without poisoning the module loader.
let cachedQuickExplore: QuickExploreComponent | null = null

interface InnerBoundaryProps {
  resetKey: string
  onRenderError: () => void
  children: React.ReactNode
}

class QuickExploreRenderBoundary extends Component<
  InnerBoundaryProps,
  { hasError: boolean; prevResetKey: string }
> {
  state = { hasError: false, prevResetKey: this.props.resetKey }

  static getDerivedStateFromProps(
    props: InnerBoundaryProps,
    state: { hasError: boolean; prevResetKey: string },
  ) {
    if (props.resetKey !== state.prevResetKey) {
      return { hasError: false, prevResetKey: props.resetKey }
    }
    return null
  }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch() {
    this.props.onRenderError()
  }

  render() {
    if (this.state.hasError) return null
    return this.props.children
  }
}

export function QuickExploreBoundary({
  project,
  initialTab = 'overview',
  returnFocusTo,
  onClose,
}: {
  project: ProjectSummary
  initialTab?: QuickExploreTab
  returnFocusTo?: HTMLElement | null
  onClose: () => void
}) {
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>(() =>
    cachedQuickExplore ? 'ready' : 'loading',
  )
  const [errorSource, setErrorSource] = useState<'import' | 'render' | null>(
    null,
  )
  const [retryAttempt, setRetryAttempt] = useState(0)
  const [loadedComponent, setLoadedComponent] =
    useState<QuickExploreComponent | null>(() => cachedQuickExplore)
  const fallbackDialogRef = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    if (status !== 'loading' || cachedQuickExplore) return
    let cancelled = false
    import('./QuickExplore')
      .then((mod) => {
        cachedQuickExplore = mod.QuickExplore
        if (!cancelled) {
          setLoadedComponent(() => mod.QuickExplore)
          setErrorSource(null)
          setStatus('ready')
        }
      })
      .catch(() => {
        if (!cancelled) {
          setErrorSource('import')
          setStatus('error')
        }
      })
    return () => {
      cancelled = true
    }
  }, [project.slug, retryAttempt, status])

  useEffect(() => {
    if (status === 'ready' && loadedComponent) return
    const dialog = fallbackDialogRef.current
    if (!dialog) return
    const prevOverflow = document.body.style.overflow
    if (!dialog.open) dialog.showModal()
    document.body.style.overflow = 'hidden'
    return () => {
      if (dialog.open) dialog.close()
      document.body.style.overflow = prevOverflow
    }
  }, [status, loadedComponent])

  function handleRetry() {
    setErrorSource(null)
    setRetryAttempt((n) => n + 1)
    if (cachedQuickExplore) {
      setLoadedComponent(() => cachedQuickExplore)
      setStatus('ready')
      return
    }
    setStatus('loading')
  }

  function dismissAndRestoreFocus() {
    onClose()
    window.requestAnimationFrame(() => {
      window.focus()
      returnFocusTo?.focus({ preventScroll: true })
    })
  }

  if (status === 'ready' && loadedComponent) {
    const Explorer = loadedComponent
    return (
      <QuickExploreRenderBoundary
        key={`${project.slug}-${retryAttempt}`}
        resetKey={`${project.slug}-${retryAttempt}`}
        onRenderError={() => {
          setErrorSource('render')
          setStatus('error')
        }}
      >
        <Explorer
          key={`${project.slug}-${retryAttempt}`}
          project={project}
          initialTab={initialTab}
          returnFocusTo={returnFocusTo}
          onClose={onClose}
        />
      </QuickExploreRenderBoundary>
    )
  }

  return (
    <dialog
      ref={fallbackDialogRef}
      className="quick-explore-dialog"
      aria-labelledby={titleId}
      aria-busy={status === 'loading'}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          const box = event.currentTarget.getBoundingClientRect()
          if (
            event.clientX < box.left ||
            event.clientX > box.right ||
            event.clientY < box.top ||
            event.clientY > box.bottom
          ) {
            dismissAndRestoreFocus()
          }
        }
      }}
      onCancel={(event) => {
        event.preventDefault()
        dismissAndRestoreFocus()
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
          onClick={dismissAndRestoreFocus}
        >
          <X size={18} aria-hidden="true" />
        </button>
      </div>

      <div className="quick-explore-body">
        {status === 'loading' ? (
          <div className="qe-status-note" role="status" aria-live="polite">
            Loading Quick Explore for {project.name}…
          </div>
        ) : (
          <div className="qe-recovery-banner" role="alert">
            <p className="qe-boundary-title">
              <AlertTriangle size={16} aria-hidden="true" />
              <span>
                {errorSource === 'render'
                  ? 'Quick Explore encountered a rendering error.'
                  : 'Quick Explore could not be loaded.'}
              </span>
            </p>
            <p>
              {errorSource === 'render'
                ? 'An unexpected rendering error occurred inside the optional explorer. The portfolio navigation and case studies remain available.'
                : 'A network or asset interruption prevented the optional explorer module from loading. The portfolio navigation and case studies remain available.'}
            </p>
            {retryAttempt > 0 && (
              <p className="small muted">
                {errorSource === 'render'
                  ? 'If rendering continues to fail, open the full case study directly or reload the page.'
                  : 'If retry attempts continue failing due to an updated deployment build, reload the page or open the case study directly.'}
              </p>
            )}
            <div className="qe-recovery-actions">
              <button
                type="button"
                className="button button-primary"
                onClick={handleRetry}
              >
                <RefreshCw size={15} aria-hidden="true" /> Retry loading
              </button>
              <a
                className="button button-secondary"
                href={`/projects/${project.slug}`}
                onClick={onClose}
              >
                Open full case study <ArrowRight size={15} aria-hidden="true" />
              </a>
              {project.demoUrl && (
                <a
                  className="text-link"
                  href={project.demoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Live demo <ArrowUpRight size={14} aria-hidden="true" />
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              )}
              <button
                type="button"
                className="qe-control-btn"
                onClick={() => window.location.reload()}
              >
                <RotateCcw size={13} aria-hidden="true" /> Reload page
              </button>
            </div>
          </div>
        )}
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
          onClick={dismissAndRestoreFocus}
        >
          Close
        </button>
      </footer>
    </dialog>
  )
}
