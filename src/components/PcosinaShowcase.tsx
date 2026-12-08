import { AndroidProjectShowcase } from './AndroidProjectShowcase'
import { pcosinaMeta } from '../content/pcosina-metadata'
import { configuredPcosinaPreview } from '../content/pcosina-preview'

export function PcosinaShowcase({ active = true }: { active?: boolean }) {
  const preview = configuredPcosinaPreview()
  return (
    <AndroidProjectShowcase
      id="pcosina"
      name="PCOSina"
      theme="pcosina"
      active={active}
      eyebrow="Android · Genuine browser companion"
      title="A week of meals, shaped around you."
      description="Explore saved meals, pantry ingredients, and groceries with a fictional profile in the separately hosted React/TypeScript browser companion (not a simulation or native Compose runtime)."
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
      note="Fictional companion workspace, separate from regular accounts. The starting week is historical solver output with rebased display dates; hosted authenticated generation, swaps, background reminders, and support delivery remain outside local verification. Wellness decision support, not diagnosis."
      version={`Android reference 1.10.13 · Companion baseline ${pcosinaMeta.baselineShort} (${pcosinaMeta.workingTree}) · AVP stream prepared ${pcosinaMeta.avp.mediaDateLabel}`}
      embed={
        preview
          ? {
              src: preview.embed,
              title:
                'PCOSina interactive browser preview with a fictional meal-planning workspace',
              height: 800,
            }
          : null
      }
      fullView={
        preview
          ? { href: preview.fullView, label: 'Open preview in full view' }
          : null
      }
      previewFallback={
        <p>
          The interactive browser companion is being prepared on its own domain
          (<code>PCOSINA_PREVIEW_URL</code> unset in this build, and hosted
          authenticated generation remains unverified). Watch the project AVP
          below or inspect the historical captures while public companion
          hosting is verified.
        </p>
      }
      video={{
        src: pcosinaMeta.avp.src,
        poster: pcosinaMeta.avp.poster,
        width: pcosinaMeta.avp.width,
        height: pcosinaMeta.avp.height,
        label:
          'PCOSina project AVP with burned-in captions, English WebVTT track, and narration transcript',
        title: 'Watch the PCOSina AVP.',
        description:
          'A 160-second edited project film combining kitchen scenes, graphics, and historical Android screens. Narration captions and the structured transcript were reconstructed locally and checked against burned-in captions; independent listening, non-speech sound audit, and component rights clearance remain pending.',
        note: 'Retained 1080p stream from the 4K captioned master with closing credit “Developed by Quadrant”. Separate from current local browser/backend checks and Android device verification.',
        captionsSrc: pcosinaMeta.avp.vttSrc,
        captionsDefault: true,
        transcriptHref: pcosinaMeta.avp.transcriptHref,
        transcriptLabel: 'Read the narration transcript',
      }}
    />
  )
}
