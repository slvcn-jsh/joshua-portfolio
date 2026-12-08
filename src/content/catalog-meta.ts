export type CatalogProjectMeta = {
  slug:
    'pcosina' | 'barion' | 'procura' | 'resolveops' | 'focusloop' | 'freshkeep'
  signatureCapability: string
  experienceTypeLabel: string
  experienceBadges: readonly string[]
}

export const catalogProjectMeta: Record<
  CatalogProjectMeta['slug'],
  CatalogProjectMeta
> = {
  pcosina: {
    slug: 'pcosina',
    signatureCapability:
      'Pantry-aware constraint solving with budget and nutritional bounds',
    experienceTypeLabel: 'Mobile companion',
    experienceBadges: ['AVP', 'Mobile companion'],
  },
  barion: {
    slug: 'barion',
    signatureCapability:
      'Local-first TS-FSRS spaced repetition with source-linked citations',
    experienceTypeLabel: 'Live web application',
    experienceBadges: ['AVP', 'Live web app'],
  },
  procura: {
    slug: 'procura',
    signatureCapability:
      'Server-enforced request-to-audit ledger in one transaction',
    experienceTypeLabel: 'Live web demonstration',
    experienceBadges: ['AVP', 'Live demo', 'Shared sandbox'],
  },
  resolveops: {
    slug: 'resolveops',
    signatureCapability:
      'Role-scoped ticket lifecycle inside two-hour visitor workspaces',
    experienceTypeLabel: 'Live web demonstration',
    experienceBadges: ['AVP', 'Live demo', 'Isolated workspace'],
  },
  focusloop: {
    slug: 'focusloop',
    signatureCapability:
      'Voluntary intention, timed focus session and explicit outcome logging',
    experienceTypeLabel: 'Browser simulation',
    experienceBadges: ['AVP', 'Browser simulation'],
  },
  freshkeep: {
    slug: 'freshkeep',
    signatureCapability:
      'Per-batch Room inventory with explicit units and recorded dates',
    experienceTypeLabel: 'Browser prototype',
    experienceBadges: ['AVP', 'Mobile preview'],
  },
}
