import { configuredPcosinaPreview } from './pcosina-preview'
import { resolveopsDemoUrl } from './resolveops-demo'

// Shared card metadata. Full engineering narratives load only on case-study pages.
// Barion and FreshKeep card fields here are checked projections enforced at build time
// by scripts/check-showcase-contract.ts rather than eager imports of full generated JSON.
export type ProjectSummary = {
  slug: string
  name: string
  category: string
  platform: 'Android' | 'Cross-platform' | 'Web'
  headline: string
  cardSummary: string
  previewLabel: string
  status: string
  summary: string
  stack: string[]
  repository?: string
  demoUrl?: string
  screenshots: {
    src: string
    alt: string
    caption: string
    width: number
    height: number
  }[]
  video?: { src: string; poster: string; caption: string; steps: string[] }
}

const hasPcosinaCompanion = Boolean(configuredPcosinaPreview())

export const projectIndex = {
  pcosina: {
    slug: 'pcosina',
    name: 'PCOSina',
    category: 'Android · Wellness & meal planning',
    platform: 'Android',
    headline: 'Meal planning around real constraints.',
    cardSummary: 'Pantry-aware meal planning for Filipinos with PCOS.',
    previewLabel: 'Saved captures · Sample meal plan',
    status: hasPcosinaCompanion
      ? 'Interactive companion'
      : 'Video walkthrough · Saved captures',
    summary:
      'A Filipino-focused meal-planning application that brings food preferences, pantry ingredients and budget into a structured weekly plan.',
    stack: ['Kotlin', 'Jetpack Compose', 'Python', 'FastAPI', 'OR-Tools'],
    repository: 'https://github.com/slvcn-jsh/PCOSina',
    screenshots: [
      {
        src: '/images/pcosina-plan.webp',
        alt: 'PCOSina weekly plan showing a selected day, meals and estimated intake.',
        caption:
          'Weekly plan — existing project presentation capture. Displayed amounts are sample application data.',
        width: 784,
        height: 1745,
      },
      {
        src: '/images/pcosina-grocery.webp',
        alt: 'PCOSina grocery screen showing remaining items and pantry-aware quantities.',
        caption:
          'Grocery guidance — quantities and items still to buy. Existing project capture.',
        width: 784,
        height: 1745,
      },
    ],
  },
  barion: {
    slug: 'barion',
    name: 'Barion',
    category: 'Cross-platform · Learning application',
    platform: 'Cross-platform',
    headline: 'From source material to the next review.',
    cardSummary:
      'Turn source materials into flashcards and spaced-repetition reviews.',
    previewLabel: 'Live web app · Sample deck',
    status: 'Live web app',
    summary:
      'A local-first learning application that connects source material, flashcards and spaced repetition, with an optional AI-assisted generation path.',
    demoUrl: 'https://barion-lemon.vercel.app',
    stack: ['TypeScript', 'React Native', 'Expo', 'SQLite', 'Python'],
    repository: 'https://github.com/slvcn-jsh/barion',
    screenshots: [
      {
        src: '/images/barion-current-home.webp',
        alt: 'Historical Barion local web dashboard showing a sample deck and a Study now action.',
        caption:
          'Historical local web preview captured 15 November 2026 (prior display date 16 November 2026; modified tree on commit 7e83b70) — built-in sample deck, not current deployed UI.',
        width: 1366,
        height: 900,
      },
      {
        src: '/images/barion-current-source.webp',
        alt: 'Historical Barion mobile review answer with expanded sample-source provenance and Again, Hard, Good and Easy rating controls.',
        caption:
          'Historical local mobile preview captured 15 November 2026 (prior display date 16 November 2026; modified tree on commit 7e83b70) — built-in sample content, not medical advice.',
        width: 390,
        height: 844,
      },
    ],
  },
  focusloop: {
    slug: 'focusloop',
    name: 'FocusLoop',
    platform: 'Android',
    category: 'Android · Digital wellbeing',
    headline: 'A focus session that stays yours.',
    cardSummary: 'Set intentions and track focus sessions on Android.',
    previewLabel: 'Native UI test · Synthetic data',
    status: 'Browser simulation',
    summary:
      'An Android digital wellbeing app that separates device usage estimates, personal intentions and self-reported reflections.',
    stack: ['Kotlin', 'Jetpack Compose', 'Room', 'Kotlin coroutines'],
    repository: 'https://github.com/slvcn-jsh/FocusLoop',
    screenshots: [
      {
        src: '/images/projects/focusloop-home.webp',
        width: 945,
        height: 2176,
        alt: 'FocusLoop native Home with a synthetic usage estimate, coverage warning and intention action.',
        caption:
          'Native Compose capture, 17 November 2026. Injected synthetic data; the test banner is retained. No personal usage records.',
      },
      {
        src: '/images/projects/focusloop-session.webp',
        width: 945,
        height: 2176,
        alt: 'FocusLoop synthetic reading session with active time, pause, extend and finish controls.',
        caption:
          'Session controls in the native UI test host. This capture shows a test state, not a measured productivity outcome.',
      },
    ],
  },
  resolveops: {
    slug: 'resolveops',
    name: 'ResolveOps',
    platform: 'Web',
    category: 'Web · IT service desk',
    headline: 'Service requests with an accountable history.',
    cardSummary: 'Manage IT service requests, approvals and ticket histories.',
    previewLabel: 'Local demo captures · Fictional workspaces',
    status: 'Live demo · Isolated workspace',
    summary:
      'A service desk with scoped ticket workflows, recoverable notifications, SLA reporting and catalog approvals—with an isolated no-signup live demo.',
    demoUrl: resolveopsDemoUrl,
    stack: ['TypeScript', 'React', 'NestJS', 'Prisma', 'PostgreSQL'],
    screenshots: [
      {
        src: '/images/resolveops-current-workspace.webp',
        width: 1440,
        height: 900,
        alt: 'ResolveOps requester dashboard captured from a local disposable instance with fictional workspace guidance.',
        caption:
          'Local disposable demo instance capture (8 December 2026) matching tested revision a52efee — isolated fictional workspace, not a capture of the public deployment.',
      },
      {
        src: '/images/resolveops-current-mobile.webp',
        width: 390,
        height: 844,
        alt: 'ResolveOps mobile demo layout captured from a local disposable instance with role switcher and fictional workspace guidance.',
        caption:
          'Mobile layout capture (8 December 2026) from a local disposable instance matching tested revision a52efee — not a capture of the public deployment.',
      },
    ],
  },
  procura: {
    slug: 'procura',
    name: 'Procura',
    platform: 'Web',
    category: 'Web · Procurement controls',
    headline: 'From purchase request to a traceable stock movement.',
    cardSummary:
      'Manage procurement from purchase requests to inventory receiving.',
    previewLabel: 'Authenticated demo workspace · Synthetic records',
    status: 'Live demo · Shared sandbox',
    summary:
      'A procurement workspace connecting requests, approvals, purchase orders, receiving, inventory and audit reports—with a ready-to-use demo that needs no signup.',
    stack: ['TypeScript', 'React', 'Express', 'Prisma', 'PostgreSQL', 'Zod'],
    demoUrl: 'https://procura-mauve.vercel.app',
    screenshots: [
      {
        src: '/images/projects/procura-workspace.webp',
        width: 1440,
        height: 1100,
        alt: 'Procura authenticated procurement workspace with synthetic sample records.',
        caption:
          'Current application capture from an isolated demo database containing synthetic records. Requests, orders, receiving, inventory and audit reporting are persisted modules, not prototype controls.',
      },
      {
        src: '/images/projects/procura-demo-mobile.webp',
        width: 390,
        height: 844,
        alt: 'Procura mobile demo entry with guided access and read-only exploration.',
        caption:
          'Mobile demo entry offers ready-made server-authenticated accounts without registration or manual password entry. The public workspace uses shared fictional data, not client records.',
      },
    ],
  },
  freshkeep: {
    slug: 'freshkeep',
    name: 'FreshKeep',
    platform: 'Android',
    category: 'Android · Household inventory',
    headline: 'One product. Separate batches. Honest quantities.',
    cardSummary:
      'Track household food inventory, batches and recorded dates offline.',
    previewLabel: 'Native application · Synthetic inventory',
    status: 'Browser prototype',
    summary:
      'A device-local food inventory that keeps batches, quantities, storage locations and recorded date labels distinct—without an account or network.',
    stack: ['Kotlin', 'Jetpack Compose', 'Room', 'Jetpack DataStore'],
    screenshots: [
      {
        src: '/images/projects/freshkeep-inventory.webp',
        width: 720,
        height: 1600,
        alt: 'FreshKeep native inventory with storage filters and synthetic food items.',
        caption:
          'Native Compose capture using isolated synthetic inventory (exact capture timestamp unavailable; reviewed against retained native baseline). No household records are included.',
      },
      {
        src: '/images/projects/freshkeep-batches.webp',
        width: 720,
        height: 1600,
        alt: 'FreshKeep product details showing six pieces and two packs as separate batch quantities, locations and dates.',
        caption:
          'Independent batches keep incompatible units and recorded dates separate. Displayed date labels do not certify food safety.',
      },
    ],
  },
} satisfies Record<string, ProjectSummary>

export const projectSummaries: ProjectSummary[] = Object.values(projectIndex)
// Lead with the two public-source projects with inspectable application evidence.
export const featuredProjectSlugs: readonly string[] = ['pcosina', 'barion']
