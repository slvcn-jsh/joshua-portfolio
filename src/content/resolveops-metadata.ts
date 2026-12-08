import resolveopsShowcase from './generated/resolveops-showcase.json'
import { formatDisplayDate } from './display-date'

export type ResolveOpsShowcaseData = typeof resolveopsShowcase
export type ResolveOpsScreenshotMeta =
  ResolveOpsShowcaseData['screenshots'][number]

export function formatResolveOpsDisplayDate(
  isoDateOrTimestamp: string,
): string {
  return formatDisplayDate(isoDateOrTimestamp, 'ResolveOps')
}

export function getResolveOpsScreenshotByRole(
  data: ResolveOpsShowcaseData,
  role: 'workspace' | 'mobile',
): ResolveOpsScreenshotMeta {
  const shot = data.screenshots.find((item) => item.role === role)
  if (!shot) {
    throw new Error(
      `Missing ResolveOps screenshot role in generated data: ${role}`,
    )
  }
  return shot
}

export function deriveResolveOpsRevisions(data: ResolveOpsShowcaseData) {
  const testedShort = data.revisions.testedRevision.slice(0, 7)
  const mediaShort = data.revisions.mediaRevision.slice(0, 7)
  const baselineShort = data.packageSource.baselineRevision.slice(0, 7)

  return {
    testedRevision: `${testedShort} (sanitized CI & hosted acceptance)`,
    testedDate: data.revisions.testedDate,
    mediaRevision: `${mediaShort} (local disposable instance AVP & stills; packaging baseline ${baselineShort})`,
    mediaDate: data.revisions.mediaDate,
    observedDeployedRevision: data.revisions.observedDeployedRevision
      ? `${data.revisions.observedDeployedRevision.slice(0, 7)} (dated hosted acceptance; not re-probed)`
      : null,
    observedDeployedAt: data.revisions.observedDeployedAt,
    deploymentStatusNote: `${data.revisions.deploymentStatusNote} Packaging baseline ${baselineShort} adds documentation only.`,
    attributionNote: `${data.revisions.attributionNote} Packaging baseline ${baselineShort} differs from tested ${testedShort} by documentation-only updates; local 2026-12-08 media matches ${mediaShort}.`,
  }
}

export function deriveResolveOpsMeta(data: ResolveOpsShowcaseData) {
  const ev = data.evidenceSummary
  const testedShort = data.revisions.testedRevision.slice(0, 7)
  const mediaShort = data.revisions.mediaRevision.slice(0, 7)
  const baselineShort = data.packageSource.baselineRevision.slice(0, 7)
  const workspaceScreenshot = getResolveOpsScreenshotByRole(data, 'workspace')
  const mobileScreenshot = getResolveOpsScreenshotByRole(data, 'mobile')
  const executedDateLabel = formatResolveOpsDisplayDate(ev.testedDate)

  return {
    demoUrl: data.demoUrl,
    demo: data.demo,
    testedShort,
    testedDate: data.revisions.testedDate,
    testedDateLabel: formatResolveOpsDisplayDate(data.revisions.testedDate),
    mediaShort,
    mediaDate: data.revisions.mediaDate,
    mediaDateLabel: formatResolveOpsDisplayDate(data.revisions.mediaDate),
    baselineShort,
    avp: {
      ...data.avp,
      durationSecondsRounded: Math.round(data.avp.durationSeconds),
    },
    workspaceScreenshot,
    mobileScreenshot,
    evidence: {
      ...ev,
      executedDateLabel,
      verificationSummary:
        'Hosted entry, isolation, sleep recovery and trusted ingress verified',
      verificationScope: `Application evidence reviewed ${executedDateLabel} · Tested revision ${testedShort}; packaging baseline ${baselineShort}`,
    },
  }
}

export const resolveopsMeta = deriveResolveOpsMeta(resolveopsShowcase)
