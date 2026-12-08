import barionShowcase from './generated/barion-showcase.json'
import { formatDisplayDate } from './display-date'

export type BarionShowcaseData = typeof barionShowcase
export type BarionScreenshotMeta = BarionShowcaseData['screenshots'][number]

export function formatBarionDisplayDate(isoDateOrTimestamp: string): string {
  return formatDisplayDate(isoDateOrTimestamp, 'Barion')
}

export function getBarionScreenshotByRole(
  data: BarionShowcaseData,
  role: 'home' | 'source',
): BarionScreenshotMeta {
  const shot = data.screenshots.find((item) => item.role === role)
  if (!shot) {
    throw new Error(`Missing Barion screenshot role in generated data: ${role}`)
  }
  return shot
}

export function formatBarionHistoricalCaptureClause(
  shot: BarionScreenshotMeta,
): string {
  return `captured ${formatBarionDisplayDate(shot.capturedAt)} (prior display date ${formatBarionDisplayDate(shot.priorDisplayDate)}; ${shot.sourceWorkingTree} tree on commit ${shot.sourceBaseRevision.slice(0, 7)})`
}

export function deriveBarionRevisions(data: BarionShowcaseData) {
  const testedShort = data.revisions.testedRevision.slice(0, 7)
  const mediaShort = data.revisions.mediaRevision.slice(0, 7)
  const captureShot = getBarionScreenshotByRole(data, 'home')
  const captureShort = captureShot.sourceBaseRevision.slice(0, 7)

  return {
    testedRevision: testedShort,
    testedDate: data.revisions.testedDate,
    mediaRevision: `${mediaShort} (AVP); ${captureShort} ${captureShot.sourceWorkingTree} tree (historical stills)`,
    mediaDate: data.revisions.mediaDate,
    observedDeployedRevision: data.revisions.observedDeployedRevision,
    observedDeployedAt: data.revisions.observedDeployedAt,
    deploymentStatusNote: data.revisions.deploymentStatusNote,
    attributionNote: `${data.revisions.attributionNote} Narrated AVP sequence reflects ${mediaShort} (${data.revisions.mediaDate}); retained static stills are historical local captures (${captureShot.capturedAt.slice(0, 10)}, prior display date ${captureShot.priorDisplayDate}) from a ${captureShot.sourceWorkingTree} ${captureShort} tree.`,
  }
}

export function deriveBarionMeta(data: BarionShowcaseData) {
  const ev = data.evidenceSummary
  const testedShort = data.revisions.testedRevision.slice(0, 7)
  const mediaShort = data.revisions.mediaRevision.slice(0, 7)
  const homeScreenshot = getBarionScreenshotByRole(data, 'home')
  const sourceScreenshot = getBarionScreenshotByRole(data, 'source')
  const executedDateLabel = formatBarionDisplayDate(ev.executedOn)

  return {
    demoUrl: data.demoUrl,
    repositoryUrl: data.repositoryUrl,
    resetSupported: data.resetSupported,
    resetNote: data.resetNote,
    testedShort,
    testedDate: data.revisions.testedDate,
    testedDateLabel: formatBarionDisplayDate(data.revisions.testedDate),
    mediaShort,
    mediaDate: data.revisions.mediaDate,
    mediaDateLabel: formatBarionDisplayDate(data.revisions.mediaDate),
    avp: {
      ...data.avp,
      durationSecondsRounded: Math.round(data.avp.durationSeconds),
    },
    homeScreenshot,
    sourceScreenshot,
    evidence: {
      ...ev,
      baseCommitShort: ev.baseCommit.slice(0, 7),
      executedDateLabel,
      verificationSummary: `${ev.frontendTestsPassed} frontend and ${ev.backendTestsPassed} backend tests passed`,
      verificationScope: `${executedDateLabel} · Live web deploy, ${ev.frontendSuitesPassed} frontend Jest suites & backend pytest`,
    },
  }
}

export const barionMeta = deriveBarionMeta(barionShowcase)
