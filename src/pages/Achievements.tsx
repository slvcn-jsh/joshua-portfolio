import { ArrowRight, Award, Code2, Expand } from 'lucide-react'
import {
  getPublishedAwards,
  getPublishedParticipation,
  type RecognitionEntry,
} from '../content/recognition'
import { PageIntro } from '../components/Layout'
import { ImageViewer } from '../components/ImageViewer'

function AchievementEvidence({ entry }: { entry: RecognitionEntry }) {
  return (
    <figure className="event-evidence">
      <ImageViewer
        className="event-image-link"
        label="Event photograph"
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
          alt={entry.photoAlt}
          width={entry.photoWidth}
          height={entry.photoHeight}
          loading="lazy"
        />
        <span className="certificate-enlarge">
          <Expand size={15} aria-hidden="true" /> Enlarge photo
        </span>
      </ImageViewer>
      <figcaption>Click thumbnail to inspect full-size event photo</figcaption>
    </figure>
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
                <p className="event-context">{entry.summary}</p>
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
