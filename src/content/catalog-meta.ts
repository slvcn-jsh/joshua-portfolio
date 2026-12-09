import { configuredPcosinaPreview } from './pcosina-preview.ts'

export type CatalogProjectMeta = {
  slug:
    'pcosina' | 'barion' | 'procura' | 'resolveops' | 'focusloop' | 'freshkeep'
  signatureCapability: string
  experienceTypeLabel: string
  experienceBadges: readonly string[]
}

const pcosinaPreview = configuredPcosinaPreview()

export const catalogProjectMeta: Record<
  CatalogProjectMeta['slug'],
  CatalogProjectMeta
> = {
  pcosina: {
    slug: 'pcosina',
    signatureCapability:
      'Pantry-aware constraint solving with budget and nutritional bounds',
    experienceTypeLabel: pcosinaPreview
      ? 'Interactive preview'
      : 'Video walkthrough · Saved captures',
    experienceBadges: pcosinaPreview
      ? ['Video walkthrough', 'Interactive preview']
      : ['Video walkthrough', 'Saved captures'],
  },
  barion: {
    slug: 'barion',
    signatureCapability:
      'Local-first TS-FSRS spaced repetition with source-linked citations',
    experienceTypeLabel: 'Live web application',
    experienceBadges: ['Video walkthrough', 'Live web app'],
  },
  procura: {
    slug: 'procura',
    signatureCapability:
      'Server-enforced request-to-audit ledger in one transaction',
    experienceTypeLabel: 'Live web demonstration',
    experienceBadges: ['Video walkthrough', 'Live demo', 'Shared sandbox'],
  },
  resolveops: {
    slug: 'resolveops',
    signatureCapability:
      'Role-scoped ticket lifecycle inside two-hour visitor workspaces',
    experienceTypeLabel: 'Live web demonstration',
    experienceBadges: ['Video walkthrough', 'Live demo', 'Isolated workspace'],
  },
  focusloop: {
    slug: 'focusloop',
    signatureCapability:
      'Voluntary intention, timed focus session and explicit outcome logging',
    experienceTypeLabel: 'Browser simulation',
    experienceBadges: ['Video walkthrough', 'Browser simulation'],
  },
  freshkeep: {
    slug: 'freshkeep',
    signatureCapability:
      'Per-batch Room inventory with explicit units and recorded dates',
    experienceTypeLabel: 'Browser prototype',
    experienceBadges: ['Video walkthrough', 'Mobile preview'],
  },
}
