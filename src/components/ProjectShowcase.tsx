import { ArrowRight, Sparkles } from 'lucide-react'
import { useState } from 'react'
import { resolveHomeShowcase } from '../content/home-layout'
import type { ProjectSummary } from '../content/project-index'
import {
  showcaseTeasers,
  stopAllTeasers,
  type TeaserSlug,
} from '../content/teaser-index'
import { ExternalLink } from './Layout'
import { ProjectIdentity } from './ProjectIdentity'
import { QuickExploreBoundary } from './QuickExploreBoundary'
import { ShowcaseTeaser } from './ShowcaseTeaser'

export function ProjectShowcase() {
  const { flagship, supporting, compact } = resolveHomeShowcase()
  const flagshipTeaser = showcaseTeasers[flagship.slug as TeaserSlug]
  const [exploreState, setExploreState] = useState<{
    project: ProjectSummary
    trigger: HTMLButtonElement
  } | null>(null)

  function openQuickExplore(
    project: ProjectSummary,
    event: React.MouseEvent<HTMLButtonElement>,
  ) {
    stopAllTeasers()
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
            <p className="showcase-summary">{flagship.cardSummary}</p>
            <div className="showcase-card-actions">
              <a
                className="button button-primary showcase-explore-cta card-primary-link"
                href={`/projects/${flagship.slug}`}
                aria-label={`${flagship.name} — Case study`}
              >
                Case study <ArrowRight size={15} aria-hidden="true" />
              </a>
              <button
                type="button"
                className="quick-explore-trigger"
                aria-haspopup="dialog"
                aria-label={`Quick explore ${flagship.name}`}
                onClick={(e) => openQuickExplore(flagship, e)}
              >
                <Sparkles size={13} aria-hidden="true" />
                <span>Quick explore</span>
              </button>
            </div>
          </div>

          <div className="showcase-flagship-media">
            {flagshipTeaser && (
              <div className="showcase-capture showcase-flagship-teaser">
                <ShowcaseTeaser
                  teaser={flagshipTeaser}
                  sizes="(max-width: 767px) 88vw, 280px"
                  loading="eager"
                  fetchPriority="high"
                />
              </div>
            )}
          </div>
        </article>

        <div className="showcase-supporting">
          {supporting.map((project) => {
            const teaser = showcaseTeasers[project.slug as TeaserSlug]
            return (
              <article
                key={project.slug}
                id={`showcase-${project.slug}`}
                className={`showcase-card showcase-supporting-card ${project.slug}`}
                data-project={project.slug}
              >
                {teaser && (
                  <div className="showcase-supporting-media">
                    <div className="showcase-capture showcase-supporting-teaser">
                      <ShowcaseTeaser
                        teaser={teaser}
                        sizes="(max-width: 767px) 88vw, 224px"
                        loading="eager"
                      />
                    </div>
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
                  <p className="showcase-summary">{project.cardSummary}</p>
                  <div className="showcase-card-actions">
                    <a
                      className="text-link card-primary-link"
                      href={`/projects/${project.slug}`}
                      aria-label={`${project.name} — Case study`}
                    >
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
                      <Sparkles size={13} aria-hidden="true" />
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
              <p className="showcase-summary">{project.cardSummary}</p>
              <div className="showcase-card-actions">
                <a
                  className="text-link card-primary-link"
                  href={`/projects/${project.slug}`}
                  aria-label={`${project.name} — Case study`}
                >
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
                  <Sparkles size={13} aria-hidden="true" />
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
