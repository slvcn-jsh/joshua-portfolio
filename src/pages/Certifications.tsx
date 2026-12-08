import { ArrowRight, Download, Expand } from 'lucide-react'
import { PageIntro, ExternalLink } from '../components/Layout'
import { ImageViewer } from '../components/ImageViewer'
import { certificates } from '../content/certificates'

export function Certifications() {
  return (
    <div className="container page-bottom">
      <PageIntro title="Certifications">
        <p>
          Credentials in programming and enterprise technology with verified
          issuance details. Previews enlarge and original PDFs open on demand.
        </p>
      </PageIntro>
      <div className="certificate-list">
        {certificates.map((certificate) => {
          const image = {
            src: `/certificates/${certificate.slug}.webp`,
            width: 1584,
            height: 1224,
            alt: `${certificate.title} certificate awarded to Joshua Salvacion`,
            caption: `${certificate.title}. Original document issued ${certificate.issued}.`,
          }
          return (
            <article className="certificate" key={certificate.slug} data-reveal>
              <div className="certificate-copy">
                <div className="certificate-head-row">
                  <p className="eyebrow">
                    {certificate.credentialType} · {certificate.category}
                  </p>
                  <span className="certificate-validity-pill">
                    {certificate.validityShort}
                  </span>
                </div>
                <h2>{certificate.title}</h2>
                <p className="certificate-issuer">{certificate.issuer}</p>
                <p className="muted">{certificate.description}</p>
                <dl className="certificate-facts">
                  <div>
                    <dt>Credential type</dt>
                    <dd>{certificate.credentialType}</dd>
                  </div>
                  <div>
                    <dt>Issued</dt>
                    <dd>{certificate.issued}</dd>
                  </div>
                  <div>
                    <dt>Validity on document</dt>
                    <dd>{certificate.validity}</dd>
                  </div>
                  {certificate.credentialId && (
                    <div>
                      <dt>Verification code</dt>
                      <dd>{certificate.credentialId}</dd>
                    </div>
                  )}
                </dl>
                <div className="certificate-actions">
                  <a
                    className="button button-secondary"
                    href={`/certificates/${certificate.slug}.pdf`}
                    download
                  >
                    Download PDF <Download size={16} aria-hidden="true" />
                  </a>
                  <ExternalLink href={`/certificates/${certificate.slug}.pdf`}>
                    Open original PDF
                  </ExternalLink>
                  <ExternalLink href={certificate.verification}>
                    {certificate.verificationLabel}
                  </ExternalLink>
                </div>
              </div>
              <figure className="certificate-preview">
                <ImageViewer
                  image={image}
                  label="Certificate preview"
                  className="certificate-image-link"
                >
                  <img
                    src={image.src}
                    alt={image.alt}
                    width={image.width}
                    height={image.height}
                    loading="lazy"
                  />
                  <span className="certificate-enlarge">
                    <Expand size={15} aria-hidden="true" /> Enlarge certificate
                  </span>
                </ImageViewer>
                <figcaption>
                  Original document preview. Select to inspect or download the
                  PDF.
                </figcaption>
              </figure>
            </article>
          )
        })}
      </div>
      <div className="page-end-link">
        <a className="text-link" href="/skills">
          Technical skills <ArrowRight size={16} aria-hidden="true" />
        </a>
        <a className="text-link" href="/achievements">
          Achievements &amp; activities{' '}
          <ArrowRight size={16} aria-hidden="true" />
        </a>
      </div>
    </div>
  )
}
