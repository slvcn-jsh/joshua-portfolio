import { ArrowUpRight, Monitor } from 'lucide-react'
import { getShowcaseContract } from '../content/showcase-contract'
import { ExperienceWalkthroughCard } from './ExperienceWalkthroughCard'

export function BarionShowcase({
  href,
  active = true,
}: {
  href: string
  active?: boolean
}) {
  const contract = getShowcaseContract('barion')
  const avp = contract.avp
  if (avp.status !== 'approved') return null

  const {
    src,
    poster,
    durationLabel,
    resolution,
    fileSizeLabel,
    chapters,
    captions: {
      vttSrc,
      transcriptHref = '/demos/barion/transcript.html',
      transcriptLabel,
    },
    downloadHref = src,
    downloadLabel = 'Download recording (MP4, 2.6 MB)',
  } = avp

  return (
    <section
      className="exp-stack barion-showcase"
      aria-labelledby="barion-demo-title"
    >
      <ExperienceWalkthroughCard
        projectName="Barion"
        className="barion-avp-disclosure"
        bodyClassName="barion-avp-layout"
        active={active}
        src={src}
        poster={poster}
        width={1280}
        height={720}
        durationLabel={durationLabel}
        fileSizeLabel={fileSizeLabel}
        captionsSrc={vttSrc}
        captionsDefault={Boolean(vttSrc)}
        ariaLabel="Barion live web walkthrough with narration and English captions"
        contextId="recording-context"
        contextNote={`${durationLabel} (${resolution}) · Narrated walkthrough of the live web application on sample study material, with English captions and a full transcript.`}
        chapters={chapters}
        transcriptHref={transcriptHref}
        transcriptLabel={transcriptLabel ?? 'Read the full transcript'}
        downloadHref={downloadHref}
        downloadLabel={downloadLabel}
      />

      <div className="exp-try-card barion-demo-panel">
        <div className="exp-try-main">
          <span className="exp-try-icon" aria-hidden="true">
            <Monitor size={21} strokeWidth={1.65} />
          </span>
          <div className="exp-try-copy">
            <h3 id="barion-demo-title">Try Barion in your browser</h3>
            <p className="exp-try-desc">
              Opens the live web application on sample study material using an
              isolated browser OPFS SQLite database—no signup or password entry,
              working without an account. Optional sign-in unlocks cloud AI
              guides, smart card generation, and Bari AI Tutor.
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
          <summary>Guided steps &amp; storage boundaries</summary>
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
