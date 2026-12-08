import { ArrowRight, Expand, Play } from 'lucide-react'
import { useState } from 'react'
import { resolveHomeShowcase } from '../content/home-layout'
import type { ProjectSummary } from '../content/project-index'
import { ExternalLink } from './Layout'
import { ImageViewer } from './ImageViewer'
import { ProjectIdentity } from './ProjectIdentity'
import { QuickExploreBoundary } from './QuickExploreBoundary'
import { ResponsiveCapture } from './ResponsiveCapture'

export function ProjectShowcase() {
  const { flagship, supporting, compact } = resolveHomeShowcase()
  const primaryCapture = flagship.screenshots[0]
  const secondaryCapture = flagship.screenshots[1]
  const [exploreState, setExploreState] = useState<{
    project: ProjectSummary
    trigger: HTMLButtonElement
  } | null>(null)

  function openQuickExplore(
    project: ProjectSummary,
    event: React.MouseEvent<HTMLButtonElement>,
  ) {
    setExploreState({ project, trigger: event.currentTarget })
  }

  return (
    <section className="showcase" aria-labelledby="showcase-heading">
      <div className="showcase-heading">
        <div>
          <p className="eyebrow">Selected work</p>
          <h2 id="showcase-heading">Six applications.</h2>
        </div>
        <a href="/projects" className="text-link">
          View all 6 <ArrowRight size={15} aria-hidden="true" />
        </a>
      </div>

      <div className="showcase-grid">
        <article
          id={`showcase-${flagship.slug}`}
          className={`showcase-card showcase-flagship ${flagship.slug}`}
          data-project={flagship.slug}
        >
          <div className="showcase-flagship-copy">
            <div className="showcase-card-head">
              <ProjectIdentity project={flagship} />
              <h3>{flagship.name}</h3>
              <div className="showcase-meta-pills">
                <span className="showcase-platform-pill">
                  {flagship.platform}
                </span>
                <span className="showcase-status-pill">{flagship.status}</span>
              </div>
            </div>
            <p className="showcase-summary">{flagship.summary}</p>
            <div className="showcase-card-actions">
              <a
                className="button button-primary showcase-explore-cta"
                href={`/projects/${flagship.slug}`}
              >
                Explore <ArrowRight size={15} aria-hidden="true" />
              </a>
              <button
                type="button"
                className="quick-explore-trigger"
                aria-haspopup="dialog"
                aria-label={`Quick explore ${flagship.name}`}
                onClick={(e) => openQuickExplore(flagship, e)}
              >
                <Play size={13} aria-hidden="true" />
                <span>Quick explore</span>
              </button>
            </div>
          </div>

          <div className="showcase-flagship-media">
            {primaryCapture && (
              <ImageViewer
                className="showcase-capture showcase-primary-frame"
                label={`${flagship.name} ${primaryCapture.alt}`}
                image={{
                  ...primaryCapture,
                  caption: `${flagship.name} — ${primaryCapture.caption}`,
                }}
              >
                <ResponsiveCapture
                  image={primaryCapture}
                  sizes="(max-width: 767px) 44vw, 140px"
                  loading="eager"
                  fetchPriority="high"
                />
                <span className="showcase-enlarge" aria-hidden="true">
                  <Expand size={13} />
                </span>
              </ImageViewer>
            )}
            {secondaryCapture && (
              <ImageViewer
                className="showcase-capture showcase-secondary-frame"
                label={`${flagship.name} ${secondaryCapture.alt}`}
                image={{
                  ...secondaryCapture,
                  caption: `${flagship.name} — ${secondaryCapture.caption}`,
                }}
              >
                <img
                  className="showcase-secondary"
                  src={secondaryCapture.src}
                  alt={secondaryCapture.alt}
                  width={secondaryCapture.width}
                  height={secondaryCapture.height}
                  loading="eager"
                />
                <span className="showcase-enlarge" aria-hidden="true">
                  <Expand size={13} />
                </span>
              </ImageViewer>
            )}
          </div>
        </article>

        <div className="showcase-supporting">
          {supporting.map((project) => {
            const capture = project.screenshots[0]
            return (
              <article
                key={project.slug}
                id={`showcase-${project.slug}`}
                className={`showcase-card showcase-supporting-card ${project.slug}`}
                data-project={project.slug}
              >
                {capture && (
                  <div className="showcase-supporting-media">
                    <ImageViewer
                      className="showcase-capture"
                      label={`${project.name} ${capture.alt}`}
                      image={{
                        ...capture,
                        caption: `${project.name} — ${capture.caption}`,
                      }}
                    >
                      <ResponsiveCapture
                        image={capture}
                        sizes="(max-width: 767px) 88vw, (max-width: 1279px) 42vw, 240px"
                      />
                      <span className="showcase-enlarge" aria-hidden="true">
                        <Expand size={13} />
                      </span>
                    </ImageViewer>
                  </div>
                )}
                <div className="showcase-card-body">
                  <div className="showcase-card-head">
                    <ProjectIdentity project={project} />
                    <h3>{project.name}</h3>
                    <span className="showcase-platform-pill">
                      {project.platform}
                    </span>
                  </div>
                  <p className="showcase-summary">{project.headline}</p>
                  <div className="showcase-card-actions">
                    <a className="text-link" href={`/projects/${project.slug}`}>
                      Case study <ArrowRight size={14} aria-hidden="true" />
                    </a>
                    {project.demoUrl && (
                      <ExternalLink
                        href={project.demoUrl}
                        className="text-link showcase-demo-link"
                      >
                        Live demo
                      </ExternalLink>
                    )}
                    <button
                      type="button"
                      className="quick-explore-trigger"
                      aria-haspopup="dialog"
                      aria-label={`Quick explore ${project.name}`}
                      onClick={(e) => openQuickExplore(project, e)}
                    >
                      <Play size={13} aria-hidden="true" />
                      <span>Quick explore</span>
                    </button>
                  </div>
                </div>
              </article>
            )
          })}
        </div>

        <div className="showcase-compact">
          {compact.map((project) => (
            <article
              key={project.slug}
              id={`showcase-${project.slug}`}
              className={`showcase-card showcase-compact-card ${project.slug}`}
              data-project={project.slug}
            >
              <div className="showcase-card-head">
                <ProjectIdentity project={project} />
                <h3>{project.name}</h3>
                <span className="showcase-platform-pill">
                  {project.platform}
                </span>
              </div>
              <p className="showcase-summary">{project.headline}</p>
              <div className="showcase-card-actions">
                <a className="text-link" href={`/projects/${project.slug}`}>
                  Case study <ArrowRight size={14} aria-hidden="true" />
                </a>
                {project.demoUrl && (
                  <ExternalLink
                    href={project.demoUrl}
                    className="text-link showcase-demo-link"
                  >
                    Live demo
                  </ExternalLink>
                )}
                <button
                  type="button"
                  className="quick-explore-trigger"
                  aria-haspopup="dialog"
                  aria-label={`Quick explore ${project.name}`}
                  onClick={(e) => openQuickExplore(project, e)}
                >
                  <Play size={13} aria-hidden="true" />
                  <span>Quick explore</span>
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>

      {exploreState && (
        <QuickExploreBoundary
          key={exploreState.project.slug}
          project={exploreState.project}
          returnFocusTo={exploreState.trigger}
          onClose={() => setExploreState(null)}
        />
      )}
    </section>
  )
}
