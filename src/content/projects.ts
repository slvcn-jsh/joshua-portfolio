import { projectIndex, type ProjectSummary } from './project-index'
import { additionalProjects } from './additional-projects'

export type Project = ProjectSummary & {
  sourceRef: string
  focus: string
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
    sourceRef: '1840999',
    focus:
      'Android development · Backend integration · Constraint optimization',
    ownership:
      'I built the Android interface, integrated the planning backend and local persistence, and handled debugging and validation.',
    problem:
      'For Filipino individuals with PCOS, planning meals means reconciling familiar food, exclusions, pantry ingredients and spending limits. These needs can conflict: a cheaper meal is not useful if it contains an excluded ingredient.',
    solution:
      'I connected a Kotlin/Compose client to a rule-based and constraint-solving planner, then saved returned plans locally for everyday access. PCOSina is a wellness decision-support project, not a diagnostic or clinically validated treatment tool.',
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
      'Simplified implemented data flow. The API returns a plan for local saving; Firebase authentication and optional sync sit alongside this path. New generation needs connectivity. Saved plans do not.',
    decisions: [
      {
        title: 'Apply exclusions before ranking',
        text: 'I keep exclusion filtering ahead of optimization. Optional ML ranks candidates; it does not decide whether an excluded ingredient is allowed.',
        evidence: {
          label: 'Planning engine',
          path: 'backend/services/meal_planner.py',
        },
      },
      {
        title: 'Preserve viable choices in the shortlist',
        text: 'I narrow the candidate pool before solving. Excessive pruning can remove feasible choices, so candidate shaping must preserve useful nutrition and variety options.',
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
        'The planner uses filtering, bounded solver paths and explicit infeasibility results. A failed generation request is separate from an already saved week.',
      verification:
        'Local regression checks passed 91 web-client tests and 141 planner/backend tests, including exclusions, infeasibility, fixed-assignment meal replacements, authentication boundaries, and isolated preview storage.',
      limit:
        'These checks used a locally modified working tree. They do not certify the full food catalog, Android workflow or clinical suitability.',
    },
    verification: {
      summary: '91 web and 141 backend tests passed',
      scope: '6 December 2026 · Local web and planner checks',
      record: '/evidence/pcosina-preview-verification.json',
    },
    result:
      'The Android application and planning backend are implemented. The browser companion supports real local generation and validated replacements; its portfolio embed and existing project AVP are prepared. Hosted access and current device behavior require separate verification.',
    limitations:
      'Some catalog mappings remain unresolved, and not every nutritional target is a hard constraint. No public production release or clinical effectiveness is claimed.',
    lessons:
      'I treat catalog consistency and explicit failure handling as part of the product, not just backend maintenance. A plan needs understandable inputs and an honest explanation when it cannot be produced.',
    next: 'Activate and verify the independently hosted portfolio preview, resolve remaining food-data mappings, and broaden Android device verification.',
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
    snapshot:
      'Source links remain pinned to public commit 1840999. The 6 December browser/planner checks used a modified local snapshot; its exact file hashes and limits are recorded in the verification download.',
  },
  {
    ...projectIndex.barion,
    sourceRef: '0a86e2c',
    focus: 'Cross-platform development · Local data · Learning workflows',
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
      verification:
        'Frontend checks passed 84 Jest suites (511 tests) and backend checks passed 432 pytest tests (2 skipped) across scheduling, provenance, study guides, and gateway security.',
      limit:
        'These checks validate automated unit, integration, and gateway contracts on commit 0a86e2c. They do not certify native store readiness or medical accuracy.',
    },
    verification: {
      summary: '511 frontend and 432 backend tests passed',
      scope: '6 December 2026 · Live web deploy, 84 Jest & pytest suites',
      record: '/evidence/barion-verification.json',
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
    snapshot:
      'Source links and live web/gateway deployment match public commit 0a86e2c. The narrated AVP and live showcase captures were generated on 6 December 2026 against the deployed web app.',
  },
  ...additionalProjects,
]
