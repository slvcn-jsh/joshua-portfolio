import { AndroidProjectShowcase } from './AndroidProjectShowcase'
import { configuredPcosinaPreview } from '../content/pcosina-preview'

const media = '/demos/pcosina/media'

export function PcosinaShowcase() {
  const preview = configuredPcosinaPreview()
  return (
    <AndroidProjectShowcase
      id="pcosina"
      name="PCOSina"
      theme="pcosina"
      eyebrow="Android · Filipino meal planning"
      title="A week of meals, shaped around you."
      description="Explore meals, pantry ingredients, and groceries with a fictional profile. The browser preview follows the Android app’s main screens and uses the same planning backend."
      tasks={[
        {
          title: 'Explore your week.',
          description:
            'Choose a day in Plan and open a meal for ingredients, instructions, and nutrition estimates.',
        },
        {
          title: 'Try your preferences.',
          description:
            'Open Settings, edit the budget or food rules, and save. Use Try planning above the app to request a new week.',
        },
        {
          title: 'Make it practical.',
          description:
            'Try a validated meal replacement, review groceries, or log today’s meals in order. Restart the preview whenever you like.',
        },
      ]}
      note="A fictional workspace, separate from regular accounts. The starting week is saved planner output. New plans and meal replacements need the connected planner. Browser reminders and support delivery are outside this preview. Wellness decision support, not diagnosis."
      version="Android reference 1.10.13 · Browser companion · AVP master supplied 6 December 2026"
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
          The interactive preview is being prepared on its own domain. Watch the
          project AVP below or explore the application captures while public
          access is connected.
        </p>
      }
      video={{
        src: `${media}/pcosina-avp.mp4`,
        poster: `${media}/poster.jpg`,
        label: 'PCOSina project AVP with original audio and burned-in captions',
        title: 'Watch the PCOSina AVP.',
        description:
          'A 2-minute-40-second project film covering the problem, Android screens, and planning approach. This edited presentation complements the interactive browser preview above.',
        note: 'Original audio and burned-in captions retained. Optimized from the 4K captioned master for browser playback.',
        transcriptHref: '/demos/pcosina/transcript.html',
        transcriptLabel: 'Read the written overview',
      }}
    />
  )
}
