import { focusloopMeta } from './focusloop-metadata'
import { freshkeepMeta } from './freshkeep-metadata'
import { procuraMeta } from './procura-metadata'
import { resolveopsMeta } from './resolveops-metadata'
import { projectIndex } from './project-index'
import type { Project } from './projects'

// Sanitized descriptions only. Private source is not linked or bundled.
// Reported application checks are historical evidence, not portfolio QA runs.
export const additionalProjects: Project[] = [
  {
    ...projectIndex.focusloop,
    sourceRef: focusloopMeta.mediaShort,
    focus: 'Session state · Platform permissions · Local persistence',
    ownership:
      'My work spans the native interface, session rules, Room storage, Android usage integration and device-test coverage.',
    problem:
      'For people trying to use their phone more intentionally, time spent in an app does not explain why it was used or whether a goal was met. Missing usage access must not prevent someone from starting a focus session.',
    solution:
      'I keep Android usage estimates, app-owned sessions and optional reflections separate. People can set an intention, pause or revise it, and finish without being forced to report a successful outcome. Manual focus works without Usage Access.',
    features: [
      {
        title: 'Plan',
        text: 'Set an intention and a duration; revise the session without erasing its original plan.',
      },
      {
        title: 'Focus',
        text: 'Start, pause, resume, extend and finish one active session.',
      },
      {
        title: 'Reflect',
        text: 'Record an optional outcome or skip it; inspect local session history.',
      },
    ],
    workflow: [
      {
        title: 'Set an intention',
        text: 'Choose a task and time; usage permission is optional.',
      },
      { title: 'Run the session', text: 'Pause, extend or revise as needed.' },
      {
        title: 'Close & reflect',
        text: 'Save the session and optionally record an outcome.',
      },
    ],
    system: [
      {
        boundary: 'Native interface',
        title: 'Compose + ViewModel',
        text: 'Home, Usage, Focus and Settings collect application state.',
      },
      {
        boundary: 'App-owned records',
        title: 'Session rules → Room',
        text: 'Intentions, revisions, session events and reflections persist locally.',
      },
      {
        boundary: 'Separate platform input',
        title: 'Android usage adapter',
        text: 'Optional permission; unavailable and incomplete results stay explicit.',
      },
    ],
    architectureNote:
      'Implemented boundaries, simplified. Session storage and Android usage are separate inputs to the interface, not successive processing stages. No backend or account is required.',
    decisions: [
      {
        title: 'Missing data is not zero usage',
        text: 'I preserve missing days and coverage warnings instead of filling charts with invented zeroes. That keeps an incomplete platform history from looking like an accurate behavior record.',
        evidence: {
          label: 'Usage aggregation and calendar-range rules',
          path: 'domain/Usage.kt',
        },
      },
      {
        title: 'Preserve the original intention',
        text: 'Revisions append to the session record instead of replacing the initial plan. Paused time and active time remain distinct so a later reflection has useful context.',
        evidence: {
          label: 'Session rules and additive Room migration',
          path: 'domain/Session.kt',
        },
      },
    ],
    account: {
      title: 'Recovering a timer without inventing progress',
      problem:
        'A process restart, reboot or clock change can make a wall-clock-only timer misleading.',
      implementation:
        'Session rules use monotonic timing and boot context. Uncertain recovery becomes an explicit state; it does not silently declare the session complete.',
      verification: `The ${focusloopMeta.evidence.executedDateLabel} repository report (tested commit ${focusloopMeta.testedShort}; native reference ${focusloopMeta.androidVersion} at ${focusloopMeta.mediaShort}) records ${focusloopMeta.evidence.jvmTestsPassed} JVM unit tests and ${focusloopMeta.evidence.deviceTestsPassed} device instrumentation tests covering session rules, migration, storage, usage access and synthetic Compose flows.`,
      limit:
        'These historical native records were reviewed, not freshly rerun. Semantic UI tests do not establish physical taps, TalkBack, continuous folding or real reminder delivery.',
    },
    verification: {
      summary: focusloopMeta.evidence.verificationSummary,
      scope: focusloopMeta.evidence.verificationScope,
      record: focusloopMeta.evidence.url,
    },
    result:
      'The native development build implements the main navigation, intention/session flow, usage views, settings and local history.',
    limitations:
      'Usage totals remain platform estimates. There is no claim of behavioral effectiveness or production release; manual accessibility and notification checks remain.',
    lessons:
      'Data provenance belongs in the interface. A recorded intention, a platform estimate and a personal reflection answer different questions and should not be presented as interchangeable evidence.',
    next: 'Complete manual accessibility, fold/resize and reminder-delivery checks before release preparation.',
    evidence: [],
    snapshot: `Historical native test record dated ${focusloopMeta.evidence.executedDateLabel} (tested commit ${focusloopMeta.testedShort}, native reference ${focusloopMeta.androidVersion} at ${focusloopMeta.mediaShort}); showcase ${focusloopMeta.showcaseVersion} (${focusloopMeta.mediaDateLabel}) publishes synthetic captures and memory-only simulation.`,
  },
  {
    ...projectIndex.resolveops,
    sourceRef: resolveopsMeta.testedShort,
    focus: 'Scoped operations · Recoverable work · Isolated demonstrations',
    ownership:
      'My work connects the React role workspaces, NestJS authorization and ticket policies, PostgreSQL transactions, recoverable worker, service catalog and isolated demonstration tooling.',
    problem:
      'Requesters and support agents need a shared view of an incident, but they should not have the same permissions. Simultaneous changes must not silently overwrite assignments, status or resolution history.',
    solution:
      'I connected authenticated role workspaces to server-enforced ticket operations, notifications, SLA policies and reports, knowledge articles, assignment controls and catalog approvals. A separate demo configuration creates a private fictional workspace without signup while using the same application code.',
    features: [
      {
        title: 'Request & approve',
        text: 'Report incidents or use published service templates, with eligible approval decisions and scoped knowledge articles.',
      },
      {
        title: 'Handle & resolve',
        text: 'Assign support, separate public comments from internal notes and follow versioned states through requester-confirmed closure.',
      },
      {
        title: 'Recover & inspect',
        text: 'Process recoverable in-app notifications and inspect SLA results, assignment decisions and transactional audit history.',
      },
    ],
    workflow: [
      {
        title: 'Submit',
        text: 'The requester reports an issue or chooses a service template.',
      },
      {
        title: 'Handle',
        text: 'Eligible staff approve when required; support assigns, comments and resolves.',
      },
      {
        title: 'Confirm',
        text: 'The requester confirms resolution while history retains each committed transition.',
      },
    ],
    system: [
      {
        boundary: 'Browser',
        title: 'React + TypeScript',
        text: 'Requester, agent and administrator workspaces share scoped API contracts and recovery states.',
      },
      {
        boundary: 'Server authority',
        title: 'NestJS modules',
        text: 'Sessions, current actor checks, organization/team scope, approvals and optimistic ticket versions.',
      },
      {
        boundary: 'Persistence',
        title: 'Prisma → PostgreSQL',
        text: 'Ticket changes, audit events and outbox work commit together. A separate worker processes recoverable effects.',
      },
    ],
    architectureNote:
      'The browser uses the guarded API; PostgreSQL owns the committed state and outbox. A separate worker handles delivery and recovery. The portfolio demo uses the same application with isolated fictional data; its worker sleeps when free hosting sleeps.',
    decisions: [
      {
        title: 'The API owns permissions',
        text: 'I enforce requester, team and organization scope on the server. Hiding a control is useful guidance, but cannot stop someone from issuing a direct request.',
        evidence: {
          label: 'Session guards and ticket resource scope',
          path: 'tickets/tickets.service.ts',
        },
      },
      {
        title: 'Commit history with the change',
        text: 'Ticket updates, audit events and outbox work commit together. Worker effects use receipt and lease checks so interrupted processing can recover without treating a stored event as already delivered.',
        evidence: {
          label: 'Transactional ticket mutations',
          path: 'tickets/tickets.service.ts',
        },
      },
    ],
    account: {
      title: 'One ticket across three roles',
      problem:
        'A demonstration should be easy to enter, but changing roles must not cross another visitor’s workspace or allow stale actions to overwrite current records.',
      implementation:
        'The demo creates an expiring fictional organization and server-issued sessions. Role transitions revoke stale sessions, while ordinary ticket policies preserve authorization, expected versions and atomic history. Reset is scoped to the visitor’s own marked workspace.',
      verification:
        'Published main revision a52efee passes CI foundation checks, portfolio-demo verification (18 supervisor/environment checks and real Nginx ingress/privacy checks), public HTTPS smoke, 15-minute idle sleep/wake recovery (40.5 s cold wake with preserved session/ticket and post-wake worker processing), read-only Neon trusted-ingress bucket checks (24 verified loopback/Render/Cloudflare CIDRs) and human-paced hosted Chromium checks at 1440x900, 768x1024 and 390x844.',
      limit:
        'These are reviewed application records, not rerun by this portfolio. Live trusted-ingress probing ran from one operator network alongside CI’s multi-IP Nginx fixture; hosted browser checks cover headless Chromium only (not Safari/VoiceOver or Canva visual parity); and free hosting sleeps between visits.',
    },
    verification: {
      summary: resolveopsMeta.evidence.verificationSummary,
      scope: resolveopsMeta.evidence.verificationScope,
      record: resolveopsMeta.evidence.url,
    },
    result:
      'The live demonstration lets visitors open an isolated fictional workspace without signup, follow requester-to-agent ticket closure, inspect release metadata and reset their workspace.',
    limitations:
      'Free hosting sleeps between visits and may take up to a minute to wake; rapid unthrottled bursts hit the 120 req/min API rate guard as designed. Live trusted-ingress checks probed one operator network alongside CI’s multi-IP fixture, hosted browser checks are Chromium-only, and local AVP/still captures illustrate tested behavior rather than live hosted output.',
    lessons:
      'Convenient demo entry still needs real boundaries. Per-visitor data, expiring sessions, trusted proxy hops, bounded writes and truthful release information make the demonstration part of the engineering work.',
    next: 'Maintain separation between local disposable-instance media, dated hosted acceptance on a52efee, and docs-only packaging baseline 23e28a7; clean up the minor silent 403 query on requester ticket views only if separately authorized.',
    evidence: [],
    snapshot:
      'Tested main revision a52efee was verified on 6 December 2026 against the live Render demo and read-only Neon demo database (archived historical record at /evidence/resolveops-verification.json). Packaging baseline 23e28a7 adds documentation only; the 82-second narrated AVP and workspace/mobile captures were recorded locally on 8 December 2026 against a temporary PostgreSQL instance. No company records, raw visitor IPs, credentials or private source are published.',
  },
  {
    ...projectIndex.procura,
    sourceRef: `${procuraMeta.baselineShort} + uncommitted application changes`,
    focus: 'Procurement lifecycle · Concurrency controls · Audit consistency',
    ownership:
      'My work connects the React procurement interface to Express policies, validated commands, PostgreSQL transactions, audit writes and authorization/concurrency tests.',
    problem:
      'A purchasing decision is only one step. Teams also need orders, partial deliveries, stock movements and a history that agrees with the resulting records—even when people edit concurrently or retry an interrupted operation.',
    solution:
      'I connected the persisted request-to-audit workflow: owned drafts, manager decisions, supplier orders, receiving, inventory movements and reports. The live showcase offers six ready-made server-authenticated roles and a guided route through fictional data, with no signup or manual password entry.',
    features: [
      {
        title: 'Request & decide',
        text: 'Create multi-line drafts, submit them and make eligible manager decisions. Self-approval and administrative approval bypasses are rejected.',
      },
      {
        title: 'Order & receive',
        text: 'Maintain suppliers, issue purchase orders and record partial or complete deliveries with command identity and quantity ceilings.',
      },
      {
        title: 'Track & inspect',
        text: 'Issue, adjust, transfer and return stock; review reorder thresholds, reconciliation, audit history and scoped reports with exports.',
      },
    ],
    workflow: [
      {
        title: 'Request',
        text: 'An employee creates and submits owned request lines.',
      },
      {
        title: 'Decide',
        text: 'An eligible manager approves or rejects the request.',
      },
      {
        title: 'Purchase',
        text: 'Purchasing selects a supplier and issues an order.',
      },
      {
        title: 'Receive',
        text: 'Warehouse records accepted quantities and resulting stock.',
      },
      {
        title: 'Inspect',
        text: 'Auditors follow the source records, ledger and reports.',
      },
    ],
    system: [
      {
        boundary: 'Browser',
        title: 'React + Vite',
        text: 'Role-specific queues, searchable directories, recoverable stock commands, print views and exports.',
      },
      {
        boundary: 'Server authority',
        title: 'Express + Zod',
        text: 'Cookie sessions, object policies, validated commands, version checks and exact-money transport.',
      },
      {
        boundary: 'Persistence',
        title: 'Prisma → PostgreSQL',
        text: 'Business writes, stock ledger, balances and audit events commit through bounded transactions.',
      },
    ],
    architectureNote:
      'Single-organization modular monolith with separate validation, identity, policy, service and persistence boundaries. Demo role choices still use normal server login. Development-only fixture roles cannot grant API access, and no multi-tenant or private visitor isolation is claimed.',
    decisions: [
      {
        title: 'Keep authority on the server',
        text: "Manager eligibility, object access and expected versions are checked independently of the interface. Public demo administration is read-only, and shared passwords and other visitors' sessions are protected.",
        evidence: {
          label: 'Role, object and demo-administration checks',
          path: 'authorization checks',
        },
      },
      {
        title: 'Treat retries as the same logical command',
        text: 'Receipt and stock commands retain identity and payload hashes. Compatible retries replay the committed result; changed payloads, over-receiving and stale versions return explicit conflicts instead of duplicating a movement.',
        evidence: {
          label: 'Concurrent receiving, replay and rollback regressions',
          path: 'receiving and inventory checks',
        },
      },
      {
        title: 'Commit the evidence with the change',
        text: 'Business state, ledger entries, balances and audit writes share the responsible transaction. Sorted locks and bounded full-transaction retries handle supported contention; directory eligibility and first catalog creation have separate guards.',
        evidence: {
          label: 'PostgreSQL lifecycle, catalog and audit-failure cases',
          path: 'transaction and lifecycle checks',
        },
      },
    ],
    account: {
      title: 'A delivery is retried after its response is lost',
      problem:
        'A client can lose a successful receipt response and resend the operation. Counting that as a second delivery would inflate stock and break the link between order progress, balances and history.',
      implementation:
        'The client retains the original command and payload while the outcome is unknown. The server replays compatible committed commands, rejects mismatches and writes receipt, ledger, balance and audit changes atomically. A failed audit write rolls the business change back.',
      verification:
        'The December 5 records report 168 API/unit/PostgreSQL tests, 24 client tests, 6 verification-helper tests, 245 ordinary browser assertions and 24 local visitor assertions. The deployed demo separately passed 24 signed-in browser assertions and three account-administration denial probes.',
      limit:
        'These are attributed December 5 application and live-demo records, not a fresh execution of the application suites by this portfolio page. The app was deployed from an uncommitted worktree, not a verified public source commit. The live walkthrough did not mutate procurement records.',
    },
    verification: {
      summary: procuraMeta.evidence.verificationSummary,
      scope: procuraMeta.evidence.verificationScope,
      record: procuraMeta.evidence.url,
    },
    result:
      'The request, approval, purchasing, receiving, inventory and reporting modules are persisted and connected. Visitors can start a guided Employee session, browse as a read-only Auditor or explore the other ready-made roles without registration.',
    limitations:
      'The public demo uses shared fictional data: visitors can affect queues and quantities, there is no public reset button, and account administration is read-only; no per-visitor isolation or company production certification is claimed. The 72-second AVP was captured locally on PostgreSQL 17, whereas tests target PostgreSQL 16 and the hosted Neon demo reports PostgreSQL 18. Bounded 5-seed DSR comparisons are local evidence only.',
    lessons:
      'Conflict, replay and rollback behavior are part of the product experience. A clear recovery path matters as much as a successful form submission, especially when an operation may already have committed.',
    next: 'Keep public examples useful through operator-controlled additive replenishment, and verify operational ownership and recovery requirements before a real company rollout.',
    evidence: [],
    snapshot:
      'Application evidence dated 5 December 2026 (publishedSourceCommitVerified: false): unpublished dirty working tree on packaging baseline 9e83d7c, deployed to dpl_C5TKBgoRVGe6JQYehepkrixcoKTr (archived December 5/6 portfolio record at /evidence/procura-verification.json). The 72-second narrated AVP was captured locally on 8 December 2026 against a temporary PostgreSQL 17 instance; both workspace and mobile screenshots are the preserved 6 December 2026 captures. No private source or company records are published.',
  },
  {
    ...projectIndex.freshkeep,
    sourceRef: freshkeepMeta.baselineShort,
    focus: 'Exact quantities · Atomic stock changes · Offline persistence',
    ownership:
      'My work covers the Compose interface, inventory rules, Room transactions, DataStore preferences and isolated device/UI tests.',
    problem:
      'A household may have the same product in different locations, with different dates or units. Combining everything into one quantity hides useful information and can make stock updates unreliable.',
    solution:
      'I separate product identity from individual batches. People can add, use or correct stock, inspect history and review recorded dates locally. Unknown dates stay unknown; a best-before label is not a food-safety guarantee.',
    features: [
      {
        title: 'Organize',
        text: 'Enter food manually, search inventory and filter by storage.',
      },
      {
        title: 'Track',
        text: 'Keep independent batch units, dates and quantities; record stock changes.',
      },
      {
        title: 'Review',
        text: 'Inspect date labels and chronological history without network access.',
      },
    ],
    workflow: [
      { title: 'Add food', text: 'Create a product and its first batch.' },
      {
        title: 'Manage stock',
        text: 'Add, use or correct a quantity in a specific batch.',
      },
      {
        title: 'Review',
        text: 'Inspect dates, storage and the saved event history.',
      },
    ],
    system: [
      {
        boundary: 'Native interface',
        title: 'Compose + ViewModel',
        text: 'Immutable UI state and lifecycle-aware collection of inventory flows.',
      },
      {
        boundary: 'Mutation boundary',
        title: 'Rules + repository',
        text: 'Exact quantities, validation and atomic stock/history commands.',
      },
      {
        boundary: 'On-device storage',
        title: 'Room + DataStore',
        text: 'Room holds inventory and events; DataStore holds preferences only.',
      },
    ],
    architectureNote:
      'Implemented on-device path. There is no backend, required account or Internet permission. Preferences are not the inventory database.',
    decisions: [
      {
        title: 'Represent quantities exactly',
        text: 'I store quantities as integer thousandths and reject excess precision rather than silently rounding. Totals keep incompatible units separate instead of assuming conversions.',
        evidence: {
          label: 'Quantity parsing and adjustment rules',
          path: 'domain/InventoryRules.kt',
        },
      },
      {
        title: 'Keep product and batch identity separate',
        text: 'Editing a product does not merge its batches. Different storage, units and recorded dates remain attached to the correct stock.',
        evidence: {
          label: 'Room schema and inventory repository',
          path: 'data/InventoryDatabase.kt',
        },
      },
    ],
    account: {
      title: 'Two actions consuming the same stock',
      problem:
        'Separate reads and writes can allow concurrent actions to consume more stock than exists.',
      implementation:
        'The repository re-reads a batch within a Room transaction, validates the change and writes stock plus history atomically. A failed event insertion rolls the update back.',
      verification: `The ${freshkeepMeta.evidence.executedDateLabel} report records ${freshkeepMeta.evidence.jvmTestsPassed} JVM unit tests and ${freshkeepMeta.evidence.deviceTestsPassed} instrumentation tests. They cover exact quantities, concurrent consumption, rollback, storage reassignment, reopen persistence and isolated Compose workflows without asserting a blanket tested SHA.`,
      limit:
        'Historical repository evidence reviewed for this case study, not freshly rerun. Synthetic screen-state captures alone do not prove persistence or all physical fold/accessibility behavior.',
    },
    verification: {
      summary: freshkeepMeta.evidence.verificationSummary,
      scope: freshkeepMeta.evidence.verificationScope,
      record: freshkeepMeta.evidence.url,
    },
    result:
      'The offline-first MVP implements manual entry, independent batches, stock changes, date review, storage management and local history.',
    limitations:
      'No cloud sync or export/restore; uninstalling or losing the device can lose records. Barcode, OCR, reminders and AI suggestions are deferred. No store release is claimed.',
    lessons:
      'Local-first removes a network dependency, but makes data preservation especially important. Clear units, safe deletion and explicit backup limits matter as much as the inventory screen.',
    next: 'Complete broader accessibility/device checks and release preparation; evaluate backup/restore before expanding into convenience features.',
    evidence: [],
    snapshot: `Historical native test record dated ${freshkeepMeta.evidence.executedDateLabel} (no blanket tested SHA) associated with private baseline ${freshkeepMeta.baselineShort}; synthetic media walkthrough reflects ${freshkeepMeta.showcaseVersion} (${freshkeepMeta.mediaDateLabel}) and publishes only synthetic fixtures.`,
  },
]
