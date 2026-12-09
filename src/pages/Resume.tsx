import { ArrowRight, Download, Expand, FileText } from 'lucide-react'
import { availability, identity } from '../content/site'
import { ImageViewer } from '../components/ImageViewer'
import { PageIntro } from '../components/Layout'

export function Resume() {
  return (
    <div className="container page-bottom">
      <PageIntro title="Resume">
        <p>
          One-page software engineering internship resume covering education,
          technical skills, selected projects, awards and certifications.
        </p>
      </PageIntro>
      <div className="resume-layout">
        <figure className="resume-preview">
          <ImageViewer
            className="resume-preview-link"
            label="Joshua Escalicas Salvacion one-page resume preview"
            image={{
              src: '/images/resume/joshua-salvacion-resume.webp',
              width: 1224,
              height: 1584,
              alt: 'One-page software engineering resume for Joshua Escalicas Salvacion',
              caption:
                'Joshua Escalicas Salvacion — one-page software engineering resume (PDF document · 1 page · 62 KB).',
            }}
          >
            <img
              src="/images/resume/joshua-salvacion-resume-960.webp"
              srcSet="/images/resume/joshua-salvacion-resume-600.webp 600w, /images/resume/joshua-salvacion-resume-960.webp 960w, /images/resume/joshua-salvacion-resume.webp 1224w"
              sizes="(max-width: 767px) 92vw, 560px"
              width={1224}
              height={1584}
              loading="eager"
              fetchPriority="high"
              alt="One-page software engineering resume for Joshua Escalicas Salvacion"
            />
            <span className="certificate-enlarge">
              <Expand size={15} aria-hidden="true" /> Inspect full page
            </span>
          </ImageViewer>
        </figure>
        <div className="resume-info">
          <div className="file-icon">
            <FileText size={28} aria-hidden="true" />
          </div>
          <h2>{identity.name}</h2>
          <p>{identity.role}</p>
          <p className="small muted">{availability.detail}</p>
          <a className="button button-primary" href={identity.resume} download>
            Download resume <Download size={16} aria-hidden="true" />
          </a>
          <dl className="resume-facts">
            <div>
              <dt>Format</dt>
              <dd>PDF document</dd>
            </div>
            <div>
              <dt>Pages</dt>
              <dd>1 page</dd>
            </div>
            <div>
              <dt>File size</dt>
              <dd>62 KB</dd>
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
