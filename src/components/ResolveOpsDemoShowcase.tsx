import { ArrowUpRight, Monitor } from 'lucide-react'
import { getShowcaseContract } from '../content/showcase-contract'
import { ExperienceWalkthroughCard } from './ExperienceWalkthroughCard'

export function ResolveOpsDemoShowcase({
  href,
  active = true,
}: {
  href?: string
  active?: boolean
}) {
  const contract = getShowcaseContract('resolveops')
  const avp = contract.avp

  return (
    <section
      className="exp-stack resolveops-showcase"
      aria-labelledby="resolveops-demo-title"
    >
      {avp.status === 'approved' && (
        <ExperienceWalkthroughCard
          projectName="ResolveOps"
          className="resolveops-avp-disclosure"
          bodyClassName="barion-avp-layout"
          active={active}
          src={avp.src}
          poster={avp.poster}
          width={1280}
          height={720}
          durationLabel={avp.durationLabel}
          fileSizeLabel={avp.fileSizeLabel}
          captionsSrc={avp.captions.vttSrc}
          captionsDefault={Boolean(avp.captions.vttSrc)}
          ariaLabel="ResolveOps walkthrough with narration and English captions"
          contextId="resolveops-recording-context"
          contextNote={`${avp.durationLabel} (${avp.resolution}) · Narrated walkthrough following an IT service request from report to resolution with fictional data, English captions, and a full transcript.`}
          chapters={avp.chapters}
          transcriptHref={
            avp.captions.transcriptHref ?? '/demos/resolveops/transcript.html'
          }
          transcriptLabel={
            avp.captions.transcriptLabel ?? 'Read full transcript'
          }
          downloadHref={avp.downloadHref ?? avp.src}
          downloadLabel={
            avp.downloadLabel ?? 'Download recording (MP4, 2.7 MB)'
          }
        />
      )}

      <div className="exp-try-card">
        <div className="exp-try-main">
          <span className="exp-try-icon" aria-hidden="true">
            <Monitor size={21} strokeWidth={1.65} />
          </span>
          <div className="exp-try-copy">
            <h3 id="resolveops-demo-title">
              Follow a request from report to resolution
            </h3>
            <p className="exp-try-desc">
              {href
                ? 'Creates a temporary isolated fictional workspace for up to two hours with role switching and reset—no signup or password entry. Uploads, security changes, and integrations are restricted; free hosting can sleep between visits.'
                : 'The working demo has been exercised locally; public access is not configured in this build.'}
            </p>
          </div>
          {href && (
            <a
              className="button button-primary exp-try-cta"
              href={href}
              target="_blank"
              rel="noopener noreferrer"
            >
              Try ResolveOps <ArrowUpRight size={16} aria-hidden="true" />
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          )}
        </div>
        <details className="exp-steps-disclosure">
          <summary>Guided steps &amp; temporary workspace notes</summary>
          <ol className="barion-showcase-tasks">
            {contract.guidedSteps.map((step) => (
              <li key={step.title}>
                <strong>{step.title}.</strong> {step.instruction}
              </li>
            ))}
          </ol>
        </details>
      </div>
    </section>
  )
}
