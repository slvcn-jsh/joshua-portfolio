export type TeaserSlug =
  'pcosina' | 'barion' | 'procura' | 'resolveops' | 'focusloop' | 'freshkeep'

let activeTeaserStopper: (() => void) | null = null

export function setActiveTeaserStopper(stopper: (() => void) | null) {
  activeTeaserStopper = stopper
}

export function clearActiveTeaserStopper(stopper: () => void) {
  if (activeTeaserStopper === stopper) {
    activeTeaserStopper = null
  }
}

export function stopAllTeasers() {
  if (activeTeaserStopper) {
    const stop = activeTeaserStopper
    activeTeaserStopper = null
    stop()
  }
}

export type ShowcaseTeaserMeta = {
  slug: TeaserSlug
  name: string
  poster480: string
  poster800: string
  videoSrc: string
  width: number
  height: number
  durationLabel: string
  badgeLabel: string
  isHistorical: boolean
  posterAlt: string
  actionDescription: string
}

export const showcaseTeasers: Record<TeaserSlug, ShowcaseTeaserMeta> = {
  pcosina: {
    slug: 'pcosina',
    name: 'PCOSina',
    poster480: '/images/showcase-teasers/pcosina/poster-480.webp',
    poster800: '/images/showcase-teasers/pcosina/poster-800.webp',
    videoSrc: '/images/showcase-teasers/pcosina/teaser.mp4',
    width: 1280,
    height: 720,
    durationLabel: '7.5s',
    badgeLabel: 'Historical preview · 7.5s',
    isHistorical: true,
    posterAlt:
      'Historical PCOSina Android screens checking pantry quantities and remaining weekly grocery items',
    actionDescription:
      'Silent 7.5-second preview from historical PCOSina Android screens: checking pantry ingredient quantities and grocery progress.',
  },
  barion: {
    slug: 'barion',
    name: 'Barion',
    poster480: '/images/showcase-teasers/barion/poster-480.webp',
    poster800: '/images/showcase-teasers/barion/poster-800.webp',
    videoSrc: '/images/showcase-teasers/barion/teaser.mp4',
    width: 1280,
    height: 720,
    durationLabel: '7s',
    badgeLabel: 'Preview · 7s',
    isHistorical: false,
    posterAlt:
      'Barion active recall review card showing revealed answer, source citation excerpt, and TS-FSRS interval controls',
    actionDescription:
      'Silent 7-second preview: Barion active recall flashcard transitioning to revealed answer, source citation excerpt, and TS-FSRS interval buttons.',
  },
  procura: {
    slug: 'procura',
    name: 'Procura',
    poster480: '/images/showcase-teasers/procura/poster-480.webp',
    poster800: '/images/showcase-teasers/procura/poster-800.webp',
    videoSrc: '/images/showcase-teasers/procura/teaser.mp4',
    width: 1280,
    height: 720,
    durationLabel: '7.5s',
    badgeLabel: 'Preview · 7.5s',
    isHistorical: false,
    posterAlt:
      'Procura manager approval modal displaying a fictional purchase request and decision review note',
    actionDescription:
      'Silent 7.5-second preview: Procura employee purchase request transitioning to manager approval decision modal with review note.',
  },
  resolveops: {
    slug: 'resolveops',
    name: 'ResolveOps',
    poster480: '/images/showcase-teasers/resolveops/poster-480.webp',
    poster800: '/images/showcase-teasers/resolveops/poster-800.webp',
    videoSrc: '/images/showcase-teasers/resolveops/teaser.mp4',
    width: 1280,
    height: 720,
    durationLabel: '7.5s',
    badgeLabel: 'Preview · 7.5s',
    isHistorical: false,
    posterAlt:
      'ResolveOps support agent ticket view showing SLA commitment status, resolution summary, and activity record',
    actionDescription:
      'Silent 7.5-second preview: ResolveOps support agent queue dashboard transitioning to ticket assignment and resolution summary.',
  },
  focusloop: {
    slug: 'focusloop',
    name: 'FocusLoop',
    poster480: '/images/showcase-teasers/focusloop/poster-480.webp',
    poster800: '/images/showcase-teasers/focusloop/poster-800.webp',
    videoSrc: '/images/showcase-teasers/focusloop/teaser.mp4',
    width: 1280,
    height: 720,
    durationLabel: '7.5s',
    badgeLabel: 'Preview · 7.5s',
    isHistorical: false,
    posterAlt:
      'FocusLoop active timed focus session screen with app-owned timer, pause, extend, and finish controls',
    actionDescription:
      'Silent 7.5-second preview: FocusLoop intention editor transitioning to active timed focus session screen.',
  },
  freshkeep: {
    slug: 'freshkeep',
    name: 'FreshKeep',
    poster480: '/images/showcase-teasers/freshkeep/poster-480.webp',
    poster800: '/images/showcase-teasers/freshkeep/poster-800.webp',
    videoSrc: '/images/showcase-teasers/freshkeep/teaser.mp4',
    width: 1280,
    height: 720,
    durationLabel: '7.5s',
    badgeLabel: 'Preview · 7.5s',
    isHistorical: false,
    posterAlt:
      'FreshKeep product details screen showing separate piece and pack inventory batches with recorded dates',
    actionDescription:
      'Silent 7.5-second preview: FreshKeep food entry details transitioning to separate inventory batches with explicit units and dates.',
  },
}
