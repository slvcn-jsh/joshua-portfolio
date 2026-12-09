import { useEffect } from 'react'
import { ArrowRight, ArrowUpRight } from 'lucide-react'
import { availability } from '../content/site'
import { PageIntro } from '../components/Layout'

export function About() {
  useEffect(() => {
    // Restore the education deep link after hydration has settled the layout.
    if (window.location.hash === '#education') {
      document
        .getElementById('education')
        ?.scrollIntoView({ behavior: 'instant', block: 'start' })
    }
  }, [])
  return (
    <div className="container page-bottom">
      <PageIntro title="About me">
        <p>
          Fourth-year Computer Science student at FEU Institute of Technology
          focused on native Android, TypeScript web interfaces and reliable
          backend persistence.
        </p>
      </PageIntro>
      <div className="about-layout">
        <div className="about-prose">
          <section aria-labelledby="about-philosophy">
            <h2 id="about-philosophy">Engineering philosophy</h2>
            <p>
              I design around the user’s next concrete action and keep core
              day-to-day workflows independent of optional remote services. In
              PCOSina, reading a saved weekly meal plan works without new server
              generation; in Barion, reviewing SQLite FSRS flashcards stays
              available even when an AI gateway is unconfigured.
            </p>
            <p>
              Across multi-user web applications (ResolveOps and Procura), I
              treat the server as the authority for role scope, state changes
              and transaction boundaries rather than relying on hidden UI
              controls, and document verified checks alongside current limits.
            </p>
          </section>
          <section aria-labelledby="about-ownership">
            <h2 id="about-ownership">
              Individual work, research collaboration &amp; AI tooling
            </h2>
            <dl className="attribution-list">
              <div>
                <dt>Individual software engineering</dt>
                <dd>
                  Sole developer for Barion interfaces, local SQLite storage and
                  optional Python gateway, with individual engineering work
                  across FocusLoop, FreshKeep, ResolveOps and Procura.
                </dd>
              </div>
              <div>
                <dt>Collaborative academic research &amp; team events</dt>
                <dd>
                  PCOSina was developed by Team Quadrant (Larraine Carmelite R.
                  Geronimo, Janelle P. Facto, Hanna P. Libut and Joshua E.
                  Salvacion) as academic capstone research at FEU Institute of
                  Technology, earning{' '}
                  <a href="/achievements#cs-expo-2026">
                    Best Poster — 3rd Place at FEU Tech CS Expo 2026: NEOSTALGIA
                  </a>
                  ; exact individual PCOSina software responsibilities still
                  await owner confirmation. Also includes team participation in
                  campus design jams and hackathons.
                </dd>
              </div>
              <div>
                <dt>AI-assisted development workflow</dt>
                <dd>
                  I use AI coding and verification assistants (including Orca,
                  Codex and Antigravity) to accelerate implementation and
                  review, while owning architecture decisions, debugging and
                  test verification.
                </dd>
              </div>
            </dl>
          </section>
          <nav
            className="background-links"
            aria-label="More about my background"
          >
            <a className="text-link" href="/achievements">
              Achievements &amp; activities{' '}
              <ArrowRight size={16} aria-hidden="true" />
            </a>
            <a className="text-link" href="/certifications">
              Certifications <ArrowRight size={16} aria-hidden="true" />
            </a>
            <a className="text-link" href="/projects">
              Case studies <ArrowRight size={16} aria-hidden="true" />
            </a>
          </nav>
          <section aria-labelledby="about-direction">
            <h2 id="about-direction">Professional direction</h2>
            <p>
              <strong className="about-availability-inline">
                {availability.label}:
              </strong>{' '}
              {availability.detail} I am looking to contribute to production
              application teams, learn established code-review practices and
              grow across mobile, web and backend engineering.
            </p>
            <a className="text-link" href="/contact">
              Contact &amp; availability{' '}
              <ArrowUpRight size={16} aria-hidden="true" />
            </a>
          </section>
        </div>
        <aside className="education-panel" id="education">
          <div className="education-identity">
            <a
              href="https://www.feutech.edu.ph/"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="FEU Institute of Technology official website (opens in a new tab)"
            >
              <img
                src="/brands/feu-tech-128.webp"
                srcSet="/brands/feu-tech-64.webp 64w, /brands/feu-tech-128.webp 128w"
                sizes="48px"
                alt="FEU Tech"
                width="128"
                height="156"
                loading="lazy"
              />
            </a>
            <div>
              <p className="eyebrow">Education</p>
              <h2>FEU Institute of Technology</h2>
            </div>
          </div>
          <p className="education-degree">BS Computer Science</p>
          <p className="muted">Major in Software Engineering</p>
          <div className="education-meta">
            <span>Fourth-year student</span>
            <span>August 2023 – Present</span>
          </div>
          <div className="education-actions">
            <a className="text-link" href="/resume">
              View resume <ArrowRight size={16} aria-hidden="true" />
            </a>
            <a className="text-link" href="/skills">
              Technical skills <ArrowRight size={16} aria-hidden="true" />
            </a>
          </div>
        </aside>
      </div>
    </div>
  )
}
