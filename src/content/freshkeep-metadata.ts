import freshkeepShowcase from './generated/freshkeep-showcase.json'
import { formatDisplayDate } from './display-date'

export type FreshKeepShowcaseData = Omit<
  typeof freshkeepShowcase,
  'revisions'
> & {
  revisions: Omit<
    typeof freshkeepShowcase.revisions,
    'testedRevision' | 'observedDeployedRevision' | 'observedDeployedAt'
  > & {
    testedRevision: string | null
    observedDeployedRevision: string | null
    observedDeployedAt: string | null
  }
}

export type FreshKeepScreenshotMeta =
  FreshKeepShowcaseData['screenshots'][number]

export function formatFreshKeepDisplayDate(isoDateOrTimestamp: string): string {
  return formatDisplayDate(isoDateOrTimestamp, 'FreshKeep')
}

export function getFreshKeepScreenshotByRole(
  data: FreshKeepShowcaseData,
  role: 'inventory' | 'batches',
): FreshKeepScreenshotMeta {
  const shot = data.screenshots.find((item) => item.role === role)
  if (!shot) {
    throw new Error(
      `Missing FreshKeep screenshot role in generated data: ${role}`,
    )
  }
  return shot
}

export function deriveFreshKeepRevisions(data: FreshKeepShowcaseData) {
  const testedShort = data.revisions.testedRevision
    ? data.revisions.testedRevision.slice(0, 7)
    : null
  const mediaShort = data.revisions.mediaRevision.slice(0, 7)

  return {
    testedRevision: testedShort,
    testedDate: data.revisions.testedDate,
    mediaRevision: `${data.preview.showcaseVersion} (${mediaShort})`,
    mediaDate: data.revisions.mediaDate,
    observedDeployedRevision: data.revisions.observedDeployedRevision,
    observedDeployedAt: data.revisions.observedDeployedAt,
    deploymentStatusNote: data.revisions.deploymentStatusNote,
    attributionNote: `${data.revisions.attributionNote} Browser prototype runs in temporary browser memory with fictional samples; Room and DataStore run natively on Android.`,
  }
}

export function deriveFreshKeepMeta(data: FreshKeepShowcaseData) {
  const ev = data.evidenceSummary
  const baselineShort = data.android.sourceCommit.slice(0, 7)
  const mediaShort = data.revisions.mediaRevision.slice(0, 7)
  const inventoryScreenshot = getFreshKeepScreenshotByRole(data, 'inventory')
  const batchesScreenshot = getFreshKeepScreenshotByRole(data, 'batches')
  const executedDateLabel = formatFreshKeepDisplayDate(ev.executedOn)

  return {
    sourcePublic: data.sourcePublic,
    androidVersion: data.android.version,
    baselineShort,
    showcaseVersion: data.preview.showcaseVersion,
    previewUpdated: data.preview.updated,
    previewUpdatedLabel: formatFreshKeepDisplayDate(data.preview.updated),
    testedDate: data.revisions.testedDate,
    testedDateLabel: formatFreshKeepDisplayDate(data.revisions.testedDate),
    mediaShort,
    mediaDate: data.revisions.mediaDate,
    mediaDateLabel: formatFreshKeepDisplayDate(data.revisions.mediaDate),
    demo: data.demo,
    avp: {
      ...data.avp,
      durationSecondsRounded: Math.round(data.avp.durationSeconds),
    },
    inventoryScreenshot,
    batchesScreenshot,
    evidence: {
      ...ev,
      executedDateLabel,
      verificationSummary: `${ev.jvmTestsPassed} JVM unit tests and ${ev.deviceTestsPassed} instrumentation tests passed`,
      verificationScope: `${executedDateLabel} · Sanitized repository report (baseline ${baselineShort})`,
    },
  }
}

export const freshkeepMeta = deriveFreshKeepMeta(freshkeepShowcase)
