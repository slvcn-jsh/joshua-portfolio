import { ChevronDown, Expand, Images } from 'lucide-react'
import type { ReactNode } from 'react'
import type { Project } from '../content/projects'
import { ImageViewer } from './ImageViewer'

export function ProjectGallery({ project }: { project: Project }) {
  return (
    <div
      className={`project-gallery ${project.platform === 'Android' ? 'native-gallery' : 'web-gallery'}`}
    >
      {project.screenshots.map((capture, index) => (
        <figure key={capture.src}>
          <ImageViewer
            image={capture}
            label={`${project.name} capture ${index + 1}`}
            className={`gallery-capture${capture.height > capture.width * 2.5 ? ' gallery-tall' : ''}`}
          >
            <span className="gallery-viewport">
              <img
                src={capture.src}
                alt={capture.alt}
                width={capture.width}
                height={capture.height}
                loading="lazy"
              />
            </span>
            <span className="gallery-expand">
              <Expand size={15} aria-hidden="true" /> Enlarge full capture
            </span>
          </ImageViewer>
          <figcaption>{capture.caption}</figcaption>
        </figure>
      ))}
    </div>
  )
}

export function SavedCapturesDisclosure({
  project,
  title = 'Saved captures',
  description,
  primaryCard = false,
}: {
  project: Project
  title?: string
  description: ReactNode
  primaryCard?: boolean
}) {
  if (!project.screenshots.length) return null
  return (
    <details
      className={`exp-captures-disclosure ${primaryCard ? 'exp-try-card' : 'exp-secondary-disclosure'}`}
    >
      <summary className="exp-try-summary">
        <span className="exp-try-icon" aria-hidden="true">
          <Images size={21} strokeWidth={1.65} />
        </span>
        <span className="exp-try-copy">
          <strong>{title}</strong>
          <span className="exp-try-desc">{description}</span>
          <span className="exp-try-action">
            Inspect {project.screenshots.length} saved captures
          </span>
        </span>
        <ChevronDown
          size={20}
          className="exp-card-chevron"
          aria-hidden="true"
        />
      </summary>
      <div className="exp-captures-body">
        <ProjectGallery project={project} />
      </div>
    </details>
  )
}
