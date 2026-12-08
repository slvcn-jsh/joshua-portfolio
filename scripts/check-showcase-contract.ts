import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import barionShowcase from '../src/content/generated/barion-showcase.json'
import {
  deriveBarionRevisions,
  formatBarionHistoricalCaptureClause,
  getBarionScreenshotByRole,
  type BarionShowcaseData,
} from '../src/content/barion-metadata'
import focusloopShowcase from '../src/content/generated/focusloop-showcase.json'
import {
  deriveFocusLoopRevisions,
  type FocusLoopShowcaseData,
} from '../src/content/focusloop-metadata'
import freshkeepShowcase from '../src/content/generated/freshkeep-showcase.json'
import {
  deriveFreshKeepRevisions,
  type FreshKeepShowcaseData,
} from '../src/content/freshkeep-metadata'
import pcosinaShowcase from '../src/content/generated/pcosina-showcase.json'
import {
  derivePcosinaRevisions,
  type PcosinaShowcaseData,
} from '../src/content/pcosina-metadata'
import resolveopsShowcase from '../src/content/generated/resolveops-showcase.json'
import {
  deriveResolveOpsRevisions,
  type ResolveOpsShowcaseData,
} from '../src/content/resolveops-metadata'
import procuraShowcase from '../src/content/generated/procura-showcase.json'
import {
  deriveProcuraRevisions,
  type ProcuraShowcaseData,
} from '../src/content/procura-metadata'
import { catalogProjectMeta } from '../src/content/catalog-meta'
import { projectIndex } from '../src/content/project-index'
import {
  showcaseContracts,
  type ProjectSlug,
} from '../src/content/showcase-contract'

const root = resolve(process.argv[2] ?? 'dist')
const publicRoot = resolve('public')

async function verifyRawAssetPair(urlPath: string, label: string) {
  assert(
    urlPath.startsWith('/'),
    `${label}: expected root-relative path, got ${urlPath}`,
  )
  const rel = urlPath.slice(1)
  const [pubBytes, distBytes] = await Promise.all([
    readFile(resolve(publicRoot, rel)),
    readFile(resolve(root, rel)),
  ])
  assert(pubBytes.length > 0, `${label}: empty public asset ${urlPath}`)
  assert.equal(
    distBytes.length,
    pubBytes.length,
    `${label}: output byte length drift for ${urlPath}`,
  )
  const pubSha = createHash('sha256').update(pubBytes).digest('hex')
  const distSha = createHash('sha256').update(distBytes).digest('hex')
  assert.equal(distSha, pubSha, `${label}: raw SHA-256 mismatch for ${urlPath}`)
  return rel
}

const indexSlugs = Object.keys(projectIndex).sort()
const contractSlugs = Object.keys(showcaseContracts).sort()
assert.deepEqual(
  contractSlugs,
  indexSlugs,
  'showcaseContracts keys must match projectIndex 1:1',
)

let verifiedAssets = 0
for (const slug of contractSlugs as ProjectSlug[]) {
  const contract = showcaseContracts[slug]
  const meta = catalogProjectMeta[slug]
  assert.equal(
    contract.signatureCapability,
    meta.signatureCapability,
    `${slug}: signatureCapability must derive from catalogProjectMeta`,
  )
  assert.equal(
    contract.experienceTypeLabel,
    meta.experienceTypeLabel,
    `${slug}: experienceTypeLabel must derive from catalogProjectMeta`,
  )
  assert.deepEqual(
    contract.experienceBadges,
    meta.experienceBadges,
    `${slug}: experienceBadges must derive from catalogProjectMeta`,
  )
  assert(
    contract.signatureCapability.length > 10,
    `${slug}: signatureCapability too short`,
  )
  assert(
    contract.engineeringHighlight.length > 15,
    `${slug}: engineeringHighlight too short`,
  )
  assert(contract.guidedSteps.length === 3, `${slug}: expected 3 guided steps`)
  assert(contract.limitations.length > 15, `${slug}: limitations required`)
  assert(
    contract.revisions.deploymentStatusNote.length > 15,
    `${slug}: deploymentStatusNote required`,
  )
  if (contract.revisions.observedDeployedRevision === null) {
    assert.equal(
      contract.revisions.observedDeployedAt,
      null,
      `${slug}: observedDeployedAt must be null when observedDeployedRevision is null`,
    )
  } else {
    assert(
      !/https?:\/\/|\.vercel\.app|\.onrender\.com|live 200 ok|same-origin|portfolio showcase/i.test(
        contract.revisions.observedDeployedRevision,
      ),
      `${slug}: observedDeployedRevision must not substitute hostnames, HTTP status, or channel descriptions: ${contract.revisions.observedDeployedRevision}`,
    )
  }

  if (!contract.sourcePublic) {
    assert(
      !contract.repositoryUrl,
      `${slug}: private-source project must not publish repositoryUrl`,
    )
  }

  const localRefs: string[] = []
  if (contract.avp.status === 'approved') {
    localRefs.push(contract.avp.src, contract.avp.poster)
    if (contract.avp.captions.vttSrc)
      localRefs.push(contract.avp.captions.vttSrc)
    if (contract.avp.captions.transcriptHref)
      localRefs.push(contract.avp.captions.transcriptHref)
    if (contract.avp.downloadHref) localRefs.push(contract.avp.downloadHref)
  } else {
    localRefs.push(contract.avp.poster)
  }

  if (contract.tryExperience.kind === 'external-launch') {
    if (contract.tryExperience.url) {
      assert(
        contract.tryExperience.url.startsWith('https://'),
        `${slug}: external launch URL must be HTTPS`,
      )
    }
  } else {
    if (contract.tryExperience.embedUrl?.startsWith('/'))
      localRefs.push(contract.tryExperience.embedUrl)
    if (contract.tryExperience.fullViewUrl?.startsWith('/'))
      localRefs.push(contract.tryExperience.fullViewUrl)
    if (contract.tryExperience.secondaryUrl?.startsWith('/'))
      localRefs.push(contract.tryExperience.secondaryUrl)
  }

  if (contract.evidenceRecordUrl) localRefs.push(contract.evidenceRecordUrl)

  for (const ref of new Set(localRefs)) {
    await verifyRawAssetPair(ref, `${slug} contract`)
    verifiedAssets++
  }
}

assert(
  showcaseContracts.procura.tryExperience.kind === 'external-launch' &&
    showcaseContracts.procura.tryExperience.resetSupported === false &&
    Boolean(showcaseContracts.procura.tryExperience.sharedDataWarning),
  'Procura must accurately disclose shared fictional data and unsupported public reset',
)
assert(
  showcaseContracts.resolveops.revisions.testedRevision !==
    showcaseContracts.resolveops.revisions.observedDeployedRevision,
  'ResolveOps must keep historical tested revision distinct from observed deployed revision',
)
assert.equal(
  showcaseContracts.barion.avp.status === 'approved' &&
    showcaseContracts.barion.avp.provenanceKind,
  'live-browser-capture-sequence',
  'Barion AVP must truthfully declare live-browser-capture-sequence provenance',
)
assert.equal(
  showcaseContracts.barion.revisions.observedDeployedRevision,
  null,
  'Barion observedDeployedRevision must remain null without verified live commit endpoint',
)
assert.equal(
  showcaseContracts.barion.tryExperience.kind === 'external-launch'
    ? showcaseContracts.barion.tryExperience.url
    : null,
  barionShowcase.demoUrl,
)
assert.equal(
  showcaseContracts.barion.repositoryUrl,
  barionShowcase.repositoryUrl,
)
assert.equal(projectIndex.barion.demoUrl, barionShowcase.demoUrl)
assert.equal(projectIndex.barion.repository, barionShowcase.repositoryUrl)
assert.equal(
  showcaseContracts.barion.revisions.testedRevision,
  barionShowcase.revisions.testedRevision.slice(0, 7),
)
assert(
  showcaseContracts.barion.revisions.mediaRevision?.startsWith(
    barionShowcase.revisions.mediaRevision.slice(0, 7),
  ),
  'Barion mediaRevision must derive from canonical mediaRevision',
)

// Distinct testedRevision vs mediaRevision attribution check (isolated synthetic object)
const distinctRev = deriveBarionRevisions({
  ...barionShowcase,
  revisions: {
    ...barionShowcase.revisions,
    testedRevision: '1111111111111111111111111111111111111111',
    testedDate: '2026-12-01',
    mediaRevision: '2222222222222222222222222222222222222222',
    mediaDate: '2026-12-07',
  },
})
assert.equal(distinctRev.testedRevision, '1111111')
assert(distinctRev.mediaRevision.startsWith('2222222'))
assert.equal(distinctRev.testedDate, '2026-12-01')
assert.equal(distinctRev.mediaDate, '2026-12-07')
assert(distinctRev.attributionNote.includes('2222222'))

// FreshKeep generated <-> runtime parity and privacy checks
assert.equal(showcaseContracts.freshkeep.sourcePublic, false)
assert.equal(showcaseContracts.freshkeep.repositoryUrl, undefined)
assert.equal(
  showcaseContracts.freshkeep.evidenceRecordUrl,
  freshkeepShowcase.evidenceSummary.url,
)
assert.equal(
  showcaseContracts.freshkeep.avp.status === 'approved' &&
    showcaseContracts.freshkeep.avp.provenanceKind,
  freshkeepShowcase.avp.provenanceKind,
)
assert.equal(
  showcaseContracts.freshkeep.avp.status === 'approved' &&
    showcaseContracts.freshkeep.avp.narrationKind,
  freshkeepShowcase.avp.narrationKind,
)
assert.equal(
  showcaseContracts.freshkeep.avp.status === 'approved' &&
    showcaseContracts.freshkeep.avp.durationLabel,
  freshkeepShowcase.avp.durationLabel,
)
assert.equal(
  showcaseContracts.freshkeep.tryExperience.kind === 'embedded-preview' &&
    showcaseContracts.freshkeep.tryExperience.embedUrl,
  freshkeepShowcase.demo.embedUrl,
)
assert.equal(
  showcaseContracts.freshkeep.revisions.testedRevision,
  freshkeepShowcase.revisions.testedRevision,
)
assert.equal(
  showcaseContracts.freshkeep.revisions.testedDate,
  freshkeepShowcase.revisions.testedDate,
)
assert.equal(
  showcaseContracts.freshkeep.revisions.observedDeployedRevision,
  null,
)
assert(
  showcaseContracts.freshkeep.revisions.mediaRevision?.includes(
    freshkeepShowcase.revisions.mediaRevision.slice(0, 7),
  ),
  'FreshKeep mediaRevision must derive from canonical mediaRevision',
)
export function assertAdoptedCardParity(
  index: typeof projectIndex,
  barionData: BarionShowcaseData,
  freshkeepData: FreshKeepShowcaseData,
  focusloopData: FocusLoopShowcaseData,
  pcosinaData: PcosinaShowcaseData,
  resolveopsData: ResolveOpsShowcaseData,
  procuraData: ProcuraShowcaseData,
) {
  assert.equal(
    index.barion.demoUrl,
    barionData.demoUrl,
    'projectIndex.barion.demoUrl must match generated barion-showcase.json',
  )
  assert.equal(
    index.barion.repository,
    barionData.repositoryUrl,
    'projectIndex.barion.repository must match generated barion-showcase.json',
  )
  const expectedBarionShots = [
    getBarionScreenshotByRole(barionData, 'home'),
    getBarionScreenshotByRole(barionData, 'source'),
  ]
  assert.equal(
    index.barion.screenshots.length,
    expectedBarionShots.length,
    'projectIndex.barion.screenshots count mismatch',
  )
  for (let i = 0; i < expectedBarionShots.length; i += 1) {
    const cardShot = index.barion.screenshots[i]
    const canonicalShot = expectedBarionShots[i]
    assert.deepEqual(
      {
        portfolioUrl: cardShot.src,
        width: cardShot.width,
        height: cardShot.height,
      },
      {
        portfolioUrl: canonicalShot.portfolioUrl,
        width: canonicalShot.width,
        height: canonicalShot.height,
      },
      `Barion card screenshot[${i}] must match generated projection`,
    )
    const expectedClause = formatBarionHistoricalCaptureClause(canonicalShot)
    assert(
      cardShot.caption.includes(expectedClause),
      `Barion card screenshot[${i}] caption must include canonical capture clause: ${expectedClause}`,
    )
  }

  assert.deepEqual(
    index.freshkeep.screenshots.map((s) => ({
      portfolioUrl: s.src,
      width: s.width,
      height: s.height,
    })),
    freshkeepData.screenshots.map((s) => ({
      portfolioUrl: s.portfolioUrl,
      width: s.width,
      height: s.height,
    })),
    'FreshKeep card screenshots must match generated projection',
  )

  assert.deepEqual(
    index.focusloop.screenshots.map((s) => ({
      portfolioUrl: s.src,
      width: s.width,
      height: s.height,
    })),
    focusloopData.screenshots.map((s) => ({
      portfolioUrl: s.portfolioUrl,
      width: s.width,
      height: s.height,
    })),
    'FocusLoop card screenshots must match generated projection',
  )

  assert.equal(
    index.pcosina.repository,
    pcosinaData.repositoryUrl,
    'projectIndex.pcosina.repository must match generated pcosina-showcase.json',
  )
  assert.deepEqual(
    index.pcosina.screenshots.map((s) => ({
      portfolioUrl: s.src,
      width: s.width,
      height: s.height,
    })),
    pcosinaData.screenshots.map((s) => ({
      portfolioUrl: s.portfolioUrl,
      width: s.width,
      height: s.height,
    })),
    'PCOSina card screenshots must match generated projection',
  )

  assert.equal(
    index.resolveops.demoUrl,
    resolveopsData.demoUrl,
    'projectIndex.resolveops.demoUrl must match generated resolveops-showcase.json',
  )
  assert.equal(
    (index.resolveops as { repository?: string }).repository,
    undefined,
    'projectIndex.resolveops.repository must remain undefined for private source',
  )
  assert.deepEqual(
    index.resolveops.screenshots.map((s) => ({
      portfolioUrl: s.src,
      width: s.width,
      height: s.height,
    })),
    resolveopsData.screenshots.map((s) => ({
      portfolioUrl: s.portfolioUrl,
      width: s.width,
      height: s.height,
    })),
    'ResolveOps card screenshots must match generated projection',
  )

  assert.equal(
    index.procura.demoUrl,
    procuraData.demoUrl,
    'projectIndex.procura.demoUrl must match generated procura-showcase.json',
  )
  assert.equal(
    (index.procura as { repository?: string }).repository,
    undefined,
    'projectIndex.procura.repository must remain undefined for private source',
  )
  assert.deepEqual(
    index.procura.screenshots.map((s) => ({
      portfolioUrl: s.src,
      width: s.width,
      height: s.height,
    })),
    procuraData.screenshots.map((s) => ({
      portfolioUrl: s.portfolioUrl,
      width: s.width,
      height: s.height,
    })),
    'Procura card screenshots must match generated projection',
  )
}

assertAdoptedCardParity(
  projectIndex,
  barionShowcase,
  freshkeepShowcase,
  focusloopShowcase,
  pcosinaShowcase as PcosinaShowcaseData,
  resolveopsShowcase,
  procuraShowcase as ProcuraShowcaseData,
)

// Positive-detection self-test: conflicting lightweight card fields must fail parity.
assert.throws(
  () =>
    assertAdoptedCardParity(
      {
        ...projectIndex,
        barion: { ...projectIndex.barion, demoUrl: 'https://stale.example' },
      },
      barionShowcase,
      freshkeepShowcase,
      focusloopShowcase,
      pcosinaShowcase as PcosinaShowcaseData,
      resolveopsShowcase,
      procuraShowcase as ProcuraShowcaseData,
    ),
  /demoUrl must match/,
  'Parity check failed to reject conflicting barion demoUrl',
)
assert.throws(
  () =>
    assertAdoptedCardParity(
      {
        ...projectIndex,
        barion: {
          ...projectIndex.barion,
          screenshots: [
            {
              ...projectIndex.barion.screenshots[0],
              caption: 'Historical local web preview (stale caption)',
            },
            projectIndex.barion.screenshots[1],
          ],
        },
      },
      barionShowcase,
      freshkeepShowcase,
      focusloopShowcase,
      pcosinaShowcase as PcosinaShowcaseData,
      resolveopsShowcase,
      procuraShowcase as ProcuraShowcaseData,
    ),
  /canonical capture clause/,
  'Parity check failed to reject conflicting barion capture caption',
)
assert.throws(
  () =>
    assertAdoptedCardParity(
      {
        ...projectIndex,
        freshkeep: {
          ...projectIndex.freshkeep,
          screenshots: [
            { ...projectIndex.freshkeep.screenshots[0], width: 999 },
            projectIndex.freshkeep.screenshots[1],
          ],
        },
      },
      barionShowcase,
      freshkeepShowcase,
      focusloopShowcase,
      pcosinaShowcase as PcosinaShowcaseData,
      resolveopsShowcase,
      procuraShowcase as ProcuraShowcaseData,
    ),
  /FreshKeep card screenshots must match/,
  'Parity check failed to reject conflicting freshkeep screenshot width',
)
assert.throws(
  () =>
    assertAdoptedCardParity(
      {
        ...projectIndex,
        focusloop: {
          ...projectIndex.focusloop,
          screenshots: [
            { ...projectIndex.focusloop.screenshots[0], height: 111 },
            projectIndex.focusloop.screenshots[1],
          ],
        },
      },
      barionShowcase,
      freshkeepShowcase,
      focusloopShowcase,
      pcosinaShowcase as PcosinaShowcaseData,
      resolveopsShowcase,
      procuraShowcase as ProcuraShowcaseData,
    ),
  /FocusLoop card screenshots must match/,
  'Parity check failed to reject conflicting focusloop screenshot height',
)
assert.throws(
  () =>
    assertAdoptedCardParity(
      {
        ...projectIndex,
        pcosina: {
          ...projectIndex.pcosina,
          screenshots: [
            { ...projectIndex.pcosina.screenshots[0], width: 640 },
            projectIndex.pcosina.screenshots[1],
          ],
        },
      },
      barionShowcase,
      freshkeepShowcase,
      focusloopShowcase,
      pcosinaShowcase as PcosinaShowcaseData,
      resolveopsShowcase,
      procuraShowcase as ProcuraShowcaseData,
    ),
  /PCOSina card screenshots must match/,
  'Parity check failed to reject conflicting pcosina screenshot width',
)
assert.throws(
  () =>
    assertAdoptedCardParity(
      {
        ...projectIndex,
        resolveops: {
          ...projectIndex.resolveops,
          screenshots: [
            { ...projectIndex.resolveops.screenshots[0], width: 999 },
            projectIndex.resolveops.screenshots[1],
          ],
        },
      },
      barionShowcase,
      freshkeepShowcase,
      focusloopShowcase,
      pcosinaShowcase as PcosinaShowcaseData,
      resolveopsShowcase,
      procuraShowcase as ProcuraShowcaseData,
    ),
  /ResolveOps card screenshots must match/,
  'Parity check failed to reject conflicting resolveops screenshot width',
)
assert.throws(
  () =>
    assertAdoptedCardParity(
      {
        ...projectIndex,
        procura: {
          ...projectIndex.procura,
          screenshots: [
            { ...projectIndex.procura.screenshots[0], width: 999 },
            projectIndex.procura.screenshots[1],
          ],
        },
      },
      barionShowcase,
      freshkeepShowcase,
      focusloopShowcase,
      pcosinaShowcase as PcosinaShowcaseData,
      resolveopsShowcase,
      procuraShowcase as ProcuraShowcaseData,
    ),
  /Procura card screenshots must match/,
  'Parity check failed to reject conflicting procura screenshot width',
)

// Isolated synthetic distinct testedRevision vs mediaRevision check for FreshKeep
const freshkeepDistinctRev = deriveFreshKeepRevisions({
  ...freshkeepShowcase,
  revisions: {
    ...freshkeepShowcase.revisions,
    testedRevision: '1111111111111111111111111111111111111111',
    testedDate: '2026-12-01',
    mediaRevision: '2222222222222222222222222222222222222222',
    mediaDate: '2026-12-07',
  },
})
assert.equal(freshkeepDistinctRev.testedRevision, '1111111')
assert(freshkeepDistinctRev.mediaRevision.includes('2222222'))
assert.equal(freshkeepDistinctRev.testedDate, '2026-12-01')
assert.equal(freshkeepDistinctRev.mediaDate, '2026-12-07')

// FocusLoop generated <-> runtime parity and visibility checks
assert.equal(showcaseContracts.focusloop.sourcePublic, true)
assert.equal(
  showcaseContracts.focusloop.repositoryUrl,
  focusloopShowcase.repositoryUrl,
)
assert.equal(projectIndex.focusloop.repository, focusloopShowcase.repositoryUrl)
assert.equal(
  showcaseContracts.focusloop.evidenceRecordUrl,
  focusloopShowcase.evidenceSummary.url,
)
assert.equal(
  showcaseContracts.focusloop.avp.status === 'approved' &&
    showcaseContracts.focusloop.avp.provenanceKind,
  focusloopShowcase.avp.provenanceKind,
)
assert.equal(
  showcaseContracts.focusloop.avp.status === 'approved' &&
    showcaseContracts.focusloop.avp.narrationKind,
  focusloopShowcase.avp.narrationKind,
)
assert.equal(
  showcaseContracts.focusloop.avp.status === 'approved' &&
    showcaseContracts.focusloop.avp.captions.transcriptHref,
  focusloopShowcase.avp.transcriptHref,
)
assert.equal(
  showcaseContracts.focusloop.avp.status === 'approved' &&
    showcaseContracts.focusloop.avp.captions.isVerbatimTranscript,
  true,
)
assert.equal(
  showcaseContracts.focusloop.tryExperience.kind === 'embedded-preview' &&
    showcaseContracts.focusloop.tryExperience.embedUrl,
  focusloopShowcase.demo.embedUrl,
)
assert.equal(
  showcaseContracts.focusloop.revisions.testedRevision,
  focusloopShowcase.revisions.testedRevision.slice(0, 7),
)
assert.equal(
  showcaseContracts.focusloop.revisions.testedDate,
  focusloopShowcase.revisions.testedDate,
)
assert.equal(
  showcaseContracts.focusloop.revisions.observedDeployedRevision,
  null,
)
assert(
  showcaseContracts.focusloop.revisions.mediaRevision?.includes(
    focusloopShowcase.revisions.mediaRevision.slice(0, 7),
  ),
  'FocusLoop mediaRevision must derive from canonical mediaRevision',
)

// Isolated synthetic distinct testedRevision vs mediaRevision check for FocusLoop
const focusloopDistinctRev = deriveFocusLoopRevisions({
  ...focusloopShowcase,
  revisions: {
    ...focusloopShowcase.revisions,
    testedRevision: '1111111111111111111111111111111111111111',
    testedDate: '2026-12-01',
    mediaRevision: '2222222222222222222222222222222222222222',
    mediaDate: '2026-12-07',
  },
})
assert.equal(focusloopDistinctRev.testedRevision, '1111111')
assert(focusloopDistinctRev.mediaRevision.includes('2222222'))
assert.equal(focusloopDistinctRev.testedDate, '2026-12-01')
assert.equal(focusloopDistinctRev.mediaDate, '2026-12-07')

// PCOSina generated <-> runtime parity and attribution checks
assert.equal(showcaseContracts.pcosina.sourcePublic, true)
assert.equal(
  showcaseContracts.pcosina.repositoryUrl,
  pcosinaShowcase.repositoryUrl,
)
assert.equal(
  showcaseContracts.pcosina.evidenceRecordUrl,
  pcosinaShowcase.evidenceSummary.url,
)
assert.equal(
  showcaseContracts.pcosina.avp.status === 'approved' &&
    showcaseContracts.pcosina.avp.captions.vttSrc,
  pcosinaShowcase.avp.vttSrc,
)
assert.equal(
  showcaseContracts.pcosina.avp.status === 'approved' &&
    showcaseContracts.pcosina.avp.captions.transcriptHref,
  pcosinaShowcase.avp.transcriptHref,
)
assert.equal(
  showcaseContracts.pcosina.avp.status === 'approved' &&
    showcaseContracts.pcosina.avp.captions.isVerbatimTranscript,
  true,
)
assert.equal(showcaseContracts.pcosina.revisions.observedDeployedRevision, null)
assert(
  showcaseContracts.pcosina.revisions.testedRevision?.startsWith(
    pcosinaShowcase.revisions.testedRevision.slice(0, 7),
  ),
)

const pcosinaDistinctRev = derivePcosinaRevisions({
  ...(pcosinaShowcase as PcosinaShowcaseData),
  revisions: {
    ...(pcosinaShowcase as PcosinaShowcaseData).revisions,
    testedRevision: '1111111111111111111111111111111111111111',
    testedDate: '2026-12-01',
    mediaRevision: '2222222222222222222222222222222222222222',
    mediaDate: '2026-12-07',
  },
})
assert(pcosinaDistinctRev.testedRevision.startsWith('1111111'))
assert.equal(
  pcosinaDistinctRev.mediaRevision,
  '2222222222222222222222222222222222222222',
)
assert.equal(pcosinaDistinctRev.testedDate, '2026-12-01')
assert.equal(pcosinaDistinctRev.mediaDate, '2026-12-07')

// P6-L01: PCOSina deploymentStatusNote must reflect configured vs. unconfigured preview origin.
const pcosinaUnsetRev = derivePcosinaRevisions(
  pcosinaShowcase as PcosinaShowcaseData,
  undefined,
)
assert(
  pcosinaUnsetRev.deploymentStatusNote.includes(
    'PCOSINA_PREVIEW_URL not configured',
  ) &&
    pcosinaUnsetRev.deploymentStatusNote.includes(
      'hosted live planning and swaps remain unverified',
    ),
  'Unconfigured PCOSina provenance note must explain unset origin and unverified hosted planning',
)
assert.equal(pcosinaUnsetRev.observedDeployedRevision, null)

const pcosinaConfiguredRev = derivePcosinaRevisions(
  pcosinaShowcase as PcosinaShowcaseData,
  {
    embed: 'https://pcosina.joshuasalvacion.dev/?demo=1&embed=1',
    fullView: 'https://pcosina.joshuasalvacion.dev/?demo=1',
  },
)
assert(
  pcosinaConfiguredRev.deploymentStatusNote.includes(
    'https://pcosina.joshuasalvacion.dev',
  ) &&
    !/\bunset\b|not configured/i.test(
      pcosinaConfiguredRev.deploymentStatusNote,
    ) &&
    pcosinaConfiguredRev.deploymentStatusNote.includes(
      'hosted live planning and swaps remain unverified',
    ),
  `Configured PCOSina provenance note must not claim origin is unset: ${pcosinaConfiguredRev.deploymentStatusNote}`,
)
assert.equal(pcosinaConfiguredRev.observedDeployedRevision, null)

// ResolveOps generated <-> runtime parity and privacy checks
assert.equal(showcaseContracts.resolveops.sourcePublic, false)
assert.equal(showcaseContracts.resolveops.repositoryUrl, undefined)
assert.equal(
  showcaseContracts.resolveops.evidenceRecordUrl,
  resolveopsShowcase.evidenceSummary.url,
)
assert.equal(
  showcaseContracts.resolveops.avp.status === 'approved' &&
    showcaseContracts.resolveops.avp.captions.vttSrc,
  resolveopsShowcase.avp.vttSrc,
)
assert.equal(
  showcaseContracts.resolveops.avp.status === 'approved' &&
    showcaseContracts.resolveops.avp.captions.transcriptHref,
  resolveopsShowcase.avp.transcriptHref,
)
assert.equal(
  showcaseContracts.resolveops.avp.status === 'approved' &&
    showcaseContracts.resolveops.avp.captions.isVerbatimTranscript,
  true,
)
assert.equal(
  showcaseContracts.resolveops.tryExperience.kind === 'external-launch' &&
    showcaseContracts.resolveops.tryExperience.resetSupported,
  resolveopsShowcase.demo.resetSupported,
)
assert(
  showcaseContracts.resolveops.revisions.testedRevision?.includes(
    resolveopsShowcase.revisions.testedRevision.slice(0, 7),
  ),
)
assert(
  showcaseContracts.resolveops.revisions.mediaRevision?.includes(
    resolveopsShowcase.packageSource.baselineRevision.slice(0, 7),
  ),
)

const resolveopsDistinctRev = deriveResolveOpsRevisions({
  ...resolveopsShowcase,
  revisions: {
    ...resolveopsShowcase.revisions,
    testedRevision: '1111111111111111111111111111111111111111',
    testedDate: '2026-12-01',
    mediaRevision: '2222222222222222222222222222222222222222',
    mediaDate: '2026-12-09',
  },
})
assert(resolveopsDistinctRev.testedRevision.startsWith('1111111'))
assert(resolveopsDistinctRev.mediaRevision.startsWith('2222222'))
assert.equal(resolveopsDistinctRev.testedDate, '2026-12-01')
assert.equal(resolveopsDistinctRev.mediaDate, '2026-12-09')

// Procura generated <-> runtime parity and privacy checks
assert.equal(showcaseContracts.procura.sourcePublic, false)
assert.equal(showcaseContracts.procura.repositoryUrl, undefined)
assert.equal(
  showcaseContracts.procura.evidenceRecordUrl,
  procuraShowcase.evidenceSummary.url,
)
assert.equal(
  showcaseContracts.procura.avp.status === 'approved' &&
    showcaseContracts.procura.avp.captions.vttSrc,
  procuraShowcase.avp.vttSrc,
)
assert.equal(
  showcaseContracts.procura.avp.status === 'approved' &&
    showcaseContracts.procura.avp.captions.transcriptHref,
  procuraShowcase.avp.transcriptHref,
)
assert.equal(
  showcaseContracts.procura.avp.status === 'approved' &&
    showcaseContracts.procura.avp.captions.isVerbatimTranscript,
  true,
)
assert.equal(
  showcaseContracts.procura.tryExperience.kind === 'external-launch' &&
    showcaseContracts.procura.tryExperience.resetSupported,
  false,
)
assert.equal(showcaseContracts.procura.revisions.observedDeployedRevision, null)
assert.equal(showcaseContracts.procura.revisions.observedDeployedAt, null)

const procuraDistinctRev = deriveProcuraRevisions({
  ...(procuraShowcase as ProcuraShowcaseData),
  revisions: {
    ...(procuraShowcase as ProcuraShowcaseData).revisions,
    packagingBaseline: '1111111111111111111111111111111111111111',
    testedDate: '2026-12-01',
    mediaDate: '2026-12-09',
  },
})
assert(procuraDistinctRev.testedRevision.startsWith('1111111'))
assert(procuraDistinctRev.mediaRevision.includes('2026-12-09'))
assert.equal(procuraDistinctRev.testedDate, '2026-12-01')
assert.equal(procuraDistinctRev.mediaDate, '2026-12-09')

console.log(
  `PASS: showcase contract validated across ${contractSlugs.length} projects, ${verifiedAssets} raw output-byte asset pairs (public <-> dist exact SHA-256), and lightweight card parity (including negative conflict fixtures).`,
)
