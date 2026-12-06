import preview from '../../public/demos/freshkeep/showcase.json'
import { AndroidProjectShowcase } from './AndroidProjectShowcase'

const base = '/demos/freshkeep'

/** The browser prototype is isolated from the portfolio and native Room storage. */
export function FreshKeepShowcase() {
  return (
    <AndroidProjectShowcase
      id="freshkeep"
      name="FreshKeep"
      theme="freshkeep"
      eyebrow="In development · Android inventory"
      title="Know what you have. Use what you need."
      description="A calmer way to keep track of food, quantities, storage and recorded dates. Try a small part of FreshKeep without installing an APK."
      tasks={[
        {
          title: 'Take a look around.',
          description:
            'Open Eggs to see separate batches with different dates.',
        },
        {
          title: 'Make it your pantry.',
          description: 'Add food, search for it and adjust a batch quantity.',
        },
        {
          title: 'See what changed.',
          description:
            'Open Settings → Inventory history. Reset whenever you like.',
        },
      ]}
      note="Browser prototype with fictional data. Changes clear on reset or reload. The real Android app stores inventory locally with Room."
      fullView={{
        href: `${base}/demo.html`,
        label: 'Open preview in full view',
      }}
      version={`${preview.showcaseVersion} · Android ${preview.android.version} / ${preview.android.sourceCommit} · Updated ${preview.updated}`}
      embed={{
        src: `${base}/demo.html`,
        title:
          'FreshKeep interactive browser prototype with temporary sample inventory',
        height: 800,
      }}
      video={{
        title: 'See the native screens.',
        description: `A ${preview.walkthrough.durationSeconds}-second silent screen-state tour, assembled from independent native screenshots with synthetic sample data. This is not a continuous interaction recording.`,
        label: 'FreshKeep native screen-state walkthrough',
        src: `${base}/media/freshkeep-walkthrough.mp4`,
        poster: `${base}/media/poster.jpg`,
        captionsSrc: `${base}/media/walkthrough.vtt`,
        note: 'Silent with on-screen explanations · Optional English captions',
        transcriptHref: `${base}/transcript.html`,
      }}
    />
  )
}
