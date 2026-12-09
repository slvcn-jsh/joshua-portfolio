import barionShowcase from './generated/barion-showcase.json'
import { barionMeta, deriveBarionRevisions } from './barion-metadata'
import focusloopShowcase from './generated/focusloop-showcase.json'
import { deriveFocusLoopRevisions, focusloopMeta } from './focusloop-metadata'
import freshkeepShowcase from './generated/freshkeep-showcase.json'
import { deriveFreshKeepRevisions, freshkeepMeta } from './freshkeep-metadata'
import pcosinaShowcase from './generated/pcosina-showcase.json'
import {
  derivePcosinaRevisions,
  pcosinaMeta,
  type PcosinaShowcaseData,
} from './pcosina-metadata'
import procuraShowcase from './generated/procura-showcase.json'
import { deriveProcuraRevisions, procuraMeta } from './procura-metadata'
import resolveopsShowcase from './generated/resolveops-showcase.json'
import {
  deriveResolveOpsRevisions,
  resolveopsMeta,
} from './resolveops-metadata'
import { catalogProjectMeta } from './catalog-meta'
import { configuredPcosinaPreview } from './pcosina-preview'
import { projectIndex, type ProjectSummary } from './project-index'
import { resolveopsDemoUrl } from './resolveops-demo'

export type ProjectSlug =
  'pcosina' | 'barion' | 'procura' | 'resolveops' | 'focusloop' | 'freshkeep'

export type AvpContract =
  | {
      status: 'approved'
      src: string
      poster: string
      durationLabel: string
      resolution: string
      fileSizeLabel: string
      provenanceKind:
        | 'live-web-recording'
        | 'live-browser-capture-sequence'
        | 'edited-native-and-narrative'
        | 'native-screen-state-sequence'
        | 'synthetic-native-captures'
      provenanceLabel: string
      narrationKind: 'human-audio' | 'synthetic-speech' | 'silent-onscreen-text'
      captions: {
        mode: 'webvtt' | 'burned-in' | 'none'
        vttSrc?: string
        transcriptHref?: string
        transcriptLabel?: string
        transcriptItems?: readonly string[]
        isVerbatimTranscript: boolean
      }
      chapters: readonly string[]
      caveat: string
      downloadHref?: string
      downloadLabel?: string
    }
  | {
      status: 'pending' | 'unavailable'
      poster: string
      reason: string
      fallbackLabel: string
      fallbackTab: 'overview' | 'try'
      fallbackHref: string
    }

export type TryExperienceMode =
  | {
      kind: 'external-launch'
      url: string | null
      ctaLabel: string
      experienceTypeLabel: 'Live web application' | 'Live web demonstration'
      isolationSummary: string
      coldWakeSeconds?: number
      resetSupported: boolean
      resetNote: string
      sharedDataWarning?: string
      unavailableMessage?: string
    }
  | {
      kind: 'embedded-preview'
      embedUrl: string | null
      fullViewUrl: string | null
      secondaryUrl?: string
      secondaryLabel?: string
      embedTitle: string
      experienceTypeLabel:
        'Browser companion' | 'Browser prototype' | 'Browser simulation'
      persistenceLabel: string
      unavailableMessage: string
      resetSupported: boolean
      resetNote: string
    }

export type RevisionAttribution = {
  testedRevision: string | null
  testedDate: string | null
  mediaRevision: string | null
  mediaDate: string | null
  observedDeployedRevision: string | null
  observedDeployedAt: string | null
  deploymentStatusNote: string
  attributionNote: string
}

export type ShowcaseContract = {
  slug: ProjectSlug
  sourcePublic: boolean
  repositoryUrl?: string
  signatureCapability: string
  engineeringHighlight: string
  experienceTypeLabel: string
  experienceBadges: readonly string[]
  signatureJourneyTitle: string
  guidedSteps: readonly { title: string; instruction: string }[]
  avp: AvpContract
  tryExperience: TryExperienceMode
  revisions: RevisionAttribution
  evidenceRecordUrl?: string
  limitations: string
}

const pcosinaConfigured = configuredPcosinaPreview()

export const showcaseContracts: Record<ProjectSlug, ShowcaseContract> = {
  pcosina: {
    ...catalogProjectMeta.pcosina,
    sourcePublic: pcosinaMeta.sourcePublic,
    repositoryUrl: pcosinaMeta.repositoryUrl,
    engineeringHighlight:
      'Hard-rule ingredient filtering, optional LightGBM ranking, and Google OR-Tools CP-SAT weekly plan optimization across FastAPI and Kotlin Compose.',
    signatureJourneyTitle: 'Explore a constrained weekly meal plan',
    guidedSteps: [
      {
        title: 'Explore the saved weekly plan',
        instruction:
          'Choose a day in Plan and inspect ingredients, preparation instructions, and nutritional estimates.',
      },
      {
        title: 'Inspect preferences & pantry boundaries',
        instruction:
          'Open Settings and Pantry to check budget rules and ingredients; live regeneration requires the authenticated hosted FastAPI planner.',
      },
      {
        title: 'Review grocery & demo limits',
        instruction:
          'Review remaining pantry-aware grocery quantities and remember reset clears local browser demo state only.',
      },
    ],
    avp: {
      status: 'approved',
      src: pcosinaMeta.avp.src,
      poster: pcosinaMeta.avp.poster,
      durationLabel: pcosinaMeta.avp.durationLabel,
      resolution: pcosinaMeta.avp.resolution,
      fileSizeLabel: pcosinaMeta.avp.fileSizeLabel,
      provenanceKind: 'edited-native-and-narrative',
      provenanceLabel:
        'Edited project film combining kitchen scenes, graphics, and historical Android screens (retained 1080p derivative from 4K master; “Developed by Quadrant”)',
      narrationKind: 'human-audio',
      captions: {
        mode: 'webvtt',
        vttSrc: pcosinaMeta.avp.vttSrc,
        transcriptHref: pcosinaMeta.avp.transcriptHref,
        transcriptLabel: 'Read narration transcript',
        isVerbatimTranscript: pcosinaMeta.avp.isVerbatimTranscript,
      },
      chapters: [
        'Product problem and meal-planning context',
        'Historical Android profile, weekly plan, and grocery screens',
        'Hard-rule filtering, optional ML ranking, and CP-SAT optimization',
      ],
      caveat:
        'Includes burned-in captions, local English WebVTT cues, and a 41-utterance narration transcript. Independent human listening, non-speech sound audit, and component-level redistribution rights clearance remain pending. Wellness decision support only, not medical or clinical validation.',
    },
    tryExperience: {
      kind: 'embedded-preview',
      embedUrl: pcosinaConfigured?.embed ?? null,
      fullViewUrl: pcosinaConfigured?.fullView ?? null,
      embedTitle:
        'PCOSina interactive browser companion with fictional meal-planning workspace',
      experienceTypeLabel: 'Browser companion',
      persistenceLabel: pcosinaMeta.demo.acceptanceScope,
      unavailableMessage:
        'Interactive browser companion origin is not configured in this build (`PCOSINA_PREVIEW_URL` unset) and hosted authenticated planning remains unverified. Watch the project film or open the full case study for saved captures and local test evidence.',
      resetSupported: false,
      resetNote:
        'Companion reset is managed inside the cross-origin workspace and clears demo browser state only (not Firebase anonymous accounts or backend request/job records).',
    },
    revisions: derivePcosinaRevisions(
      pcosinaShowcase as PcosinaShowcaseData,
      pcosinaConfigured,
    ),
    evidenceRecordUrl: pcosinaMeta.evidence.url,
    limitations:
      'Sole software developer for the PCOSina system; collaborative thesis research with Team Quadrant. Hosted authenticated generation/swaps, independent listening/sound audit, component rights clearance, and current Android parity remain unverified.',
  },
  barion: {
    ...catalogProjectMeta.barion,
    sourcePublic: true,
    repositoryUrl: barionMeta.repositoryUrl,
    engineeringHighlight:
      'Cross-origin-isolated OPFS SQLite storage in the browser paired with TS-FSRS memory scheduling, extractive local import, and an optional Python AI gateway.',
    signatureJourneyTitle: 'Review a source-linked flashcard',
    guidedSteps: [
      {
        title: 'Open Study now on the sample deck',
        instruction:
          'Attempt active recall on the built-in curated deck, then reveal the card and expand Source to inspect linked text.',
      },
      {
        title: 'Test TS-FSRS scheduling & undo',
        instruction:
          'Rate recall with Again, Hard, Good, or Easy, then try Undo last rating or switch Study Modes.',
      },
      {
        title: 'Try offline extractive source import',
        instruction:
          'Paste notes or load a selectable-text PDF in Sources to generate held drafts locally inside your browser storage.',
      },
    ],
    avp: {
      status: 'approved',
      src: barionMeta.avp.src,
      poster: barionMeta.avp.poster,
      durationLabel: barionMeta.avp.durationLabel,
      resolution: barionMeta.avp.resolution,
      fileSizeLabel: barionMeta.avp.fileSizeLabel,
      provenanceKind:
        barionMeta.avp.captureMethod ===
        'narrated-live-browser-capture-sequence'
          ? 'live-browser-capture-sequence'
          : 'live-web-recording',
      provenanceLabel:
        'Narrated live browser capture sequence of barion-lemon.vercel.app (eight captured screens with local synthetic speech, built-in curated sample deck)',
      narrationKind:
        barionMeta.avp.narrationKind === 'synthetic-speech'
          ? 'synthetic-speech'
          : 'silent-onscreen-text',
      captions: {
        mode: barionMeta.avp.captionsMode === 'webvtt' ? 'webvtt' : 'none',
        vttSrc: barionMeta.avp.vttSrc,
        transcriptHref: barionMeta.avp.transcriptHref,
        transcriptLabel: 'Read full transcript',
        isVerbatimTranscript: barionMeta.avp.isVerbatimTranscript,
      },
      chapters: [
        'Open the live dashboard and start active recall on the built-in curated sample deck.',
        'Reveal the answer, inspect linked source provenance, and rate with TS-FSRS or instant undo.',
        'Switch between long-term FSRS, cramming, sources, and held-draft review gates.',
        'Inspect Bari Tutor mode boundaries and local SQLite backup and privacy controls.',
      ],
      caveat:
        'Local synthetic voice narration with English WebVTT captions and verbatim HTML transcript. Built-in sample deck is a study aid only, not medical advice.',
      downloadHref: barionMeta.avp.src,
      downloadLabel: barionMeta.avp.downloadLabel,
    },
    tryExperience: {
      kind: 'external-launch',
      url: barionMeta.demoUrl,
      ctaLabel: 'Open live Barion app',
      experienceTypeLabel: 'Live web application',
      isolationSummary:
        'Launches in a new tab because Barion enforces X-Frame-Options: DENY with COOP/COEP headers for private visitor browser OPFS SQLite storage.',
      resetSupported: barionMeta.resetSupported,
      resetNote: barionMeta.resetNote,
    },
    revisions: deriveBarionRevisions(barionShowcase),
    evidenceRecordUrl: barionMeta.evidence.url,
    limitations:
      'Live web demo validates browser/OPFS flows, not native Android APK distribution or clinical accuracy.',
  },
  procura: {
    ...catalogProjectMeta.procura,
    sourcePublic: false,
    engineeringHighlight:
      'Express policy enforcement, Zod validation, and PostgreSQL/Prisma ACID transactions connecting requests, approvals, receiving, inventory movements, and audit logs.',
    signatureJourneyTitle: 'Request -> approval -> receiving',
    guidedSteps: [
      {
        title: 'Choose Start guided demo or Explore read-only',
        instruction:
          'Enter via server-authenticated demo roles without registration or manual passwords.',
      },
      {
        title: 'Submit & approve a purchase request',
        instruction:
          'Follow an order from requester draft through manager approval and PO creation.',
      },
      {
        title: 'Receive stock & inspect the audit trail',
        instruction:
          'Record partial or full receipt and verify ledger reconciliation and scoped audit entries.',
      },
    ],
    avp: {
      status: 'approved',
      src: procuraMeta.avp.src,
      poster: procuraMeta.avp.poster,
      durationLabel: procuraMeta.avp.durationLabel,
      resolution: procuraMeta.avp.resolution,
      fileSizeLabel: procuraMeta.avp.fileSizeLabel,
      provenanceKind: 'live-browser-capture-sequence',
      provenanceLabel:
        'Narrated local disposable-instance capture sequence (temporary PostgreSQL 17 cluster, DEMO_MODE=1; not a recording of the hosted Neon/Vercel demo)',
      narrationKind: 'synthetic-speech',
      captions: {
        mode: 'webvtt',
        vttSrc: procuraMeta.avp.vttSrc,
        transcriptHref: procuraMeta.avp.transcriptHref,
        transcriptLabel: 'Read full transcript',
        isVerbatimTranscript: procuraMeta.avp.isVerbatimTranscript,
      },
      chapters: procuraMeta.avp.chapters.map((ch) => ch.title),
      caveat:
        'Captured locally on a temporary PostgreSQL 17 cluster (2026-12-08) with synthetic speech narration (Microsoft Zira Desktop), 16 English WebVTT cues, and verbatim HTML transcript; project tests target PostgreSQL 16 and the hosted demo reports PostgreSQL 18. Shared fictional database with no reset button and read-only admin.',
      downloadHref: procuraMeta.avp.src,
      downloadLabel: procuraMeta.avp.downloadLabel,
    },
    tryExperience: {
      kind: 'external-launch',
      url: projectIndex.procura.demoUrl ?? procuraMeta.demoUrl,
      ctaLabel: 'Open live Procura demo',
      experienceTypeLabel: 'Live web demonstration',
      isolationSummary:
        'Opens in a new tab with no signup required (embedding blocked by X-Frame-Options: DENY and CSP frame-ancestors).',
      resetSupported: procuraMeta.demo.resetSupported,
      resetNote: procuraMeta.demo.resetNote,
      sharedDataWarning: procuraMeta.demo.visitorIsolation,
    },
    revisions: deriveProcuraRevisions(procuraShowcase),
    evidenceRecordUrl: procuraMeta.evidence.url,
    limitations:
      'Private source repository (publishedSourceCommitVerified: false); public demo shares fictional records between concurrent visitors with no reset button and read-only administration.',
  },
  resolveops: {
    ...catalogProjectMeta.resolveops,
    sourcePublic: false,
    engineeringHighlight:
      'NestJS service desk enforcing requester/agent/admin authorization boundaries, optimistic ticket versioning, recoverable notifications, and SLA tracking over PostgreSQL.',
    signatureJourneyTitle: 'Create -> resolve -> close ticket',
    guidedSteps: [
      {
        title: 'Create a temporary fictional workspace',
        instruction:
          'Allow ~40–60 seconds if the Render free-tier service is waking from idle sleep.',
      },
      {
        title: 'Submit a ticket & switch to agent view',
        instruction:
          'File a request as requester, then handle triage and resolution under agent scope.',
      },
      {
        title: 'Confirm closure & SLA history',
        instruction:
          'Return to the requester role to confirm resolution and review scoped audit events.',
      },
    ],
    avp: {
      status: 'approved',
      src: resolveopsMeta.avp.src,
      poster: resolveopsMeta.avp.poster,
      durationLabel: resolveopsMeta.avp.durationLabel,
      resolution: resolveopsMeta.avp.resolution,
      fileSizeLabel: resolveopsMeta.avp.fileSizeLabel,
      provenanceKind: 'live-browser-capture-sequence',
      provenanceLabel:
        'Narrated local disposable-instance capture sequence matching tested revision a52efee (not a recording of the public deployment)',
      narrationKind: 'synthetic-speech',
      captions: {
        mode: 'webvtt',
        vttSrc: resolveopsMeta.avp.vttSrc,
        transcriptHref: resolveopsMeta.avp.transcriptHref,
        transcriptLabel: 'Read full transcript',
        isVerbatimTranscript: resolveopsMeta.avp.isVerbatimTranscript,
      },
      chapters: resolveopsMeta.avp.chapters.map((ch) => ch.title),
      caveat:
        'Captured locally against a temporary PostgreSQL instance (2026-12-08) with synthetic speech narration (Microsoft Zira Desktop), 17 English WebVTT cues, and verbatim HTML transcript; not hosted-behavior evidence.',
      downloadHref: resolveopsMeta.avp.src,
      downloadLabel: resolveopsMeta.avp.downloadLabel,
    },
    tryExperience: {
      kind: 'external-launch',
      url: resolveopsDemoUrl ?? resolveopsMeta.demoUrl,
      ctaLabel: 'Try ResolveOps live',
      experienceTypeLabel: 'Live web demonstration',
      isolationSummary: resolveopsMeta.demo.visitorIsolation,
      coldWakeSeconds: 50,
      resetSupported: resolveopsMeta.demo.resetSupported,
      resetNote: resolveopsMeta.demo.resetNote,
      unavailableMessage:
        'Public live ResolveOps URL is not configured in this build; inspect the engineering overview and verification record instead.',
    },
    revisions: deriveResolveOpsRevisions(resolveopsShowcase),
    evidenceRecordUrl: resolveopsMeta.evidence.url,
    limitations:
      'Private source repository; Render free tier sleeps between visits (40–60 s wake) and enforces 120 req/min rate limits; local captures illustrate tested behavior rather than live hosted behavior; optional benign requester 403 cleanup remains deferred.',
  },
  focusloop: {
    ...catalogProjectMeta.focusloop,
    sourcePublic: focusloopShowcase.sourcePublic,
    repositoryUrl: focusloopMeta.repositoryUrl,
    evidenceRecordUrl: focusloopMeta.evidence.url,
    engineeringHighlight:
      'Native Kotlin and Compose focus timer separating unverified system usage estimates from explicit user-recorded outcomes in Room.',
    signatureJourneyTitle: 'Start and complete a focus session',
    guidedSteps: [
      {
        title: 'Create an intention',
        instruction:
          'Select "Create an intention", describe your task, and pick a planned session length.',
      },
      {
        title: 'Control the active timer',
        instruction:
          'Test Pause, Resume, +5 minutes, or Skip ahead to checkpoint inside the browser simulation.',
      },
      {
        title: 'Log or skip reflection',
        instruction:
          'Complete or skip reflection without inferred productivity claims, or reset sample state anytime.',
      },
    ],
    avp: {
      status: 'approved',
      src: focusloopMeta.avp.src,
      poster: focusloopMeta.avp.poster,
      durationLabel: focusloopMeta.avp.durationLabel,
      resolution: focusloopMeta.avp.resolution,
      fileSizeLabel: focusloopMeta.avp.fileSizeLabel,
      provenanceKind: 'native-screen-state-sequence',
      provenanceLabel:
        'Representative native Compose fixture captures with synthetic data and local synthetic speech (not continuous live recording)',
      narrationKind: 'synthetic-speech',
      captions: {
        mode: 'webvtt',
        vttSrc: focusloopMeta.avp.vttSrc,
        transcriptHref: focusloopMeta.avp.transcriptHref,
        transcriptLabel: 'Read verbatim transcript',
        transcriptItems: [
          'Home keeps sample device observations separate from intentions.',
          'Create an intention with a title and planned duration.',
          'Run one session: pause, resume, extend, or finish voluntarily.',
          'Choose an outcome or skip reflection; completion is never inferred.',
          'Inspect the session summary and separately reported outcome.',
          'See compact and expanded native test layouts with physical checks tracked separately.',
        ],
        isVerbatimTranscript: focusloopMeta.avp.isVerbatimTranscript,
      },
      chapters: [
        'Usage estimates separated from intentions',
        'Intention creation and session controls',
        'Voluntary checkpoint & un-inferred reflection',
        'Compact vs expanded Compose test captures',
      ],
      caveat: focusloopMeta.avp.caveat,
      downloadHref: focusloopMeta.avp.src,
      downloadLabel: focusloopMeta.avp.downloadLabel,
    },
    tryExperience: {
      kind: 'embedded-preview',
      embedUrl: focusloopMeta.demo.embedUrl,
      fullViewUrl: focusloopMeta.demo.fullViewUrl,
      secondaryUrl: focusloopMeta.demo.overviewUrl,
      secondaryLabel: 'Full preview microsite',
      embedTitle: focusloopMeta.demo.embedTitle,
      experienceTypeLabel: 'Browser simulation',
      persistenceLabel: focusloopMeta.demo.persistenceLabel,
      unavailableMessage: 'Same-origin FocusLoop simulation asset unavailable.',
      resetSupported: focusloopMeta.demo.resetSupported,
      resetNote: focusloopMeta.demo.resetNote,
    },
    revisions: deriveFocusLoopRevisions(focusloopShowcase),
    limitations:
      'Public source repository; browser preview simulates the UI state machine while native Android persistence and system permissions run only in Android builds.',
  },
  freshkeep: {
    ...catalogProjectMeta.freshkeep,
    sourcePublic: freshkeepShowcase.sourcePublic,
    evidenceRecordUrl: freshkeepMeta.evidence.url,
    engineeringHighlight:
      'Offline-first Android Room schema preventing unit collisions by tracking quantities, storage locations, and user-entered dates per batch transactionally.',
    signatureJourneyTitle: 'Add -> consume -> review inventory',
    guidedSteps: [
      {
        title: 'Add and inspect a batch',
        instruction:
          'Add Demo eggs (6 pcs, Fridge, unknown date) or open Eggs to compare separate batches without mixing units.',
      },
      {
        title: 'Consume safely & test validation',
        instruction:
          'Consume 2 pcs to reach 4 pcs remaining, then verify entering 5 pcs is rejected without mutating stock.',
      },
      {
        title: 'Audit inventory history & reset',
        instruction:
          'Verify Settings -> Inventory history agrees, and use Cancel vs Reset samples or Reset preview anytime.',
      },
    ],
    avp: {
      status: 'approved',
      src: freshkeepMeta.avp.src,
      poster: freshkeepMeta.avp.poster,
      durationLabel: freshkeepMeta.avp.durationLabel,
      resolution: freshkeepMeta.avp.resolution,
      fileSizeLabel: freshkeepMeta.avp.fileSizeLabel,
      provenanceKind: 'native-screen-state-sequence',
      provenanceLabel:
        'Silent screen-state walkthrough built from independent native screenshots with synthetic inventory',
      narrationKind: 'silent-onscreen-text',
      captions: {
        mode: 'webvtt',
        vttSrc: freshkeepMeta.avp.vttSrc,
        transcriptHref: freshkeepMeta.avp.transcriptHref,
        transcriptLabel: 'Read walkthrough transcript',
        isVerbatimTranscript: freshkeepMeta.avp.isVerbatimTranscript,
      },
      chapters: [
        'Household overview & storage filters',
        'Batch separation without unit mixing',
        'Transactional consumption validation',
        'Offline Room history & explicit non-safety date labels',
      ],
      caveat: freshkeepMeta.avp.caveat,
    },
    tryExperience: {
      kind: 'embedded-preview',
      embedUrl: freshkeepMeta.demo.embedUrl,
      fullViewUrl: freshkeepMeta.demo.fullViewUrl,
      embedTitle: freshkeepMeta.demo.embedTitle,
      experienceTypeLabel: 'Browser prototype',
      persistenceLabel: freshkeepMeta.demo.persistenceLabel,
      unavailableMessage: 'Same-origin FreshKeep prototype asset unavailable.',
      resetSupported: freshkeepMeta.demo.resetSupported,
      resetNote: freshkeepMeta.demo.resetNote,
    },
    revisions: deriveFreshKeepRevisions(freshkeepShowcase),
    limitations:
      'Private source repository; browser prototype uses memory-only sample state and recorded dates do not constitute food-safety guidance.',
  },
}

export function getShowcaseContract(
  slug: ProjectSummary['slug'] | string,
): ShowcaseContract {
  const contract = showcaseContracts[slug as ProjectSlug]
  if (!contract) {
    throw new Error(`Missing showcase contract for project slug: ${slug}`)
  }
  return contract
}
