import { ArrowRight, Award, Download } from 'lucide-react'
import { availability, identity } from '../content/site'
import { getHomeRecognition } from '../content/recognition'
import { BrandIcon } from '../components/BrandIcon'
import { TechnologyList } from '../components/TechnologyList'
import { ProjectShowcase } from '../components/ProjectShowcase'

export function Home() {
  const recognition = getHomeRecognition()

  return (
    <div className="container home-page">
      <section className="home-introduction" aria-labelledby="intro-title">
        <p className="intro-role">{identity.role}</p>
        <h1 id="intro-title">
          Joshua Escalicas
          <br />
          <span>Salvacion</span>
        </h1>
        <div className="intro-context">
          <p className="intro-description">
            I build Android applications and dependable web workflows.
          </p>
          <p className="intro-availability">{availability.detail}</p>
          <a className="intro-education" href="/about#education">
            <span className="education-mini-mark">
              <img
                src="/brands/feu-tech-64.webp"
                srcSet="/brands/feu-tech-64.webp 64w, /brands/feu-tech-128.webp 128w"
                sizes="26px"
                alt=""
                width="64"
                height="78"
              />
            </span>
            <span>
              <strong>FEU Institute of Technology</strong>
              <span>
                BS Computer Science · Software Engineering
                <br />
                Fourth-year student
              </span>
            </span>
          </a>
          <div className="intro-languages">
            <span>Primary languages</span>
            <TechnologyList
              items={['Kotlin', 'Python', 'TypeScript']}
              primary
            />
          </div>
          <div className="hero-actions">
            <a className="button button-primary" href="/projects">
              Explore projects <ArrowRight size={16} aria-hidden="true" />
            </a>
            <a
              className="button button-secondary"
              href={identity.resume}
              download
            >
              Download resume <Download size={16} aria-hidden="true" />
            </a>
          </div>
          {recognition.length > 0 && (
            <div
              className="intro-recognition"
              aria-label="Selected recognition"
            >
              <p className="intro-recognition-label">Selected recognition</p>
              {recognition.map((entry) => (
                <a
                  key={entry.id}
                  className="intro-recognition-item"
                  href="/achievements"
                >
                  <Award size={16} aria-hidden="true" />
                  <span>
                    <strong>{entry.title}</strong>
                    <span>
                      {entry.type} · {entry.date}
                    </span>
                  </span>
                </a>
              ))}
            </div>
          )}
          <div className="intro-links">
            <a
              className="intro-email text-link"
              href={`mailto:${identity.email}`}
            >
              {identity.email}
            </a>
            <a
              className="intro-social-link text-link"
              href={identity.github}
              target="_blank"
              rel="noopener noreferrer"
            >
              <BrandIcon name="GitHub" /> GitHub
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
            <a
              className="intro-social-link text-link"
              href={identity.linkedin}
              target="_blank"
              rel="noopener noreferrer"
            >
              <BrandIcon name="LinkedIn" /> LinkedIn
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          </div>
        </div>
      </section>
      <ProjectShowcase />
    </div>
  )
}
