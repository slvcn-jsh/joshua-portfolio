import { ArrowRight } from 'lucide-react'
import {
  additionalFamiliarity,
  aiAssistedWorkflowTools,
  developmentTooling,
  infrastructurePlatforms,
  skillCapabilities,
} from '../content/skills'
import { PageIntro } from '../components/Layout'
import { BrandIcon } from '../components/BrandIcon'
import { TechnologyList } from '../components/TechnologyList'

export function Skills() {
  return (
    <div className="container page-bottom">
      <PageIntro title="Technical skills">
        <p>
          Engineering capabilities backed by implemented projects, separating
          production application code from infrastructure services, development
          tools and AI-assisted workflows.
        </p>
        <p className="skills-legend small">
          Stages reflect project usage only: <strong>Primary · Applied</strong>,{' '}
          <strong>Applied in projects</strong>, and{' '}
          <strong>Additional familiarity &amp; learning</strong> — without
          self-assigned proficiency percentages.
        </p>
      </PageIntro>

      <section aria-labelledby="capabilities-heading">
        <h2 id="capabilities-heading" className="section-heading">
          Core engineering capabilities
        </h2>
        <div className="skills-list">
          {skillCapabilities.map((group) => (
            <section className="skill-row" key={group.id} data-reveal>
              <div className="skill-title">
                <h3>{group.name}</h3>
                <span className="skill-stage">{group.stage}</span>
              </div>
              <TechnologyList items={group.items} />
              <p className="muted">{group.summary}</p>
              <ul
                className="skill-evidence-links"
                aria-label={`${group.name} project evidence`}
              >
                {group.evidence.map((item) => (
                  <li key={item.href}>
                    <a href={item.href} className="skill-evidence-link">
                      <strong>{item.project}</strong>
                      <span>{item.detail}</span>
                      <ArrowRight size={14} aria-hidden="true" />
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </section>

      <section
        className="skills-ecosystem"
        aria-labelledby="ecosystem-heading"
        data-reveal
      >
        <h2 id="ecosystem-heading" className="sr-only">
          Infrastructure, development tools and AI-assisted workflows
        </h2>

        <div className="ecosystem-card">
          <div className="ecosystem-card-head">
            <p className="eyebrow">Hosting, databases &amp; integrations</p>
            <h3>Infrastructure &amp; service integrations</h3>
          </div>
          <ul className="ecosystem-list">
            {infrastructurePlatforms.map((item) => (
              <li key={item.name}>
                <BrandIcon name={item.name} />
                <div>
                  <strong>{item.name}</strong>
                  <span>{item.role}</span>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="ecosystem-card">
          <div className="ecosystem-card-head">
            <p className="eyebrow">Tooling &amp; AI collaboration</p>
            <h3>Development tools &amp; AI-assisted workflow</h3>
          </div>
          <ul className="ecosystem-list">
            {developmentTooling.map((item) => (
              <li key={item.name}>
                <BrandIcon name={item.name} />
                <div>
                  <strong>{item.name}</strong>
                  <span>{item.role}</span>
                </div>
              </li>
            ))}
          </ul>
          <div className="ecosystem-subblock">
            <p className="eyebrow">AI-assisted workflow</p>
            <ul className="ecosystem-list">
              {aiAssistedWorkflowTools.map((item) => (
                <li key={item.name}>
                  <BrandIcon name={item.name} />
                  <div>
                    <strong>{item.name}</strong>
                    <span>{item.role}</span>
                  </div>
                </li>
              ))}
            </ul>
            <p className="study-note">
              AI tools accelerate drafting, refactoring and verification checks;
              architecture, debugging and acceptance decisions remain owned and
              verified in code and tests.
            </p>
          </div>
        </div>
      </section>

      <section
        className="skills-familiarity"
        aria-labelledby="familiarity-heading"
        data-reveal
      >
        <div>
          <p className="eyebrow">Additional familiarity &amp; current focus</p>
          <h2 id="familiarity-heading">Supporting background</h2>
          <p className="muted">{additionalFamiliarity.summary}</p>
        </div>
        <TechnologyList items={[...additionalFamiliarity.items]} />
      </section>

      <div className="page-end-link">
        <a href="/projects" className="text-link">
          Explore case studies <ArrowRight size={17} aria-hidden="true" />
        </a>
        <a className="text-link" href="/certifications">
          View certifications <ArrowRight size={16} aria-hidden="true" />
        </a>
      </div>
    </div>
  )
}
