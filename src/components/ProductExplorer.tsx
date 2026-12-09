import { ArrowRight, Expand } from 'lucide-react'
import type { Project } from '../content/projects'
import { annotations } from '../content/interactions'
import { ImageViewer } from './ImageViewer'

export function ProductExplorer({
  project,
  onNavigateEngineering,
}: {
  project: Project
  onNavigateEngineering?: () => void
}) {
  const content = annotations[project.slug]
  if (!content) return null
  const image = project.screenshots.find((item) => item.src === content.image)
  if (!image) return null
  const otherImages = project.screenshots.filter(
    (item) => item.src !== content.image,
  )

  return (
    <section
      className="exp-highlight-card product-explorer"
      aria-labelledby="exp-highlight-title"
    >
      <p className="eyebrow">Read the interface</p>
      <h3 id="exp-highlight-title">{content.title}</h3>
      <div className="exp-highlight-detail">
        <figure className="exp-highlight-media">
          <ImageViewer
            image={image}
            className="capture-link exp-highlight-thumb"
            label={`${project.name} source-linked flashcard interface capture`}
          >
            <img
              src={image.src}
              alt={image.alt}
              width={image.width}
              height={image.height}
              loading="lazy"
              decoding="async"
            />
            <span className="enlarge-label">
              <Expand size={14} aria-hidden="true" />
              Enlarge image
            </span>
          </ImageViewer>
        </figure>
        <div className="exp-highlight-copy">
          <p>
            Inspect the original source passage behind a flashcard without
            leaving the review workflow.
          </p>
          <p className="small muted">{content.note}</p>
          <a
            className="text-link exp-highlight-link"
            href="#engineering"
            onClick={(event) => {
              if (!onNavigateEngineering) return
              event.preventDefault()
              onNavigateEngineering()
            }}
          >
            Explore engineering decisions{' '}
            <ArrowRight size={15} aria-hidden="true" />
          </a>
        </div>
      </div>
      {otherImages.length > 0 && (
        <details className="additional-captures">
          <summary>
            More application captures{' '}
            <span className="small muted">({otherImages.length})</span>
          </summary>
          <div className={`screenshot-gallery ${project.slug}-gallery`}>
            {otherImages.map((screenshot) => (
              <figure key={screenshot.src}>
                <ImageViewer image={screenshot}>
                  <img
                    src={screenshot.src}
                    alt={screenshot.alt}
                    width={screenshot.width}
                    height={screenshot.height}
                    loading="lazy"
                    decoding="async"
                  />
                </ImageViewer>
                <figcaption>
                  {screenshot.caption} <span>Enlarge image ↗</span>
                </figcaption>
              </figure>
            ))}
          </div>
        </details>
      )}
    </section>
  )
}
