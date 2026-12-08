import pcosinaShowcase from './generated/pcosina-showcase.json'
import { formatDisplayDate } from './display-date'
import { configuredPcosinaPreview } from './pcosina-preview'

export type PcosinaShowcaseData = Omit<typeof pcosinaShowcase, 'revisions'> & {
  revisions: Omit<
    typeof pcosinaShowcase.revisions,
    | 'mediaRevision'
    | 'mediaDate'
    | 'observedDeployedRevision'
    | 'observedDeployedAt'
    | 'captureRevision'
  > & {
    mediaRevision: string | null
    mediaDate: string | null
    observedDeployedRevision: string | null
    observedDeployedAt: string | null
    captureRevision: string | null
  }
}

export function formatPcosinaDisplayDate(isoDateOrTimestamp: string): string {
  return formatDisplayDate(isoDateOrTimestamp, 'PCOSina')
}

export function derivePcosinaRevisions(
  data: PcosinaShowcaseData,
  configuredPreview: ReturnType<
    typeof configuredPcosinaPreview
  > = configuredPcosinaPreview(),
) {
  const baselineShort = data.revisions.testedRevision.slice(0, 7)
  const configuredOrigin = configuredPreview
    ? new URL(configuredPreview.fullView).origin
    : null

  return {
    testedRevision: `${baselineShort} (${data.workingTree} local snapshot)`,
    testedDate: data.revisions.testedDate,
    mediaRevision:
      data.revisions.mediaRevision ??
      'Historical 4K master derivative (source revision unknown)',
    mediaDate: data.revisions.mediaDate,
    observedDeployedRevision: data.revisions.observedDeployedRevision,
    observedDeployedAt: data.revisions.observedDeployedAt,
    deploymentStatusNote: configuredOrigin
      ? `Independent browser companion origin is configured (${configuredOrigin}); hosted live planning and swaps remain unverified.`
      : 'Independent browser companion origin is unset in this local portfolio build (PCOSINA_PREVIEW_URL not configured); hosted live planning and swaps remain unverified.',
    attributionNote: `Public repository links point to baseline commit ${baselineShort} (uncommitted/unpublished producer snapshot is hashed in the verification receipt). Historical AVP media and 784×1745 captures have unknown original source revisions.`,
  }
}

export function derivePcosinaMeta(data: PcosinaShowcaseData) {
  const ev = data.evidenceSummary
  const baselineShort = data.publicBaselineRevision.slice(0, 7)
  const executedDateLabel = formatPcosinaDisplayDate(ev.executedOn)
  const mediaDateLabel = data.avp.preparedOn
    ? formatPcosinaDisplayDate(data.avp.preparedOn)
    : 'Date unavailable'

  return {
    sourcePublic: data.sourcePublic,
    repositoryUrl: data.repositoryUrl,
    baselineShort,
    workingTree: data.workingTree,
    revisions: data.revisions,
    demo: data.demo,
    avp: {
      ...data.avp,
      durationSecondsRounded: Math.round(data.avp.durationSeconds),
      mediaDateLabel,
    },
    screenshots: data.screenshots,
    ownership: {
      ...data.ownership,
      authorsList: data.ownership.researchAuthors.join(', '),
    },
    evidence: {
      ...ev,
      executedDateLabel,
      verificationSummary: `${ev.webTestsPassed} web and ${ev.backendTestsPassed} backend tests passed`,
      verificationScope: `${executedDateLabel} · Local companion and planner checks on modified ${baselineShort} snapshot (hosted live planning unverified)`,
    },
  }
}

export const pcosinaMeta = derivePcosinaMeta(
  pcosinaShowcase as PcosinaShowcaseData,
)
