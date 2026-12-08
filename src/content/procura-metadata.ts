import procuraShowcase from './generated/procura-showcase.json'
import { formatDisplayDate } from './display-date'

export type ProcuraShowcaseData = typeof procuraShowcase
export type ProcuraScreenshotMeta = ProcuraShowcaseData['screenshots'][number]

export function formatProcuraDisplayDate(isoDateOrTimestamp: string): string {
  return formatDisplayDate(isoDateOrTimestamp, 'Procura')
}

export function getProcuraScreenshotByRole(
  data: ProcuraShowcaseData,
  role: 'workspace' | 'mobile',
): ProcuraScreenshotMeta {
  const shot = data.screenshots.find((item) => item.role === role)
  if (!shot) {
    throw new Error(
      `Missing Procura screenshot role in generated data: ${role}`,
    )
  }
  return shot
}

export function deriveProcuraRevisions(data: ProcuraShowcaseData) {
  const baselineShort = data.revisions.packagingBaseline.slice(0, 7)

  return {
    testedRevision: `${baselineShort} (unpublished dirty working tree; publishedSourceCommitVerified: false)`,
    testedDate: data.revisions.testedDate,
    mediaRevision: `Local PG17 disposable-instance AVP (${data.revisions.mediaDate}); preserved Dec 6 captures (unknown source revision)`,
    mediaDate: data.revisions.mediaDate,
    observedDeployedRevision: data.revisions.observedDeployedRevision,
    observedDeployedAt: null,
    deploymentStatusNote: data.revisions.deploymentStatusNote,
    attributionNote: data.revisions.attributionNote,
  }
}

export function deriveProcuraMeta(data: ProcuraShowcaseData) {
  const ev = data.evidenceSummary
  const baselineShort = data.revisions.packagingBaseline.slice(0, 7)
  const workspaceScreenshot = getProcuraScreenshotByRole(data, 'workspace')
  const mobileScreenshot = getProcuraScreenshotByRole(data, 'mobile')
  const executedDateLabel = formatProcuraDisplayDate(data.revisions.testedDate)

  return {
    demoUrl: data.demoUrl,
    demo: data.demo,
    baselineShort,
    testedDate: data.revisions.testedDate,
    testedDateLabel: executedDateLabel,
    mediaDate: data.revisions.mediaDate,
    mediaDateLabel: formatProcuraDisplayDate(data.revisions.mediaDate),
    avp: {
      ...data.avp,
      durationSecondsRounded: Math.round(data.avp.durationSeconds),
    },
    workspaceScreenshot,
    mobileScreenshot,
    evidence: {
      ...ev,
      executedDateLabel,
      verificationSummary: '168 API tests and 27 live demo checks recorded',
      verificationScope: `${executedDateLabel} · Local PG16 application tests, separate Dec 5 hosted PG18 checks & 2026-12-08 local PG17 AVP`,
    },
  }
}

export const procuraMeta = deriveProcuraMeta(procuraShowcase)
