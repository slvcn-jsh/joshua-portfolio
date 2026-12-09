import { ArrowUpRight, Monitor } from 'lucide-react'
import { getShowcaseContract } from '../content/showcase-contract'
import { ExperienceWalkthroughCard } from './ExperienceWalkthroughCard'

export function ProcuraDemoShowcase({
  href,
  active = true,
}: {
  href: string
  active?: boolean
}) {
  const contract = getShowcaseContract('procura')
  const avp = contract.avp

  return (
    <section
      className="exp-stack procura-showcase"
      aria-labelledby="procura-demo-title"
    >
      {avp.status === 'approved' && (
        <ExperienceWalkthroughCard
          projectName="Procura"
          className="procura-avp-disclosure"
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
          ariaLabel="Procura walkthrough with narration and English captions"
          contextId="procura-recording-context"
          contextNote={`${avp.durationLabel} (${avp.resolution}) · Narrated walkthrough of the procurement workflow using fictional company records, English captions, and a full transcript.`}
          chapters={avp.chapters}
          transcriptHref={
            avp.captions.transcriptHref ?? '/demos/procura/transcript.html'
          }
          transcriptLabel={
            avp.captions.transcriptLabel ?? 'Read full transcript'
          }
          downloadHref={avp.downloadHref ?? avp.src}
          downloadLabel={
            avp.downloadLabel ?? 'Download recording (MP4, 2.3 MB)'
          }
        />
      )}

      <div className="exp-try-card procura-demo-showcase">
        <div className="exp-try-main">
          <span className="exp-try-icon" aria-hidden="true">
            <Monitor size={21} strokeWidth={1.65} />
          </span>
          <div className="exp-try-copy">
            <h3 id="procura-demo-title">Try the procurement workflow</h3>
            <p className="exp-try-desc">
              Opens the live demo with pre-seeded roles (Start guided demo or
              Explore read-only)—no signup or password entry. Uses a shared
              fictional database with no public reset button and read-only demo
              administration.
            </p>
          </div>
          <a
            className="button button-primary exp-try-cta"
            href={href}
            target="_blank"
            rel="noopener noreferrer"
          >
            Try live demo <ArrowUpRight size={16} aria-hidden="true" />
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        </div>
        <details className="exp-steps-disclosure">
          <summary>Guided steps &amp; shared workspace rules</summary>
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
