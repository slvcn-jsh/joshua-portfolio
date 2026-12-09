import { freshkeepMeta } from '../content/freshkeep-metadata'
import { AndroidProjectShowcase } from './AndroidProjectShowcase'

/** The browser prototype is isolated from the portfolio and native Room storage. */
export function FreshKeepShowcase({ active = true }: { active?: boolean }) {
  return (
    <AndroidProjectShowcase
      id="freshkeep"
      name="FreshKeep"
      theme="freshkeep"
      active={active}
      resetSupported={freshkeepMeta.demo.resetSupported}
      eyebrow="In development · Android inventory"
      title="Know what you have. Use what you need."
      description="A calmer way to keep track of food, quantities, storage and recorded dates. Try a small part of FreshKeep without installing an APK."
      tryCardTitle="Explore interactive prototype"
      tryCardSummary="Browser prototype with fictional data in temporary memory only, not a native application installation."
      openActionLabel="Open prototype"
      tasks={[
        {
          title: 'Take a look around.',
          description:
            'Open Eggs to see separate batches with different dates.',
        },
        {
          title: 'Test a batch update.',
          description:
            'Add Demo eggs (6 pcs), consume 2 pcs, verify consuming 5 pcs is rejected, and search inventory.',
        },
        {
          title: 'See what changed.',
          description:
            'Check Settings -> Inventory history, then use Reset samples or Reset preview anytime.',
        },
      ]}
      note="Browser prototype with fictional data in temporary memory only. Changes clear on reset or reload. The real Android app stores inventory locally with Room."
      fullView={{
        href: freshkeepMeta.demo.fullViewUrl,
        label: 'Open preview in full view',
      }}
      version={`${freshkeepMeta.showcaseVersion} · Android ${freshkeepMeta.androidVersion} · Browser prototype`}
      embed={{
        src: freshkeepMeta.demo.embedUrl,
        title: freshkeepMeta.demo.embedTitle,
        height: freshkeepMeta.demo.embedHeight,
      }}
      video={{
        title: 'See the native screens.',
        description: `A ${freshkeepMeta.avp.durationSeconds}-second silent screen-state tour, assembled from independent native screenshots with synthetic sample data. This is not a continuous interaction recording.`,
        label: 'FreshKeep native screen-state walkthrough',
        src: freshkeepMeta.avp.src,
        poster: freshkeepMeta.avp.poster,
        durationLabel: `${freshkeepMeta.avp.durationSeconds} seconds`,
        silent: true,
        captionsSrc: freshkeepMeta.avp.vttSrc,
        captionsOptional: true,
        note: 'Silent with on-screen explanations · Optional English captions',
        transcriptHref: freshkeepMeta.avp.transcriptHref,
        transcriptLabel: 'Read the transcript',
      }}
    />
  )
}
