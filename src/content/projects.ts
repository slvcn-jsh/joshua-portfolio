import { barionMeta, formatBarionDisplayDate } from './barion-metadata'
import { pcosinaMeta } from './pcosina-metadata'
import { projectIndex, type ProjectSummary } from './project-index'
import { additionalProjects } from './additional-projects'

export type Project = ProjectSummary & {
  sourceRef: string
  focus: string
  contributionHeading?: string
  ownership: string
  problem: string
  solution: string
  features: { title: string; text: string }[]
  workflow: { title: string; text: string }[]
  architectureNote: string
  decisions: {
    title: string
    text: string
    evidence: { label: string; path: string }
  }[]
  account: {
    title: string
    problem: string
    implementation: string
    verification: string
    limit: string
  }
  verification: { summary: string; scope: string; record?: string }
  recognition?: {
    title: string
    detail: string
    href: string
    ctaLabel: string
  }
  system?: { boundary: string; title: string; text: string }[]
  result: string
  limitations: string
  lessons: string
  next: string
  evidence: { label: string; path: string }[]
  snapshot: string
}

export const projects: Project[] = [
  {
    ...projectIndex.pcosina,
    sourceRef: pcosinaMeta.baselineShort,
    focus:
      'Android client · FastAPI backend integration · Constraint optimization (Team Quadrant)',
    ownership: `Developed by Team Quadrant (${pcosinaMeta.ownership.authorsList}); closing film credit “Developed by Quadrant”. ${pcosinaMeta.ownership.individual}`,
    recognition: {
      title: 'Best Poster — 3rd Place · FEU Tech CS Expo 2026: NEOSTALGIA',
      detail:
        'Team recognition awarded on November 12, 2026 at FEU Institute of Technology for creativity and visual excellence in presenting the PCOSina thesis study.',
      href: '/achievements#cs-expo-2026',
      ctaLabel: 'View recognition & event photos',
    },
    problem:
      'For Filipino individuals with PCOS, planning meals means reconciling familiar food, exclusions, pantry ingredients and spending limits. These needs can conflict: a cheaper meal is not useful if it contains an excluded ingredient.',
    solution:
      'PCOSina pairs a Kotlin/Compose client and React/TypeScript browser companion with a rule-based filter and Google OR-Tools CP-SAT planner, saving returned plans locally for everyday access. PCOSina is a wellness decision-support project, not a diagnostic or clinically validated treatment tool.',
    features: [
      {
        title: 'Plan',
        text: 'Build a week around preferences, exclusions, pantry context and budget.',
      },
      {
        title: 'Adjust',
        text: 'Inspect meals and request alternatives through the planning workflow.',
      },
      {
        title: 'Shop',
        text: 'Use ingredient quantities and pantry context to organize groceries.',
      },
    ],
    workflow: [
      { title: 'Set preferences', text: 'Food needs, pantry and budget.' },
      { title: 'Request a plan', text: 'Backend filters and selects meals.' },
      {
        title: 'Review & save',
        text: 'Keep meals and grocery guidance locally.',
      },
    ],
    architectureNote:
      'Simplified implemented data flow. The API returns a plan for local saving; Firebase anonymous authentication and Enterprise App Check sit alongside this path. New generation needs connectivity and hosted authorization. Saved plans do not.',
    decisions: [
      {
        title: 'Apply exclusions before ranking',
        text: 'PCOSina keeps deterministic exclusion filtering ahead of optimization. Optional LightGBM ranking orders candidates; it cannot override hard dietary restrictions.',
        evidence: {
          label: 'Planning engine',
          path: 'backend/services/meal_planner.py',
        },
      },
      {
        title: 'Preserve viable choices in the shortlist',
        text: 'The planner narrows candidates before CP-SAT solving so excessive pruning does not drop feasible nutrition and variety options.',
        evidence: {
          label: 'Candidate shaping',
          path: 'backend/services/meal_planner.py',
        },
      },
    ],
    account: {
      title: 'When no suitable plan exists',
      problem:
        'Exclusions and nutritional bounds can leave no feasible plan. Returning a successful-looking result would hide that conflict.',
      implementation:
        'The planner uses filtering, bounded solver paths and explicit infeasibility results. A failed or infeasible attempt keeps the prior saved week intact.',
      verification: `Local regression checks passed ${pcosinaMeta.evidence.webTestsPassed} web-client tests (${pcosinaMeta.evidence.webTestFiles} files) and ${pcosinaMeta.evidence.backendTestsPassed} planner/backend tests across exclusions, infeasibility, fixed-assignment swaps, auth/App Check boundaries, and isolated preview storage.`,
      limit:
        'These checks ran on mocked/disposable fixtures against an uncommitted producer capsule. Hosted authenticated live generation/swaps, current Android device parity, and full food-catalog coverage remain unverified.',
    },
    verification: {
      summary: pcosinaMeta.evidence.verificationSummary,
      scope: pcosinaMeta.evidence.verificationScope,
      record: pcosinaMeta.evidence.url,
    },
    result:
      'The Android application, FastAPI CP-SAT planner, and genuine browser companion are implemented and locally tested for saved-plan exploration and mocked/fixture planning flows. Hosted authenticated live planning, independent listening/sound review, component rights clearance, and current device parity remain open.',
    limitations:
      'Some catalog mappings remain unresolved, not every nutritional target is a hard constraint, and component-level media redistribution rights, independent listening/non-speech sound audit, exact individual engineering duties, and hosted live planning await owner and service verification. No clinical validation or unverified competition denominator claim is made.',
    lessons:
      'Catalog consistency, explicit infeasibility responses, and honest boundaries between saved-fixture exploration and hosted authenticated generation keep system guarantees clear without overstating what local fixtures verify.',
    next: 'Complete owner confirmation of individual engineering duties, independent listening/sound and rights reviews, hosted authenticated 21-slot generation/swap verification, and Android device checks.',
    evidence: [
      {
        label: 'Android persistence',
        path: 'app/src/main/java/com/pcosina/app/data/repository/MealPlanRepository.kt',
      },
      {
        label: 'Public planner tests',
        path: 'backend/tests/test_meal_planner.py',
      },
      { label: 'Architecture notes', path: 'ARCHITECTURE.md' },
    ],
    snapshot: `Public repository links point to baseline commit ${pcosinaMeta.baselineShort}. The ${pcosinaMeta.evidence.executedDateLabel} browser and planner checks ran on an uncommitted/modified producer snapshot recorded in ${pcosinaMeta.evidence.url}; historical November 2026 evidence remains archived at /evidence/pcosina-verification.json. Historical AVP film (${pcosinaMeta.avp.durationLabel}, ${pcosinaMeta.avp.resolution}) and captures have unknown source revisions.`,
  },
  {
    ...projectIndex.barion,
    sourceRef: barionMeta.testedShort,
    focus: 'Cross-platform development · Local data · Learning workflows',
    contributionHeading: 'Sole developer',
    ownership:
      'I built the Expo application, connected SQLite and the review scheduler, and integrated the optional Python generation service.',
    problem:
      'Learners working with source-heavy material need to check where an answer came from and return to a review schedule. Neither action should depend on a cloud account or an available AI provider.',
    solution:
      'I combined a local source library, evidence-linked cards and FSRS scheduling. Local extraction provides baseline candidates; an optional Python gateway adds AI-assisted study guides, card generation and retrieval. Candidates still need human review.',
    features: [
      {
        title: 'Trace',
        text: 'Follow a card’s source segments to inspect the evidence behind it.',
      },
      {
        title: 'Review',
        text: 'Rate an answer to update its next review through TS-FSRS.',
      },
      {
        title: 'Retain',
        text: 'Keep sources, cards and review events in local SQLite storage.',
      },
    ],
    workflow: [
      { title: 'Add a source', text: 'Text or a selectable-text PDF.' },
      { title: 'Inspect candidates', text: 'Review content and source links.' },
      { title: 'Study & rate', text: 'Reveal, rate and schedule locally.' },
    ],
    architectureNote:
      'Simplified implemented data flow. Local review uses SQLite and the scheduler; generation branches through an optional gateway. Configurable Supabase authentication unlocks cloud AI and opt-in snapshot sync.',
    decisions: [
      {
        title: 'Keep the source attached',
        text: 'I carry source-span provenance into generation so a learner can inspect the underlying material. A citation explains origin; it does not prove the answer is correct.',
        evidence: {
          label: 'Generation and provenance',
          path: 'src/ai/generate.ts',
        },
      },
      {
        title: 'Make scheduling replayable',
        text: 'I serialize scheduler state and retain review ratings. Replaying the same history can reproduce the next state, making scheduling behavior testable.',
        evidence: { label: 'FSRS adapter', path: 'src/scheduler/fsrs.ts' },
      },
    ],
    account: {
      title: 'Keep fallback output distinguishable',
      problem:
        'A provider failure must not turn locally extracted cards into apparently successful AI output.',
      implementation:
        'The generation path returns fallback provenance with locally extracted candidates. This is an explicit alternative path, not an on-device language model.',
      verification: `Frontend checks passed ${barionMeta.evidence.frontendSuitesPassed} Jest suites (${barionMeta.evidence.frontendTestsPassed} tests) and backend checks passed ${barionMeta.evidence.backendTestsPassed} pytest tests (${barionMeta.evidence.backendTestsSkipped} skipped) across scheduling, provenance, study guides, and gateway security.`,
      limit: `These checks validate automated unit, integration, and gateway contracts on commit ${barionMeta.testedShort}. They do not certify native store readiness or medical accuracy.`,
    },
    verification: {
      summary: barionMeta.evidence.verificationSummary,
      scope: barionMeta.evidence.verificationScope,
      record: barionMeta.evidence.url,
    },
    result:
      'The web application is live with isolated browser OPFS SQLite storage, FSRS review, local source import, and an optional Render AI gateway. Visitors can test the built-in curated sample deck without signup; native store releases remain in development.',
    limitations:
      'Guest visitors can study, review, and import sources locally without an account; cloud AI study guides, smart generation, and Bari AI chat require optional sign-in. Independent medical accuracy review and native store checks remain open.',
    lessons:
      'I separate everyday review from generation availability, and traceable provenance from content quality. Keeping those boundaries explicit makes failures easier to explain without overstating what the system verifies.',
    next: 'Validate backup and study on a native device, expand independent medical content review, and monitor live gateway quality.',
    evidence: [
      {
        label: 'Scheduler tests',
        path: 'src/scheduler/__tests__/fsrs.test.ts',
      },
      { label: 'Generation tests', path: 'src/ai/__tests__/generate.test.ts' },
      { label: 'SQLite schema', path: 'src/storage/database.ts' },
    ],
    snapshot: `Source links and automated test evidence reflect public commit ${barionMeta.testedShort} (${barionMeta.testedDateLabel}); the narrated ${barionMeta.avp.durationSecondsRounded}-second AVP browser capture sequence reflects commit ${barionMeta.mediaShort} (${barionMeta.mediaDateLabel}); and the static dashboard and review stills remain historical local previews (${formatBarionDisplayDate(barionMeta.homeScreenshot.capturedAt)}) from a ${barionMeta.homeScreenshot.sourceWorkingTree} ${barionMeta.homeScreenshot.sourceBaseRevision.slice(0, 7)} tree.`,
  },
  ...additionalProjects,
]
