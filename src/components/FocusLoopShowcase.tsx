import { focusloopMeta } from '../content/focusloop-metadata'
import { AndroidProjectShowcase } from './AndroidProjectShowcase'

/** A separate simulation, intentionally not ProjectRecording's native/live claims. */
export function FocusLoopShowcase({ active = true }: { active?: boolean }) {
  return (
    <AndroidProjectShowcase
      id="focusloop"
      name="FocusLoop"
      theme="focusloop"
      active={active}
      resetSupported={focusloopMeta.demo.resetSupported}
      eyebrow="In development · Interactive simulation"
      title="Try the intention → session → reflection flow"
      description="Create an intention, pause or extend a session, then reflect or skip. This is a separate browser simulation with sample data. No APK, account, or access to your device is needed."
      tryCardTitle="Try interactive simulation"
      tryCardSummary="Simulated workflow with sample data, not a native Android installation. Records clear on reset or reload."
      openActionLabel="Open simulation"
      tasks={[
        {
          title: 'Set an intention.',
          description: 'Choose what you want to do and a planned duration.',
        },
        {
          title: 'Try a session.',
          description: 'Pause, resume, extend or finish voluntarily.',
        },
        {
          title: 'Reflect on the outcome.',
          description:
            'Choose an outcome or skip reflection, then inspect the summary.',
        },
      ]}
      note="Separate browser simulation with sample data. Demo records clear on reset or reload. Native permissions, Room persistence and background reminders are outside this preview."
      version={`Android reference ${focusloopMeta.androidVersion} · Browser simulation`}
      embed={{
        src: focusloopMeta.demo.embedUrl,
        title: focusloopMeta.demo.embedTitle,
        height: focusloopMeta.demo.embedHeight,
      }}
      fullView={{
        href: focusloopMeta.demo.fullViewUrl,
        label: 'Try browser simulation',
      }}
      secondaryLink={{
        href: focusloopMeta.demo.overviewUrl,
        label: 'Explore the project preview',
      }}
      video={{
        title: 'See the native screens.',
        description:
          'Representative native Compose test captures with synthetic data and local synthetic narration. These independent fixture screens are not a continuous live interaction recording. Original test banners remain visible. No private usage records or behavioral-effectiveness claim.',
        label: 'FocusLoop native screen walkthrough with synthetic test data',
        src: focusloopMeta.avp.src,
        poster: focusloopMeta.avp.poster,
        width: 1280,
        height: 720,
        durationLabel: `${focusloopMeta.avp.durationSecondsRounded} seconds`,
        captionsSrc: focusloopMeta.avp.vttSrc,
        captionsDefault: true,
        transcriptHref: focusloopMeta.avp.transcriptHref,
        transcriptLabel: 'Read the verbatim transcript',
        inlineTranscriptLabel: 'Read the walkthrough summary',
        transcript: (
          <ol>
            <li>
              Home keeps sample device observations separate from intentions.
            </li>
            <li>Create an intention with a title and planned duration.</li>
            <li>
              Run one session. Pause, resume, extend or finish voluntarily.
            </li>
            <li>
              Choose an outcome or skip reflection; completion is not inferred.
            </li>
            <li>
              Inspect the session summary and separately reported outcome.
            </li>
            <li>
              See compact and expanded native test layouts, with physical fold
              checks still separate.
            </li>
          </ol>
        ),
        download: {
          href: focusloopMeta.avp.src,
          label: focusloopMeta.avp.downloadLabel,
        },
      }}
    />
  )
}
