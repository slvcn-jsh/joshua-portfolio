import { ArrowRight, ArrowUpRight, LockKeyhole, Sparkles } from 'lucide-react'
import { useState } from 'react'
import {
  catalogProjectMeta,
  type CatalogProjectMeta,
} from '../content/catalog-meta'
import {
  featuredProjectSlugs,
  projectSummaries as projects,
  type ProjectSummary,
} from '../content/project-index'
import {
  showcaseTeasers,
  stopAllTeasers,
  type TeaserSlug,
} from '../content/teaser-index'
import { ProjectIdentity } from './ProjectIdentity'
import { QuickExploreBoundary } from './QuickExploreBoundary'
import { ShowcaseTeaser } from './ShowcaseTeaser'

const filters = ['All', 'Android', 'Cross-platform', 'Web'] as const
type Filter = (typeof filters)[number]

export function ProjectCollection() {
  const [filter, setFilter] = useState<Filter>('All')
  const [exploreState, setExploreState] = useState<{
    project: ProjectSummary
    trigger: HTMLButtonElement
  } | null>(null)

  const visible = projects.filter(
    (p) => filter === 'All' || p.platform === filter,
  )

  return (
    <section className="project-collection" aria-label="Project collection">
      <div className="collection-toolbar">
        <div
          className="collection-filters"
          role="group"
          aria-label="Filter projects by platform"
        >
          {filters.map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={filter === value}
              aria-controls="project-results"
              onClick={() => {
                stopAllTeasers()
                setFilter(value)
              }}
            >
              {value}
              <span>
                {value === 'All'
                  ? projects.length
                  : projects.filter((p) => p.platform === value).length}
              </span>
            </button>
          ))}
        </div>
        <p
          className="collection-count"
          role="status"
          aria-live="polite"
          aria-atomic="true"
        >
          {visible.length} of {projects.length} projects
        </p>
      </div>

      <div className="collection-grid" id="project-results">
        {visible.map((p) => {
          const meta = catalogProjectMeta[p.slug as CatalogProjectMeta['slug']]
          const isFeatured = featuredProjectSlugs.includes(p.slug)
          const teaser = showcaseTeasers[p.slug as TeaserSlug]

          return (
            <article
              key={p.slug}
              className={`collection-card ${p.slug}`}
              data-featured={isFeatured}
            >
              <div className="collection-media collection-teaser-media">
                <div className="collection-media-frame">
                  <ShowcaseTeaser
                    teaser={teaser}
                    sizes="(min-width: 1024px) 500px, (min-width: 768px) 400px, 340px"
                  />
                </div>
                <span className="collection-media-label">{p.previewLabel}</span>
              </div>

              <div className="collection-copy">
                <div className="collection-meta-row">
                  <span className="collection-platform-pill">{p.platform}</span>
                  {isFeatured && (
                    <span className="collection-featured-pill">
                      Featured case study
                    </span>
                  )}
                  <span className="project-status">{p.status}</span>
                </div>

                <h2 className="collection-title">
                  <ProjectIdentity project={p} />
                  <span>{p.name}</span>
                  <ArrowUpRight size={18} aria-hidden="true" />
                </h2>

                <p className="collection-headline">{p.headline}</p>
                <p className="collection-summary">{p.cardSummary}</p>

                {meta && (
                  <div className="collection-capability">
                    <span className="collection-capability-label">
                      Signature capability
                    </span>
                    <p>{meta.signatureCapability}</p>
                  </div>
                )}

                <div className="collection-experience-row">
                  {meta?.experienceBadges.map((badge) => (
                    <span key={badge} className="collection-exp-badge">
                      {badge}
                    </span>
                  ))}
                  <ul className="tag-list" aria-label={`${p.name} key stack`}>
                    {p.stack.slice(0, 3).map((tech) => (
                      <li key={tech}>{tech}</li>
                    ))}
                  </ul>
                </div>

                <div className="collection-footer">
                  <div className="collection-actions">
                    <a
                      className="text-link card-primary-link"
                      href={`/projects/${p.slug}`}
                      aria-label={`${p.name} — Case study`}
                    >
                      Case study <ArrowRight size={15} aria-hidden="true" />
                    </a>
                    <button
                      type="button"
                      className="quick-explore-trigger"
                      aria-haspopup="dialog"
                      aria-label={`Quick explore ${p.name}`}
                      onClick={(event) => {
                        stopAllTeasers()
                        setExploreState({
                          project: p,
                          trigger: event.currentTarget,
                        })
                      }}
                    >
                      <Sparkles size={13} aria-hidden="true" />
                      <span>Quick explore</span>
                    </button>
                    {p.demoUrl && (
                      <a
                        className="text-link"
                        href={p.demoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Live demo <ArrowUpRight size={14} aria-hidden="true" />
                        <span className="sr-only"> (opens in a new tab)</span>
                      </a>
                    )}
                  </div>
                  {p.repository ? (
                    <a
                      className="collection-source"
                      href={p.repository}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Public source{' '}
                      <ArrowUpRight size={13} aria-hidden="true" />
                    </a>
                  ) : (
                    <span className="collection-source">
                      <LockKeyhole size={12} aria-hidden="true" /> Private
                      source · Public case study
                    </span>
                  )}
                </div>
              </div>
            </article>
          )
        })}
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
