export type RecognitionCategory = 'award' | 'participation'

export type RecognitionSecondaryPhoto = {
  photo: string
  srcSet?: string
  width: number
  height: number
  alt: string
  caption: string
  label?: string
}

export type RecognitionEntry = {
  id: string
  category: RecognitionCategory
  title: string
  homeTitle?: string
  homeSubtitle?: string
  type: string
  date: string
  venue: string
  recipient?: string
  citation?: string
  summary: string
  eventFacts?: readonly string[]
  projectSlug?: string
  projectLabel?: string
  officialEventUrl?: string
  officialEventLabel?: string
  certificateNote?: string
  photo: string
  photoSrcSet?: string
  photoWidth: number
  photoHeight: number
  photoAlt: string
  photoCaption: string
  secondaryPhotos?: readonly RecognitionSecondaryPhoto[]
  published: boolean
  featuredOnHome: boolean
}

/**
 * Production recognition ledger. Competitive placements live here rather than in
 * professional Certifications, and any unverified statistics (such as uncorroborated
 * competition denominators or percentiles) remain excluded by `recognition-gate.mjs`.
 */
export const recognitionEntries: readonly RecognitionEntry[] = [
  {
    id: 'cs-expo-2026',
    category: 'award',
    title: 'Best Poster — 3rd Place, FEU Tech CS Expo 2026: NEOSTALGIA',
    homeTitle: 'Best Poster — 3rd Place · CS Expo 2026',
    homeSubtitle: 'Team Quadrant (PCOSina) · November 12, 2026',
    type: 'Best Poster — 3rd Place',
    date: 'November 12, 2026',
    venue: 'FEU Institute of Technology · Team Quadrant · PCOSina',
    recipient: 'Team Quadrant',
    citation:
      'For outstanding creativity and visual excellence in the presentation of the thesis study.',
    summary:
      'Awarded to Team Quadrant for presenting the PCOSina capstone study at FEU Institute of Technology’s annual four-day Computer Science showcase, where teams presented booth demos, research posters, and thesis defenses before faculty and industry panelists.',
    eventFacts: [
      '90+ capstone projects',
      '20+ industry panelists',
      '4-day CS showcase',
    ],
    projectSlug: 'pcosina',
    projectLabel: 'PCOSina case study',
    officialEventUrl: 'https://fit-cs-expo.vercel.app/',
    officialEventLabel: 'Official CS Expo 2026 website',
    photo: 'cs-expo-2026-quadrant-cover',
    photoSrcSet:
      '/images/events/cs-expo-2026-quadrant-cover-480.webp 480w, /images/events/cs-expo-2026-quadrant-cover-960.webp 960w, /images/events/cs-expo-2026-quadrant-cover.webp 1440w',
    photoWidth: 1440,
    photoHeight: 810,
    photoAlt:
      'Team Quadrant members standing beside the PCOSina research poster easel on display at FEU Tech CS Expo 2026.',
    photoCaption:
      'Team Quadrant with the PCOSina thesis poster at FEU Tech CS Expo 2026: NEOSTALGIA (November 12, 2026).',
    secondaryPhotos: [
      {
        photo: 'cs-expo-2026-quadrant-poster',
        srcSet:
          '/images/events/cs-expo-2026-quadrant-poster-480.webp 480w, /images/events/cs-expo-2026-quadrant-poster.webp 960w',
        width: 960,
        height: 1707,
        alt: 'Team Quadrant members posing around the PCOSina capstone poster stand while showing the mobile prototype at CS Expo 2026.',
        caption:
          'Team Quadrant showcasing the PCOSina research poster and mobile companion during FEU Tech CS Expo 2026.',
        label: 'View poster photo',
      },
      {
        photo: 'cs-expo-2026-quadrant-certificate',
        srcSet:
          '/images/events/cs-expo-2026-quadrant-certificate-480.webp 480w, /images/events/cs-expo-2026-quadrant-certificate-960.webp 960w, /images/events/cs-expo-2026-quadrant-certificate.webp 1448w',
        width: 1448,
        height: 1086,
        alt: 'Certificate of Achievement awarding Best Poster — 3rd Place to Team Quadrant at FEU Tech CS Expo 2026: NEOSTALGIA (November 12, 2026).',
        caption:
          'Best Poster — 3rd Place certificate for Team Quadrant at FEU Tech CS Expo 2026 (November 12, 2026; typo corrected from “3ND” to “3RD”).',
        label: 'View certificate',
      },
    ],
    published: true,
    featuredOnHome: true,
  },
  {
    id: 'feu-design-thinking-2025',
    category: 'award',
    title: 'FEU Tech Design Thinking Summit and ITAM Design Jam',
    type: 'Champion',
    date: 'March 22, 2025',
    venue: 'FEU Institute of Technology',
    summary:
      'Championship recognition at FEU Institute of Technology’s design thinking event.',
    photo: 'design-thinking-champion',
    photoWidth: 1600,
    photoHeight: 1200,
    photoAlt:
      'Group photo at the FEU Tech Design Thinking Summit and ITAM Design Jam championship event.',
    photoCaption:
      'FEU Tech Design Thinking Summit and ITAM Design Jam · Champion · March 22, 2025. Photo from my event collection.',
    published: true,
    featuredOnHome: true,
  },
  {
    id: 'up-manila-hackathon-2025',
    category: 'participation',
    title: 'HACKathon 2025 — Tech Summit, UP Manila',
    type: 'Participation',
    date: 'May 10, 2025',
    venue: 'University of the Philippines Manila',
    summary:
      'Student hackathon focused on solutions aligned with selected United Nations Sustainable Development Goals.',
    photo: 'up-computer-science-hackathon',
    photoWidth: 1200,
    photoHeight: 1600,
    photoAlt:
      'Participants together at computer workstations during the UP Computer Science hackathon.',
    photoCaption:
      'HACKathon 2025 — Tech Summit, UP Manila · Participation · May 10, 2025. Photo from my event collection.',
    published: true,
    featuredOnHome: false,
  },
  {
    id: 'base-build-adamson-2025',
    category: 'participation',
    title: 'BASE BUILD Global Buildathon 2025 — Adamson University',
    type: 'Participation',
    date: 'May 2, 2025',
    venue: 'Adamson University',
    summary:
      'Buildathon and hands-on workshop covering Base, Solidity, smart contracts and decentralized applications.',
    photo: 'base-build-adamson',
    photoWidth: 1600,
    photoHeight: 1200,
    photoAlt:
      'Group photo in a classroom at the BASE BUILD Global Buildathon at Adamson University.',
    photoCaption:
      'BASE BUILD Global Buildathon 2025 — Adamson University · Participation · May 2, 2025. Photo from my event collection.',
    published: true,
    featuredOnHome: false,
  },
]

export function filterPublishedRecognition(
  entries: readonly RecognitionEntry[],
): RecognitionEntry[] {
  return entries.filter((entry) => entry.published)
}

export function getHomeRecognition(): RecognitionEntry[] {
  return filterPublishedRecognition(recognitionEntries).filter(
    (entry) => entry.featuredOnHome,
  )
}

export function getPublishedAwards(): RecognitionEntry[] {
  return filterPublishedRecognition(recognitionEntries).filter(
    (entry) => entry.category === 'award',
  )
}

export function getPublishedParticipation(): RecognitionEntry[] {
  return filterPublishedRecognition(recognitionEntries).filter(
    (entry) => entry.category === 'participation',
  )
}
