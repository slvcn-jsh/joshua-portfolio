export type RecognitionCategory = 'award' | 'participation'

export type RecognitionEntry = {
  id: string
  category: RecognitionCategory
  title: string
  type: string
  date: string
  venue: string
  summary: string
  photo: string
  photoWidth: number
  photoHeight: number
  photoAlt: string
  photoCaption: string
  published: boolean
  featuredOnHome: boolean
}

/**
 * Production recognition ledger. Any pending or unverified competition
 * recognition remains gated (`published: false`) and unpublished until
 * authoritative owner approval and verification are recorded.
 */
export const recognitionEntries: readonly RecognitionEntry[] = [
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
