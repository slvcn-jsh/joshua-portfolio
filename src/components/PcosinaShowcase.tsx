import { pcosinaMeta } from '../content/pcosina-metadata'
import { configuredPcosinaPreview } from '../content/pcosina-preview'
import { getShowcaseContract } from '../content/showcase-contract'
import { AndroidProjectShowcase } from './AndroidProjectShowcase'
import { ExperienceWalkthroughCard } from './ExperienceWalkthroughCard'

export function PcosinaShowcase({ active = true }: { active?: boolean }) {
  const preview = configuredPcosinaPreview()
  const contract = getShowcaseContract('pcosina')
  const avp = contract.avp
  if (avp.status !== 'approved') return null

  if (preview) {
    return (
      <AndroidProjectShowcase
        id="pcosina"
        name="PCOSina"
        theme="pcosina"
        active={active}
        eyebrow="Android · Genuine browser companion"
        title="A week of meals, shaped around you."
        description="Explore saved meals, pantry ingredients, and groceries with a fictional profile in the separately hosted React/TypeScript browser companion (not a simulation or native Compose runtime)."
        tryCardTitle="Open interactive companion"
        tryCardSummary="Separately hosted React/TypeScript browser companion with fictional sample data; live generation requires hosted authentication."
        openActionLabel="Open companion"
        tasks={[
          {
            title: 'Explore your saved week.',
            description:
              'Choose a day in Plan and open a meal for ingredients, preparation steps, and nutritional estimates.',
          },
          {
            title: 'Inspect preferences & pantry.',
            description:
              'Open Settings and Pantry to inspect budget limits, dietary exclusions, and stored ingredient quantities.',
          },
          {
            title: 'Understand hosted & reset boundaries.',
            description:
              'Restarting resets local browser demo state only (not Firebase anonymous accounts or backend job records). Live plan generation and swaps need hosted authentication and App Check.',
          },
        ]}
        note="Fictional sample workspace for wellness decision support, not medical diagnosis. Live meal generation remains outside local verification."
        version="Android application v1.10.13 · Browser companion"
        embed={{
          src: preview.embed,
          title:
            'PCOSina interactive browser preview with a fictional meal-planning workspace',
          height: 800,
        }}
        fullView={{
          href: preview.fullView,
          label: 'Open preview in full view',
        }}
        video={{
          src: pcosinaMeta.avp.src,
          poster: pcosinaMeta.avp.poster,
          width: pcosinaMeta.avp.width,
          height: pcosinaMeta.avp.height,
          durationLabel: avp.durationLabel,
          fileSizeLabel: avp.fileSizeLabel,
          label:
            'PCOSina project AVP with burned-in captions, English WebVTT track, and narration transcript',
          title: 'Watch the PCOSina AVP.',
          description:
            'A 160-second edited project film combining kitchen scenes, graphics, and historical Android screens. Narration captions and the structured transcript were reconstructed locally and checked against burned-in captions; independent listening, non-speech sound audit, and component rights clearance remain pending.',
          note: 'Retained 1080p stream from the 4K captioned master with closing credit “Developed by Quadrant”. Separate from current local browser/backend checks and Android device verification.',
          chapters: avp.chapters,
          captionsSrc: pcosinaMeta.avp.vttSrc,
          captionsDefault: true,
          transcriptHref: pcosinaMeta.avp.transcriptHref,
          transcriptLabel: 'Read the narration transcript',
        }}
      />
    )
  }

  return (
    <section
      className="android-project-showcase exp-stack pcosina-preview"
      data-showcase-theme="pcosina"
      aria-label="PCOSina experience"
    >
      <ExperienceWalkthroughCard
        projectName="PCOSina"
        className="pcosina-avp-disclosure"
        active={active}
        src={pcosinaMeta.avp.src}
        poster={pcosinaMeta.avp.poster}
        width={pcosinaMeta.avp.width}
        height={pcosinaMeta.avp.height}
        durationLabel={avp.durationLabel}
        fileSizeLabel={avp.fileSizeLabel}
        captionsSrc={pcosinaMeta.avp.vttSrc}
        captionsDefault={true}
        ariaLabel="PCOSina project AVP with burned-in captions, English WebVTT track, and narration transcript"
        contextId="pcosina-recording-context"
        contextNote="160-second narrated walkthrough combining kitchen workflow scenes, graphics, and recorded Android screens (“Developed by Quadrant”). Includes burned-in captions, English WebVTT captions, and a narration transcript. Wellness decision support, not diagnosis."
        chapters={avp.chapters}
        transcriptHref={pcosinaMeta.avp.transcriptHref}
        transcriptLabel="Read the narration transcript"
        downloadHref={pcosinaMeta.avp.src}
        downloadLabel={`Download recording (${avp.fileSizeLabel})`}
      />
    </section>
  )
}
