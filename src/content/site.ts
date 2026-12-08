import { filterPublishedRecognition, recognitionEntries } from './recognition'

export const identity = {
  name: 'Joshua Escalicas Salvacion',
  shortName: 'Joshua Salvacion',
  role: 'Software Engineering Student',
  email: 'salvacion.jsh@gmail.com',
  github: 'https://github.com/slvcn-jsh',
  linkedin: 'https://www.linkedin.com/in/joshua-salvacion/',
  resume: '/Joshua-Salvacion-Resume.pdf',
}

export const availability = {
  open: true,
  label: 'Open to opportunities',
  detail: 'Seeking a software engineering internship.',
} as const

export type NavItem = {
  href: string
  label: string
}

export type NavigationGroup = {
  id: 'portfolio' | 'credentials'
  label: string
  items: readonly NavItem[]
}

export const navigationGroups: readonly NavigationGroup[] = [
  {
    id: 'portfolio',
    label: 'Portfolio',
    items: [
      { href: '/', label: 'Home' },
      { href: '/projects', label: 'Projects' },
      { href: '/skills', label: 'Skills' },
      { href: '/about', label: 'About' },
    ],
  },
  {
    id: 'credentials',
    label: 'Credentials',
    items: [
      { href: '/achievements', label: 'Achievements' },
      { href: '/certifications', label: 'Certifications' },
      { href: '/resume', label: 'Resume' },
    ],
  },
]

export const contactNavigation: NavItem = {
  href: '/contact',
  label: 'Contact',
}

export const navigation = [
  { href: '/projects', label: 'Projects' },
  { href: '/skills', label: 'Skills' },
  { href: '/about', label: 'About' },
  { href: '/resume', label: 'Resume' },
  { href: '/contact', label: 'Contact' },
]

export const pageMeta: Record<string, { title: string; description: string }> =
  {
    '/': {
      title: 'Joshua Salvacion | Software Engineering Student',
      description:
        'Joshua Escalicas Salvacion, fourth-year Computer Science student at FEU Tech. Explore six mobile and web projects, engineering case studies, skills and resume.',
    },
    '/projects': {
      title: 'Selected Projects | Joshua Salvacion',
      description:
        'Six engineering case studies: PCOSina, Barion, FocusLoop, ResolveOps, Procura and FreshKeep. Native Android, cross-platform learning and transactional web workflows.',
    },
    '/projects/pcosina': {
      title: 'PCOSina — Meal Planning Case Study | Joshua Salvacion',
      description:
        'A Kotlin and Jetpack Compose meal-planning application with a FastAPI backend, constraint optimization and local access to saved plans.',
    },
    '/projects/barion': {
      title: 'Barion — Learning Application Case Study | Joshua Salvacion',
      description:
        'A React Native and Expo learning application with SQLite storage, FSRS scheduling, source-linked cards and an optional Python AI gateway.',
    },
    '/projects/focusloop': {
      title: 'FocusLoop — Digital Wellbeing Case Study | Joshua Salvacion',
      description:
        'Native Kotlin and Compose focus sessions, Room persistence, optional Android usage access and explicit recovery states.',
    },
    '/projects/resolveops': {
      title: 'ResolveOps — Service Desk Case Study | Joshua Salvacion',
      description:
        'A React and NestJS service desk with scoped tickets, recoverable notifications, SLA reporting and catalog approvals. See the isolated demo workflow and current verification.',
    },
    '/projects/procura': {
      title: 'Procura — Procurement Controls Case Study | Joshua Salvacion',
      description:
        'Try a no-signup procurement demo: requests, approvals, orders, receiving, inventory and audit reports, with server permissions and transactional controls.',
    },
    '/projects/freshkeep': {
      title: 'FreshKeep — Offline Inventory Case Study | Joshua Salvacion',
      description:
        'A Kotlin and Compose household inventory with Room transactions, exact quantities, independent batches and explicit date labels.',
    },
    '/skills': {
      title: 'Technical Skills | Joshua Salvacion',
      description:
        'Project-based experience in Kotlin, Python, TypeScript, mobile development, backend integration, local data and software testing.',
    },
    '/about': {
      title: 'About Me | Joshua Salvacion',
      description:
        'Meet Joshua Escalicas Salvacion, a fourth-year BS Computer Science student majoring in Software Engineering at FEU Institute of Technology.',
    },
    '/achievements': {
      title: 'Achievements & Activities | Joshua Salvacion',
      description:
        'FEU Tech Design Thinking champion, with event photos from HACKathon 2025 at UP Manila and BASE BUILD Global Buildathon 2025 at Adamson University.',
    },
    '/certifications': {
      title: 'Certifications | Joshua Salvacion',
      description:
        'View Joshua Salvacion’s IT Specialist Python and SAP Positioning the Autonomous Enterprise credentials, with original certificate PDF downloads.',
    },
    '/resume': {
      title: 'Resume | Joshua Salvacion',
      description:
        'View or download Joshua Escalicas Salvacion’s approved software engineering internship resume as a one-page PDF.',
    },
    '/contact': {
      title: 'Contact | Joshua Salvacion',
      description:
        'Contact Joshua Salvacion for software engineering internships and project conversations through email, GitHub or LinkedIn.',
    },
    '/404': {
      title: 'Page Not Found | Joshua Salvacion',
      description:
        'Return to Joshua Salvacion’s portfolio or explore the selected software engineering projects.',
    },
  }

export const achievements = filterPublishedRecognition(recognitionEntries).map(
  (entry) => ({
    type: entry.type,
    title: entry.title,
    date: entry.date,
    description: entry.summary,
    icon: entry.category === 'award' ? 'award' : 'code',
    photo: entry.photo,
    photoWidth: entry.photoWidth,
    photoHeight: entry.photoHeight,
    photoAlt: entry.photoAlt,
  }),
)
