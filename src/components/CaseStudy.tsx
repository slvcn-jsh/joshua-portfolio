import { ArrowLeft, ArrowRight, Code2, Cpu, Play, Sparkles } from 'lucide-react'
import { useCallback, useEffect, useId, useRef, useState } from 'react'
import type { Project } from '../content/projects'
import { annotations } from '../content/interactions'
import { projects } from '../content/projects'
import { getShowcaseContract } from '../content/showcase-contract'
import { ExternalLink } from './Layout'
import { ScenarioWalkthrough } from './ScenarioWalkthrough'
import { CaseContents } from './CaseContents'
import { SystemMap } from './SystemMap'
import { ProjectIdentity } from './ProjectIdentity'
import { TechnologyList } from './TechnologyList'
import { ImageViewer } from './ImageViewer'
import { ResponsiveCapture } from './ResponsiveCapture'
import { FocusLoopShowcase } from './FocusLoopShowcase'
import { ProcuraDemoShowcase } from './ProcuraDemoShowcase'
import { ResolveOpsDemoShowcase } from './ResolveOpsDemoShowcase'
import { FreshKeepShowcase } from './FreshKeepShowcase'
import { PcosinaShowcase } from './PcosinaShowcase'
import { BarionShowcase } from './BarionShowcase'

export type CaseStudyDestination = 'overview' | 'experience' | 'engineering'

const DESTINATIONS: readonly { id: CaseStudyDestination; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'experience', label: 'Experience' },
  { id: 'engineering', label: 'Engineering' },
]

function destinationForHash(hash: string): CaseStudyDestination {
  const clean = hash.replace(/^#/, '').toLowerCase()
  if (
    clean === 'experience' ||
    clean === 'product' ||
    clean === 'watch' ||
    clean === 'recording'
  )
    return 'experience'
  if (
    clean === 'engineering' ||
    clean === 'architecture' ||
    clean === 'walkthrough' ||
    clean === 'validation' ||
    clean === 'learnings'
  ) {
    return 'engineering'
  }
  return 'overview'
}

export function CaseStudy({ project: p }: { project: Project }) {
  const other =
    projects[
      (projects.findIndex((x) => x.slug === p.slug) + 1) % projects.length
    ]
  const interactive = p.slug === 'pcosina' || p.slug === 'barion'
  const contract = getShowcaseContract(p.slug)

  const [activeTab, setActiveTab] = useState<CaseStudyDestination>('overview')
  const [navRequest, setNavRequest] = useState<{
    id: string
    seq: number
  } | null>(null)
  const scenario = useRef<HTMLDetailsElement>(null)
  const layoutRef = useRef<HTMLDivElement>(null)
  const destinationsBarRef = useRef<HTMLDivElement>(null)
  const tabRefs = useRef<
    Record<CaseStudyDestination, HTMLButtonElement | null>
  >({
    overview: null,
    experience: null,
    engineering: null,
  })
  const baseId = useId()

  useEffect(() => {
    const openedForPrint: HTMLDetailsElement[] = []
    const openClosedDetails = () => {
      const nodes = document.querySelectorAll<HTMLDetailsElement>(
        '.scenario-disclosure, .scenario-notes',
      )
      for (const node of nodes) {
        if (!node.open) {
          node.open = true
          openedForPrint.push(node)
        }
      }
    }
    const restoreClosedDetails = () => {
      while (openedForPrint.length > 0) {
        const node = openedForPrint.pop()
        if (node) node.open = false
      }
    }
    const mediaQuery =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('print')
        : null
    const onMediaChange = (event: MediaQueryListEvent) => {
      if (event.matches) openClosedDetails()
      else restoreClosedDetails()
    }
    if (mediaQuery?.matches) openClosedDetails()
    window.addEventListener('beforeprint', openClosedDetails)
    window.addEventListener('afterprint', restoreClosedDetails)
    mediaQuery?.addEventListener('change', onMediaChange)
    return () => {
      window.removeEventListener('beforeprint', openClosedDetails)
      window.removeEventListener('afterprint', restoreClosedDetails)
      mediaQuery?.removeEventListener('change', onMediaChange)
      restoreClosedDetails()
    }
  }, [])

  const activateSection = useCallback(
    (sectionId: string, pushHistory = true) => {
      const targetTab = destinationForHash(sectionId)
      setActiveTab(targetTab)
      if (sectionId === 'walkthrough' && scenario.current) {
        scenario.current.open = true
      }
      if (pushHistory && window.location.hash !== `#${sectionId}`) {
        window.history.pushState(null, '', `#${sectionId}`)
      }
      setNavRequest((prev) => ({ id: sectionId, seq: (prev?.seq ?? 0) + 1 }))
    },
    [],
  )

  useEffect(() => {
    if (!navRequest) return
    const section = document.getElementById(navRequest.id)
    if (!section || section.offsetParent === null) return
    if (navRequest.id === 'walkthrough' && scenario.current) {
      scenario.current.open = true
    }
    section.scrollIntoView({ block: 'start', behavior: 'instant' })
    const heading = section.querySelector('h2')
    if (heading) {
      heading.tabIndex = -1
      heading.focus({ preventScroll: true })
    }
  }, [navRequest, activeTab])

  useEffect(() => {
    const syncFromHash = () => {
      const clean = window.location.hash.replace(/^#/, '')
      if (!clean) {
        setActiveTab('overview')
        return
      }
      const mapped = destinationForHash(clean)
      setActiveTab(mapped)
      if (clean === 'walkthrough' && scenario.current) {
        scenario.current.open = true
      }
      window.requestAnimationFrame(() => {
        const target = document.getElementById(clean)
        target?.scrollIntoView({ block: 'start', behavior: 'instant' })
      })
    }

    syncFromHash()
    window.addEventListener('hashchange', syncFromHash)
    window.addEventListener('popstate', syncFromHash)
    return () => {
      window.removeEventListener('hashchange', syncFromHash)
      window.removeEventListener('popstate', syncFromHash)
    }
  }, [p.slug])

  function selectDestination(tab: CaseStudyDestination) {
    setActiveTab(tab)
    const nextHash =
      tab === 'experience'
        ? '#experience'
        : tab === 'engineering'
          ? '#engineering'
          : '#overview'
    if (window.location.hash !== nextHash) {
      window.history.pushState(null, '', nextHash)
    }
    const layoutEl = layoutRef.current
    const barBottom =
      destinationsBarRef.current?.getBoundingClientRect().bottom ?? 0
    if (layoutEl && barBottom > 0) {
      const layoutTop = layoutEl.getBoundingClientRect().top
      if (layoutTop < barBottom) {
        const reducedMotion =
          typeof window.matchMedia === 'function' &&
          window.matchMedia('(prefers-reduced-motion: reduce)').matches
        window.scrollTo({
          top: Math.max(0, window.scrollY + layoutTop - barBottom - 8),
          behavior: reducedMotion ? 'instant' : 'instant',
        })
      }
    }
  }

  function handleTabKeyDown(
    event: React.KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) {
    let nextIndex: number
    if (event.key === 'ArrowRight')
      nextIndex = (index + 1) % DESTINATIONS.length
    else if (event.key === 'ArrowLeft')
      nextIndex = (index - 1 + DESTINATIONS.length) % DESTINATIONS.length
    else if (event.key === 'Home') nextIndex = 0
    else if (event.key === 'End') nextIndex = DESTINATIONS.length - 1
    else return

    event.preventDefault()
    const nextTab = DESTINATIONS[nextIndex].id
    selectDestination(nextTab)
    tabRefs.current[nextTab]?.focus()
  }

  return (
    <div className="container case-page">
      <header className="case-hero case-hero-compact">
        <a className="back-link" href="/projects">
          <ArrowLeft size={16} aria-hidden="true" />
          All projects
        </a>
        <div className="case-hero-meta">
          <p className="eyebrow">{p.category}</p>
          <span className="case-hero-status">
            {contract.experienceTypeLabel}
          </span>
        </div>
        <h1>
          <ProjectIdentity project={p} />
          {p.name}
        </h1>
      </header>

      <div className="case-destinations-bar" ref={destinationsBarRef}>
        <div
          className="case-destinations"
          role="tablist"
          aria-label="Case study views"
        >
          {DESTINATIONS.map((dest, index) => {
            const selected = activeTab === dest.id
            return (
              <button
                key={dest.id}
                ref={(el) => {
                  tabRefs.current[dest.id] = el
                }}
                id={`${baseId}-tab-${dest.id}`}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls={`${baseId}-panel-${dest.id}`}
                tabIndex={selected ? 0 : -1}
                onClick={() => selectDestination(dest.id)}
                onKeyDown={(e) => handleTabKeyDown(e, index)}
              >
                {dest.id === 'overview' && (
                  <Sparkles size={15} aria-hidden="true" />
                )}
                {dest.id === 'experience' && (
                  <Play size={15} aria-hidden="true" />
                )}
                {dest.id === 'engineering' && (
                  <Cpu size={15} aria-hidden="true" />
                )}
                <span>{dest.label}</span>
              </button>
            )
          })}
        </div>
        <nav className="case-nojs-jumps" aria-label="Case study sections">
          <a href="#overview">Overview</a>
          <a href="#product">Experience</a>
          <a href="#architecture">Engineering</a>
        </nav>
      </div>

      <div className="case-panels" ref={layoutRef}>
        <div
          id={`${baseId}-panel-overview`}
          className="case-panel"
          role="tabpanel"
          aria-labelledby={`${baseId}-tab-overview`}
          data-case-panel="overview"
          data-active={activeTab === 'overview'}
        >
          <section id="overview" className="case-section case-overview-hero">
            <div className="case-opening">
              <div className="case-opening-copy">
                <h2>Overview</h2>
                <p className="case-summary">{p.summary}</p>
                <ul
                  className="tag-list case-overview-stack"
                  aria-label="Core technologies"
                >
                  {p.stack.slice(0, 6).map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
                <div className="case-overview-actions">
                  <a
                    className="button button-primary"
                    href="#experience"
                    onClick={(e) => {
                      e.preventDefault()
                      selectDestination('experience')
                    }}
                  >
                    Explore experience{' '}
                    <ArrowRight size={16} aria-hidden="true" />
                  </a>
                  <a
                    className="text-link"
                    href="#architecture"
                    onClick={(e) => {
                      e.preventDefault()
                      activateSection('architecture')
                    }}
                  >
                    Architecture &amp; evidence{' '}
                    <ArrowRight size={15} aria-hidden="true" />
                  </a>
                </div>
              </div>
              <figure
                className={`case-opening-media ${p.platform === 'Android' ? 'case-opening-native' : ''}`}
              >
                <ImageViewer
                  image={p.screenshots[0]}
                  className="case-opening-capture"
                  label={`${p.name} opening application capture`}
                >
                  <div className="case-opening-images">
                    <ResponsiveCapture
                      image={p.screenshots[0]}
                      sizes={
                        p.platform === 'Android'
                          ? '180px'
                          : '(min-width: 1024px) 500px, 350px'
                      }
                      loading="eager"
                      fetchPriority="high"
                    />
                    {p.platform === 'Android' && p.screenshots[1] && (
                      <ResponsiveCapture
                        image={p.screenshots[1]}
                        sizes="150px"
                        decorative
                      />
                    )}
                  </div>
                  <span className="case-opening-enlarge">
                    View full capture{' '}
                    <ArrowRight size={15} aria-hidden="true" />
                  </span>
                </ImageViewer>
                <figcaption>{p.previewLabel}</figcaption>
              </figure>
            </div>
          </section>

          <div className="project-brief" id="contributions">
            <div>
              <h2>{p.contributionHeading ?? 'Development work'}</h2>
              <p>{p.ownership}</p>
              {p.recognition && (
                <p className="case-recognition-note">
                  <strong>{p.recognition.title}:</strong> {p.recognition.detail}{' '}
                  <a className="text-link" href={p.recognition.href}>
                    {p.recognition.ctaLabel}{' '}
                    <ArrowRight size={15} aria-hidden="true" />
                  </a>
                </p>
              )}
              <p className="brief-assistance">
                Developed with AI coding assistance.
              </p>
            </div>
            <div>
              <h2>Current evidence</h2>
              <p>{p.verification.summary}</p>
              <p className="small muted">{p.verification.scope}</p>
              <a
                className="text-link"
                href="#validation"
                onClick={(e) => {
                  e.preventDefault()
                  activateSection('validation')
                }}
              >
                Scope &amp; limitations{' '}
                <ArrowRight size={15} aria-hidden="true" />
              </a>
            </div>
          </div>

          <section className="case-section case-problem-section">
            <h2>Problem &amp; approach</h2>
            <p>{p.problem}</p>
            <p>{p.solution}</p>
            <ol className="compact-workflow" id="workflow">
              {p.workflow.map((step, i) => (
                <li key={step.title}>
                  <span className="mono">0{i + 1}</span>
                  <h3>{step.title}</h3>
                  <p>{step.text}</p>
                </li>
              ))}
            </ol>

            <ul className="feature-summary">
              {p.features.map((f) => (
                <li key={f.title}>
                  <strong>{f.title}</strong>
                  <span>{f.text}</span>
                </li>
              ))}
            </ul>

            <div className="case-route-cards">
              <a
                className="case-route-card"
                href="#product"
                onClick={(e) => {
                  e.preventDefault()
                  activateSection('product')
                }}
              >
                <span className="eyebrow">Experience</span>
                <strong>{contract.signatureJourneyTitle}</strong>
                <span className="small muted">
                  {contract.avp.status === 'approved'
                    ? `${contract.avp.durationLabel} AVP · ${contract.experienceTypeLabel}`
                    : `${contract.experienceTypeLabel} · Reviewed captures`}
                </span>
              </a>
              <a
                className="case-route-card"
                href="#architecture"
                onClick={(e) => {
                  e.preventDefault()
                  activateSection('architecture')
                }}
              >
                <span className="eyebrow">Engineering</span>
                <strong>Architecture, decisions &amp; evidence</strong>
                <span className="small muted">
                  {contract.revisions.testedRevision ??
                    'Sanitized verification record'}
                </span>
              </a>
            </div>
          </section>
        </div>

        <div
          id={`${baseId}-panel-experience`}
          className="case-panel"
          role="tabpanel"
          aria-labelledby={`${baseId}-tab-experience`}
          data-case-panel="experience"
          data-active={activeTab === 'experience'}
        >
          <div id="experience" className="case-experience-anchor">
            <section id="product" className="case-section case-section-first">
              <h2>Experience {p.name}</h2>
              <p className="exp-subtitle">
                {p.slug === 'pcosina'
                  ? 'Watch the full application walkthrough.'
                  : 'Watch the application or explore its available experience.'}
              </p>
              {p.slug === 'pcosina' && (
                <PcosinaShowcase active={activeTab === 'experience'} />
              )}
              {p.slug === 'barion' && p.demoUrl && (
                <BarionShowcase
                  href={p.demoUrl}
                  active={activeTab === 'experience'}
                />
              )}
              {p.slug === 'procura' && p.demoUrl && (
                <ProcuraDemoShowcase
                  href={p.demoUrl}
                  active={activeTab === 'experience'}
                />
              )}
              {p.slug === 'resolveops' && (
                <ResolveOpsDemoShowcase
                  href={p.demoUrl}
                  active={activeTab === 'experience'}
                />
              )}
              {p.slug === 'focusloop' && (
                <FocusLoopShowcase active={activeTab === 'experience'} />
              )}
              {p.slug === 'freshkeep' && (
                <FreshKeepShowcase active={activeTab === 'experience'} />
              )}

              <div className="exp-engineering-cue">
                <span>Interested in how it works?</span>
                <a
                  className="text-link"
                  href="#engineering"
                  onClick={(e) => {
                    e.preventDefault()
                    activateSection('engineering')
                  }}
                >
                  Explore engineering{' '}
                  <ArrowRight size={15} aria-hidden="true" />
                </a>
              </div>
            </section>
          </div>
        </div>

        <div
          id={`${baseId}-panel-engineering`}
          className="case-panel"
          role="tabpanel"
          aria-labelledby={`${baseId}-tab-engineering`}
          data-case-panel="engineering"
          data-active={activeTab === 'engineering'}
        >
          <div className="case-layout case-engineering-layout">
            <aside className="case-aside">
              <CaseContents
                activeDestination={activeTab}
                onNavigateSection={(sectionId) => activateSection(sectionId)}
              />
            </aside>
            <article className="case-body">
              <section
                id="architecture"
                className="case-section case-section-first"
              >
                <h2>System architecture</h2>
                <SystemMap project={p} />
                {interactive && (
                  <details className="scenario-disclosure" ref={scenario}>
                    <summary>Explore the failure path</summary>
                    <ScenarioWalkthrough slug={p.slug} />
                  </details>
                )}
                <TechnologyList items={p.stack} />
              </section>
              <section id="engineering" className="case-section">
                <h2>Engineering decisions</h2>
                <div className="decision-list">
                  {p.decisions.map((d) => (
                    <div key={d.title}>
                      <h3>{d.title}</h3>
                      <p>{d.text}</p>
                      {p.repository ? (
                        <ExternalLink
                          className="text-link decision-evidence"
                          href={`${p.repository}/blob/${p.sourceRef}/${d.evidence.path}`}
                        >
                          Source: {d.evidence.label}
                        </ExternalLink>
                      ) : (
                        <p className="small muted decision-evidence">
                          Reviewed: {d.evidence.label}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
                <div className="engineering-account">
                  <p className="eyebrow">Implementation in focus</p>
                  <h3>{p.account.title}</h3>
                  <dl>
                    <dt>Problem</dt>
                    <dd>{p.account.problem}</dd>
                    <dt>Implementation</dt>
                    <dd>{p.account.implementation}</dd>
                    {p.slug === 'barion' &&
                      annotations.barion?.items.map((item) => (
                        <div key={item.label}>
                          <dt>
                            {item.label}: {item.title}
                          </dt>
                          <dd>{item.text}</dd>
                        </div>
                      ))}
                  </dl>
                </div>
              </section>
              <section id="validation" className="case-section">
                <h2>Verification &amp; status</h2>
                <h3>{p.verification.summary}</h3>
                <p className="small muted">{p.verification.scope}</p>
                <p>{p.account.verification}</p>
                <p className="verification-limit">{p.account.limit}</p>
                {p.verification.record && (
                  <a
                    className="text-link"
                    href={p.verification.record}
                    download
                  >
                    Download verification record (JSON)
                    <ArrowRight size={15} aria-hidden="true" />
                  </a>
                )}
                <div className="case-revision-box">
                  <p className="eyebrow">
                    Revision &amp; experience provenance
                  </p>
                  <dl className="revision-ledger">
                    {contract.revisions.testedRevision && (
                      <>
                        <dt>Tested revision</dt>
                        <dd>
                          {contract.revisions.testedRevision}
                          {contract.revisions.testedDate
                            ? ` (${contract.revisions.testedDate})`
                            : ''}
                        </dd>
                      </>
                    )}
                    {contract.revisions.mediaRevision && (
                      <>
                        <dt>Showcase media</dt>
                        <dd>
                          {contract.revisions.mediaRevision}
                          {contract.revisions.mediaDate
                            ? ` (${contract.revisions.mediaDate})`
                            : ''}
                        </dd>
                      </>
                    )}
                    <dt>Observed deployed</dt>
                    <dd>
                      {contract.revisions.observedDeployedRevision
                        ? `${contract.revisions.observedDeployedRevision}${contract.revisions.observedDeployedAt ? ` (${contract.revisions.observedDeployedAt})` : ''}`
                        : 'Unavailable / not separately verified'}
                    </dd>
                    <dt>Experience mode</dt>
                    <dd>
                      {contract.experienceTypeLabel} ·{' '}
                      {contract.tryExperience.resetNote}
                    </dd>
                  </dl>
                  <p className="small muted">{contract.limitations}</p>
                  <p className="small muted">
                    {contract.revisions.deploymentStatusNote}
                  </p>
                  <p className="small muted">
                    {contract.revisions.attributionNote}
                  </p>
                </div>
                <div className="status-panel">
                  <h3>{p.status}</h3>
                  <p>{p.result}</p>
                  <p className="muted">{p.limitations}</p>
                </div>
              </section>
              <section id="learnings" className="case-section">
                <h2>Lessons &amp; next steps</h2>
                <p>{p.lessons}</p>
                <p>{p.next}</p>
                <div className="source-panel">
                  <h3>
                    {p.repository
                      ? 'Explore the implementation'
                      : 'Source & evidence access'}
                  </h3>
                  {!p.repository && (
                    <>
                      <p className="private-source-note">
                        Source repository is private
                      </p>
                      <p>
                        The repository remains private. This case study shares
                        reviewed implementation summaries and safe application
                        captures, not source code or operational records.
                      </p>
                    </>
                  )}
                  <div className="source-links">
                    {p.repository && (
                      <ExternalLink href={p.repository}>
                        <Code2 size={17} aria-hidden="true" /> View repository
                      </ExternalLink>
                    )}
                    {p.repository &&
                      p.evidence.map((e) => (
                        <ExternalLink
                          key={e.path}
                          href={`${p.repository}/blob/${p.sourceRef}/${e.path}`}
                        >
                          {e.label}
                        </ExternalLink>
                      ))}
                  </div>
                  <p className="small muted">{p.snapshot}</p>
                </div>
              </section>
            </article>
          </div>
        </div>
      </div>

      <a className="next-project" href={`/projects/${other.slug}`}>
        <div>
          <span className="eyebrow">Another project</span>
          <h2>{other.name}</h2>
          <p>{other.category}</p>
        </div>
        <ArrowRight size={28} aria-hidden="true" />
      </a>
    </div>
  )
}
