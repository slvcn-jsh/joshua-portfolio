import { ArrowRight, Award, Code2, Expand } from 'lucide-react'
import {
  getPublishedAwards,
  getPublishedParticipation,
  type RecognitionEntry,
} from '../content/recognition'
import { ExternalLink, PageIntro } from '../components/Layout'
import { ImageViewer } from '../components/ImageViewer'

function AchievementEvidence({ entry }: { entry: RecognitionEntry }) {
  const hasGallery = Boolean(entry.secondaryPhotos?.length)

  return (
    <div className="event-evidence-column">
      <figure className="event-evidence">
        <ImageViewer
          className="event-image-link"
          label={`Event photograph: ${entry.title}`}
          image={{
            src: `/images/events/${entry.photo}.webp`,
            width: entry.photoWidth,
            height: entry.photoHeight,
            alt: entry.photoAlt,
            caption: entry.photoCaption,
          }}
        >
          <img
            src={`/images/events/${entry.photo}.webp`}
            srcSet={entry.photoSrcSet}
            sizes={
              entry.photoSrcSet ? '(max-width: 767px) 88vw, 320px' : undefined
            }
            alt={entry.photoAlt}
            width={entry.photoWidth}
            height={entry.photoHeight}
            loading="lazy"
          />
          <span className="certificate-enlarge">
            <Expand size={15} aria-hidden="true" /> Enlarge photo
          </span>
        </ImageViewer>
        <figcaption>
          {hasGallery
            ? 'Team Quadrant event photograph — click to inspect full size'
            : 'Click thumbnail to inspect full-size event photo'}
        </figcaption>
      </figure>

      {hasGallery && (
        <div className="event-secondary-grid">
          {entry.secondaryPhotos?.map((item) => (
            <figure
              className="event-evidence event-evidence-secondary"
              key={item.photo}
            >
              <ImageViewer
                className="event-image-link event-secondary-link"
                label={`${item.label ?? 'Secondary event photograph'}: ${entry.title}`}
                image={{
                  src: `/images/events/${item.photo}.webp`,
                  width: item.width,
                  height: item.height,
                  alt: item.alt,
                  caption: item.caption,
                }}
              >
                <img
                  src={`/images/events/${item.photo}.webp`}
                  srcSet={item.srcSet}
                  sizes={
                    item.srcSet ? '(max-width: 767px) 44vw, 155px' : undefined
                  }
                  alt={item.alt}
                  width={item.width}
                  height={item.height}
                  loading="lazy"
                />
                <span className="certificate-enlarge">
                  <Expand size={14} aria-hidden="true" />{' '}
                  {item.label ?? 'Enlarge gallery photo'}
                </span>
              </ImageViewer>
            </figure>
          ))}
        </div>
      )}
    </div>
  )
}

export function Achievements() {
  const awards = getPublishedAwards()
  const participation = getPublishedParticipation()

  return (
    <div className="container page-bottom">
      <PageIntro title="Achievements & activities">
        <p>
          Verified competition recognition separated from hackathon and
          buildathon participation, with event photographs opening on demand.
        </p>
      </PageIntro>

      <section
        className="achievement-section"
        aria-labelledby="competitive-awards-heading"
      >
        <div className="achievement-section-head">
          <h2 id="competitive-awards-heading" className="section-heading">
            Competitive awards
          </h2>
          <p className="small muted">Verified event placements</p>
        </div>
        <div className="achievement-list">
          {awards.map((entry) => (
            <article
              id={entry.id}
              className="achievement achievement-featured"
              key={entry.id}
              data-reveal
            >
              <div className="achievement-icon">
                <Award size={26} aria-hidden="true" />
              </div>
              <div className="achievement-copy">
                <div className="achievement-meta-row">
                  <p className="eyebrow">{entry.type} · Verified award</p>
                  <span className="achievement-date">{entry.date}</span>
                </div>
                <h3>{entry.title}</h3>
                <p className="achievement-venue">{entry.venue}</p>
                {entry.citation && (
                  <blockquote className="achievement-citation">
                    “{entry.citation}”
                  </blockquote>
                )}
                <p className="event-context">{entry.summary}</p>
                {entry.eventFacts && entry.eventFacts.length > 0 && (
                  <ul
                    className="achievement-facts"
                    aria-label="Verified event scale"
                  >
                    {entry.eventFacts.map((fact) => (
                      <li key={fact}>{fact}</li>
                    ))}
                  </ul>
                )}
                {(entry.projectSlug || entry.officialEventUrl) && (
                  <div className="achievement-links">
                    {entry.projectSlug && (
                      <a
                        className="text-link"
                        href={`/projects/${entry.projectSlug}`}
                      >
                        {entry.projectLabel ?? 'Project case study'}{' '}
                        <ArrowRight size={15} aria-hidden="true" />
                      </a>
                    )}
                    {entry.officialEventUrl && (
                      <ExternalLink
                        className="text-link"
                        href={entry.officialEventUrl}
                      >
                        {entry.officialEventLabel ?? 'Official event website'}
                      </ExternalLink>
                    )}
                  </div>
                )}
                {entry.certificateNote && (
                  <p className="small muted achievement-provenance-note">
                    {entry.certificateNote}
                  </p>
                )}
              </div>
              <AchievementEvidence entry={entry} />
            </article>
          ))}
        </div>
      </section>

      <section
        className="achievement-section"
        aria-labelledby="participation-heading"
      >
        <div className="achievement-section-head">
          <h2 id="participation-heading" className="section-heading">
            Technical event participation
          </h2>
          <p className="small muted">
            Hackathons and engineering buildathons attended
          </p>
        </div>
        <div className="participation-grid">
          {participation.map((entry) => (
            <article
              id={entry.id}
              className="achievement achievement-compact"
              key={entry.id}
              data-reveal
            >
              <div className="achievement-compact-head">
                <div className="achievement-icon">
                  <Code2 size={22} aria-hidden="true" />
                </div>
                <div className="achievement-copy">
                  <div className="achievement-meta-row">
                    <p className="eyebrow">{entry.type}</p>
                    <span className="achievement-date">{entry.date}</span>
                  </div>
                  <h3>{entry.title}</h3>
                  <p className="achievement-venue">{entry.venue}</p>
                </div>
              </div>
              <p className="event-context">{entry.summary}</p>
              <AchievementEvidence entry={entry} />
            </article>
          ))}
        </div>
      </section>

      <div className="page-end-link">
        <a className="text-link" href="/certifications">
          View certifications <ArrowRight size={16} aria-hidden="true" />
        </a>
        <a className="text-link" href="/about">
          About &amp; research background{' '}
          <ArrowRight size={16} aria-hidden="true" />
        </a>
      </div>
    </div>
  )
}
