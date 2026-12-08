import focusloopShowcase from './generated/focusloop-showcase.json'
import { formatDisplayDate } from './display-date'

export type FocusLoopShowcaseData = Omit<
  typeof focusloopShowcase,
  'revisions'
> & {
  revisions: Omit<
    typeof focusloopShowcase.revisions,
    'observedDeployedRevision' | 'observedDeployedAt'
  > & {
    observedDeployedRevision: string | null
    observedDeployedAt: string | null
  }
}

export type FocusLoopScreenshotMeta =
  FocusLoopShowcaseData['screenshots'][number]

export function formatFocusLoopDisplayDate(isoDateOrTimestamp: string): string {
  return formatDisplayDate(isoDateOrTimestamp, 'FocusLoop')
}

export function getFocusLoopScreenshotByRole(
  data: FocusLoopShowcaseData,
  role: 'home' | 'session',
): FocusLoopScreenshotMeta {
  const shot = data.screenshots.find((item) => item.role === role)
  if (!shot) {
    throw new Error(
      `Missing FocusLoop screenshot role in generated data: ${role}`,
    )
  }
  return shot
}

export function deriveFocusLoopRevisions(data: FocusLoopShowcaseData) {
  const testedShort = data.revisions.testedRevision.slice(0, 7)
  const mediaShort = data.revisions.mediaRevision.slice(0, 7)

  return {
    testedRevision: testedShort,
    testedDate: data.revisions.testedDate,
    mediaRevision: `Showcase ${data.preview.showcaseVersion} (${mediaShort})`,
    mediaDate: data.revisions.mediaDate,
    observedDeployedRevision: data.revisions.observedDeployedRevision,
    observedDeployedAt: data.revisions.observedDeployedAt,
    deploymentStatusNote:
      'Browser simulation is bundled with this portfolio under /demos/focusloop/ (not a separately deployed remote service); native Android build is unpublished.',
    attributionNote: `${data.revisions.attributionNote} Android Room DB, UsageStats permission handling, and notification reminders remain native-only outside the browser simulation.`,
  }
}

export function deriveFocusLoopMeta(data: FocusLoopShowcaseData) {
  const ev = data.evidenceSummary
  const testedShort = data.revisions.testedRevision.slice(0, 7)
  const mediaShort = data.revisions.mediaRevision.slice(0, 7)
  const homeScreenshot = getFocusLoopScreenshotByRole(data, 'home')
  const sessionScreenshot = getFocusLoopScreenshotByRole(data, 'session')
  const executedDateLabel = formatFocusLoopDisplayDate(ev.executedOn)

  return {
    sourcePublic: data.sourcePublic,
    repositoryUrl: data.repositoryUrl,
    androidVersion: data.android.version,
    mediaShort,
    testedShort,
    showcaseVersion: data.preview.showcaseVersion,
    previewUpdated: data.preview.updated,
    previewUpdatedLabel: formatFocusLoopDisplayDate(data.preview.updated),
    testedDate: data.revisions.testedDate,
    testedDateLabel: formatFocusLoopDisplayDate(data.revisions.testedDate),
    mediaDate: data.revisions.mediaDate,
    mediaDateLabel: formatFocusLoopDisplayDate(data.revisions.mediaDate),
    demo: data.demo,
    avp: {
      ...data.avp,
      durationSecondsRounded: Math.round(data.avp.durationSeconds),
    },
    homeScreenshot,
    sessionScreenshot,
    evidence: {
      ...ev,
      executedDateLabel,
      verificationSummary: `${ev.jvmTestsPassed} JVM and ${ev.deviceTestsPassed} instrumentation tests passed`,
      verificationScope: `Historical native report · ${executedDateLabel} (tested commit ${testedShort}; docs snapshot ${mediaShort})`,
    },
  }
}

export const focusloopMeta = deriveFocusLoopMeta(focusloopShowcase)
