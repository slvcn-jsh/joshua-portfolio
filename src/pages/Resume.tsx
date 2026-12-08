import { ArrowRight, Download, FileText, LockKeyhole } from 'lucide-react'
import { availability, identity } from '../content/site'
import { PageIntro } from '../components/Layout'

export function Resume() {
  return (
    <div className="container page-bottom">
      <PageIntro title="Resume">
        <p>
          One-page PDF summarizing education, technical skills, selected
          projects and campus activities. Download directly below — no request
          form or gate required.
        </p>
      </PageIntro>
      <div className="resume-layout">
        <div className="resume-preview resume-obscured">
          <div className="resume-silhouette" aria-hidden="true">
            <div className="resume-silhouette-title" />
            <div className="resume-silhouette-subtitle" />
            {Array.from({ length: 4 }, (_, section) => (
              <div className="resume-silhouette-section" key={section}>
                <span />
                {Array.from({ length: 4 }, (_, line) => (
                  <i key={line} />
                ))}
              </div>
            ))}
          </div>
          <div className="resume-download-cover">
            <LockKeyhole size={26} aria-hidden="true" />
            <p>Take a closer look.</p>
            <span>Download the PDF to read my resume.</span>
            <a
              className="button button-primary"
              href={identity.resume}
              download
            >
              Download resume <Download size={16} aria-hidden="true" />
            </a>
          </div>
        </div>
        <div className="resume-info">
          <div className="file-icon">
            <FileText size={28} aria-hidden="true" />
          </div>
          <h2>{identity.name}</h2>
          <p>{identity.role}</p>
          <p className="small muted">{availability.detail}</p>
          <dl className="resume-facts">
            <div>
              <dt>Format</dt>
              <dd>PDF document · 1 page · 62 KB</dd>
            </div>
            <div>
              <dt>Access</dt>
              <dd>Direct download without authentication or approval gates</dd>
            </div>
            <div>
              <dt>Preview style</dt>
              <dd>
                Obscured silhouette is an intentional presentation choice rather
                than a restriction.
              </dd>
            </div>
          </dl>
          <div className="panel-rule" />
          <p className="small muted">
            Looking for implementation evidence or credential details?
          </p>
          <div className="resume-links">
            <a className="text-link" href="/projects">
              Read the case studies <ArrowRight size={16} aria-hidden="true" />
            </a>
            <a className="text-link" href="/skills">
              Technical skills <ArrowRight size={16} aria-hidden="true" />
            </a>
            <a className="text-link" href="/contact">
              Contact &amp; availability{' '}
              <ArrowRight size={16} aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </div>
  )
}
