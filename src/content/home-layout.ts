import { projectIndex, type ProjectSummary } from './project-index'

export type HomeShowcaseConfig = {
  flagship: keyof typeof projectIndex
  supporting: readonly [keyof typeof projectIndex, keyof typeof projectIndex]
  compact: readonly [
    keyof typeof projectIndex,
    keyof typeof projectIndex,
    keyof typeof projectIndex,
  ]
}

export const homeShowcaseConfig: HomeShowcaseConfig = {
  flagship: 'pcosina',
  supporting: ['barion', 'procura'],
  compact: ['focusloop', 'freshkeep', 'resolveops'],
}

export type ResolvedHomeShowcase = {
  flagship: ProjectSummary
  supporting: [ProjectSummary, ProjectSummary]
  compact: [ProjectSummary, ProjectSummary, ProjectSummary]
  all: ProjectSummary[]
}

/**
 * Resolve the static 1+2+3 homepage showcase tiers from configuration while
 * enforcing uniqueness and complete coverage of all six registered projects.
 */
export function resolveHomeShowcase(
  config: HomeShowcaseConfig = homeShowcaseConfig,
  projects: Record<string, ProjectSummary> = projectIndex,
): ResolvedHomeShowcase {
  const orderedSlugs: string[] = [
    config.flagship,
    ...config.supporting,
    ...config.compact,
  ]
  const uniqueSlugs = new Set(orderedSlugs)
  const expectedSlugs = Object.keys(projects)

  if (
    uniqueSlugs.size !== orderedSlugs.length ||
    orderedSlugs.length !== expectedSlugs.length ||
    expectedSlugs.some((slug) => !uniqueSlugs.has(slug))
  ) {
    throw new Error(
      'Home showcase configuration must reference each project slug exactly once.',
    )
  }

  const getProject = (slug: string): ProjectSummary => {
    const project = projects[slug]
    if (!project) {
      throw new Error(`Unknown home showcase project slug: ${slug}`)
    }
    return project
  }

  const flagship = getProject(config.flagship)
  const supporting: [ProjectSummary, ProjectSummary] = [
    getProject(config.supporting[0]),
    getProject(config.supporting[1]),
  ]
  const compact: [ProjectSummary, ProjectSummary, ProjectSummary] = [
    getProject(config.compact[0]),
    getProject(config.compact[1]),
    getProject(config.compact[2]),
  ]

  return {
    flagship,
    supporting,
    compact,
    all: [flagship, ...supporting, ...compact],
  }
}
