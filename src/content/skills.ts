export type SkillEvidenceLink = {
  project: string
  href: string
  detail: string
}

export type SkillCapability = {
  id: string
  name: string
  stage: 'Primary · Applied' | 'Applied in projects'
  items: string[]
  summary: string
  evidence: readonly SkillEvidenceLink[]
}

export type EcosystemEntry = {
  name: string
  role: string
}

export const skillCapabilities: readonly SkillCapability[] = [
  {
    id: 'native-mobile',
    name: 'Native mobile engineering',
    stage: 'Primary · Applied',
    items: [
      'Kotlin',
      'Jetpack Compose',
      'Room',
      'Jetpack DataStore',
      'Kotlin coroutines',
    ],
    summary:
      'State-driven Android interfaces, background task lifecycles, offline-first persistence and explicit permission degradation.',
    evidence: [
      {
        project: 'PCOSina',
        href: '/projects/pcosina#architecture',
        detail: 'Saved-plan persistence & API integration',
      },
      {
        project: 'FocusLoop',
        href: '/projects/focusloop#architecture',
        detail: 'Session engine & Usage Access separation',
      },
      {
        project: 'FreshKeep',
        href: '/projects/freshkeep#architecture',
        detail: 'Batch stock rules & Room transactions',
      },
    ],
  },
  {
    id: 'web-cross-platform',
    name: 'Web & cross-platform interfaces',
    stage: 'Primary · Applied',
    items: ['TypeScript', 'React', 'React Native', 'Expo', 'Vite'],
    summary:
      'Typed client workflows, keyboard-accessible dialogs, static prerendering and responsive cross-platform UI.',
    evidence: [
      {
        project: 'Barion',
        href: '/projects/barion#architecture',
        detail: 'Expo client & browser OPFS demo',
      },
      {
        project: 'ResolveOps',
        href: '/projects/resolveops#architecture',
        detail: 'Role workspaces & ticket state flows',
      },
      {
        project: 'Procura',
        href: '/projects/procura#architecture',
        detail: 'Multi-role procurement workflows',
      },
    ],
  },
  {
    id: 'backend-engineering',
    name: 'Backend engineering',
    stage: 'Primary · Applied',
    items: ['Python', 'FastAPI', 'NestJS', 'Express', 'REST APIs', 'Zod'],
    summary:
      'Server-enforced authorization boundaries, schema-validated endpoints, idempotent mutations and isolated demo gateways.',
    evidence: [
      {
        project: 'PCOSina',
        href: '/projects/pcosina#engineering',
        detail: 'FastAPI meal-planning & optimization API',
      },
      {
        project: 'ResolveOps',
        href: '/projects/resolveops#engineering',
        detail: 'NestJS ticket scope & notification workers',
      },
      {
        project: 'Procura',
        href: '/projects/procura#engineering',
        detail: 'Express policy gates & command validation',
      },
    ],
  },
  {
    id: 'databases-persistence',
    name: 'Databases & persistence',
    stage: 'Applied in projects',
    items: ['PostgreSQL', 'SQLite', 'Expo SQLite', 'SQL', 'Prisma'],
    summary:
      'Transactional consistency, optimistic version conflict handling, local card/review ledgers and schema migrations.',
    evidence: [
      {
        project: 'Barion',
        href: '/projects/barion#engineering',
        detail: 'SQLite FSRS scheduler & source mapping',
      },
      {
        project: 'FreshKeep',
        href: '/projects/freshkeep#engineering',
        detail: 'Atomic Room stock movements & batches',
      },
      {
        project: 'Procura',
        href: '/projects/procura#engineering',
        detail: 'PostgreSQL locking & ledger reconciliation',
      },
    ],
  },
  {
    id: 'applied-ai-optimization',
    name: 'Applied AI & optimization',
    stage: 'Applied in projects',
    items: [
      'OR-Tools CP-SAT',
      'LightGBM integration',
      'Source-grounded generation',
      'BM25 retrieval',
    ],
    summary:
      'Constraint solving for meal budgets, assistive ranking, cited card generation and offline fallback paths when optional AI is unavailable.',
    evidence: [
      {
        project: 'PCOSina',
        href: '/projects/pcosina#engineering',
        detail: 'Rule + CP-SAT constraint planning',
      },
      {
        project: 'Barion',
        href: '/projects/barion#engineering',
        detail: 'BM25 grounding & local baseline extraction',
      },
    ],
  },
  {
    id: 'software-quality-delivery',
    name: 'Software quality & delivery',
    stage: 'Applied in projects',
    items: [
      'Unit testing',
      'Integration testing',
      'Browser testing',
      'Jest',
      'Vitest',
      'Playwright',
      'CI checks',
      'Local-first design',
    ],
    summary:
      'Focused unit, integration, concurrency and cross-browser accessibility regression verification paired with explicit scope disclosure.',
    evidence: [
      {
        project: 'ResolveOps',
        href: '/projects/resolveops#validation',
        detail: 'Live hosted checks & supervisor suites',
      },
      {
        project: 'Procura',
        href: '/projects/procura#validation',
        detail: 'Authorization & concurrency test runs',
      },
      {
        project: 'FocusLoop',
        href: '/projects/focusloop#validation',
        detail: 'Device & state-transition verification',
      },
    ],
  },
]

export const infrastructurePlatforms: readonly EcosystemEntry[] = [
  {
    name: 'Vercel',
    role: 'Hosts this static portfolio build.',
  },
  {
    name: 'Render',
    role: 'Hosts the Barion gateway, ResolveOps and Procura public demos.',
  },
  {
    name: 'Neon',
    role: 'Hosts the isolated PostgreSQL demo database used by ResolveOps.',
  },
  {
    name: 'Firebase',
    role: 'Integrated for authentication and optional sync alongside local PCOSina storage.',
  },
  {
    name: 'Supabase',
    role: 'Configurable authentication and opt-in snapshot sync integration in Barion.',
  },
  {
    name: 'Docker',
    role: 'Containerized local PostgreSQL setups for Procura and ResolveOps development.',
  },
]

export const developmentTooling: readonly EcosystemEntry[] = [
  {
    name: 'Git',
    role: 'Branch isolation, commit history and patch verification.',
  },
  {
    name: 'GitHub',
    role: 'Repository hosting and CI workflow checks.',
  },
  {
    name: 'Android Studio',
    role: 'Native layout inspection, emulator debugging and profiler checks.',
  },
  {
    name: 'Android SDK & Gradle',
    role: 'Android builds, dependency resolution and instrumentation test runs.',
  },
  {
    name: 'VS Code',
    role: 'Primary editor for TypeScript, React, Python and test suites.',
  },
]

export const aiAssistedWorkflowTools: readonly EcosystemEntry[] = [
  {
    name: 'Orca',
    role: 'Worktree isolation and multi-step engineering orchestration.',
  },
  {
    name: 'Codex',
    role: 'Code drafting, targeted refactoring and review assistance.',
  },
  {
    name: 'Antigravity',
    role: 'Cross-file planning, visual verification and regression checks.',
  },
]

export const additionalFamiliarity = {
  items: ['Java'],
  summary:
    'Additional coursework language listed on my resume (Java), alongside ongoing focus on transactional backend reliability, Android lifecycle testing and multi-service verification.',
} as const
