import assert from 'node:assert/strict'
import { readFile, realpath, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { mountFreshKeepHtml } from '../mount-freshkeep.mjs'
import {
  applyStagedWritesWithRollback,
  assertCanonicalJsonSerialization,
  assertExactKeys,
  assertSafeRelativePath,
  DATE_ONLY_RE,
  GIT_SHA_RE,
  ISO_TIME_RE,
  readIfExists,
  resolveSafeDestinationWithin,
  resolveSafeWithin,
  serializeDeterministicJson,
  SHA256_RE,
  sha256Hex,
  validateTextEncoding,
  walkRegularPackageFiles,
} from './showcase-package-common.mjs'

export { serializeDeterministicJson, sha256Hex }

export const FRESHKEEP_ROLE_MAPPINGS = Object.freeze({
  page: {
    sourcePath: 'index.html',
    portfolioPath: 'public/demos/freshkeep/index.html',
    publicUrl: '/demos/freshkeep/index.html',
    encoding: 'utf8-lf',
    transform: 'freshkeep-html-mount-v1',
  },
  demo: {
    sourcePath: 'demo.html',
    portfolioPath: 'public/demos/freshkeep/demo.html',
    publicUrl: '/demos/freshkeep/demo.html',
    encoding: 'utf8-lf',
    transform: 'freshkeep-html-mount-v1',
  },
  transcript: {
    sourcePath: 'transcript.html',
    portfolioPath: 'public/demos/freshkeep/transcript.html',
    publicUrl: '/demos/freshkeep/transcript.html',
    encoding: 'utf8-lf',
    transform: 'freshkeep-html-mount-v1',
  },
  'demo-stylesheet': {
    sourcePath: 'demo.css',
    portfolioPath: 'public/demos/freshkeep/demo.css',
    publicUrl: '/demos/freshkeep/demo.css',
    encoding: 'utf8-lf',
    transform: 'none',
  },
  'showcase-stylesheet': {
    sourcePath: 'showcase.css',
    portfolioPath: 'public/demos/freshkeep/showcase.css',
    publicUrl: '/demos/freshkeep/showcase.css',
    encoding: 'utf8-lf',
    transform: 'none',
  },
  'demo-module': {
    sourcePath: 'demo.mjs',
    portfolioPath: 'public/demos/freshkeep/demo.mjs',
    publicUrl: '/demos/freshkeep/demo.mjs',
    encoding: 'utf8-lf',
    transform: 'none',
  },
  'model-module': {
    sourcePath: 'model.mjs',
    portfolioPath: 'public/demos/freshkeep/model.mjs',
    publicUrl: '/demos/freshkeep/model.mjs',
    encoding: 'utf8-lf',
    transform: 'none',
  },
  'release-module': {
    sourcePath: 'release.mjs',
    portfolioPath: 'public/demos/freshkeep/release.mjs',
    publicUrl: '/demos/freshkeep/release.mjs',
    encoding: 'utf8-lf',
    transform: 'none',
  },
  'showcase-module': {
    sourcePath: 'showcase.mjs',
    portfolioPath: 'public/demos/freshkeep/showcase.mjs',
    publicUrl: '/demos/freshkeep/showcase.mjs',
    encoding: 'utf8-lf',
    transform: 'none',
  },
  compatibility: {
    sourcePath: 'showcase.json',
    portfolioPath: 'public/demos/freshkeep/showcase.json',
    publicUrl: '/demos/freshkeep/showcase.json',
    encoding: 'utf8-lf',
    transform: 'none',
  },
  avp: {
    sourcePath: 'media/freshkeep-walkthrough.mp4',
    portfolioPath: 'public/demos/freshkeep/media/freshkeep-walkthrough.mp4',
    publicUrl: '/demos/freshkeep/media/freshkeep-walkthrough.mp4',
    encoding: 'binary',
    transform: 'none',
  },
  poster: {
    sourcePath: 'media/poster.jpg',
    portfolioPath: 'public/demos/freshkeep/media/poster.jpg',
    publicUrl: '/demos/freshkeep/media/poster.jpg',
    encoding: 'binary',
    transform: 'none',
  },
  captions: {
    sourcePath: 'media/walkthrough.vtt',
    portfolioPath: 'public/demos/freshkeep/media/walkthrough.vtt',
    publicUrl: '/demos/freshkeep/media/walkthrough.vtt',
    encoding: 'utf8-lf',
    transform: 'none',
  },
  metadata: {
    sourcePath: 'media/metadata.json',
    portfolioPath: 'public/demos/freshkeep/media/metadata.json',
    publicUrl: '/demos/freshkeep/media/metadata.json',
    encoding: 'utf8-lf',
    transform: 'none',
  },
  'screenshot-inventory': {
    sourcePath: 'captures/freshkeep-inventory.webp',
    portfolioPath: 'public/images/projects/freshkeep-inventory.webp',
    publicUrl: '/images/projects/freshkeep-inventory.webp',
    encoding: 'binary',
    transform: 'none',
  },
  'screenshot-batches': {
    sourcePath: 'captures/freshkeep-batches.webp',
    portfolioPath: 'public/images/projects/freshkeep-batches.webp',
    publicUrl: '/images/projects/freshkeep-batches.webp',
    encoding: 'binary',
    transform: 'none',
  },
  verification: {
    sourcePath: 'evidence/verification.json',
    portfolioPath: 'public/evidence/freshkeep-verification.json',
    publicUrl: '/evidence/freshkeep-verification.json',
    encoding: 'utf8-lf',
    transform: 'none',
  },
})

export const BOOTSTRAP_FRESHKEEP_TARGET_HASHES = Object.freeze({
  'public/demos/freshkeep/index.html': [
    'a52323fbb386917244f5e31d65edb5c98d8a4e69b6395c373fb12407aaf422cf',
  ],
  'public/demos/freshkeep/demo.html': [
    'b9d4200feb091a81627a72958d5b7ddf755ac3f4ed47f007bb5f42e097c905c8',
  ],
  'public/demos/freshkeep/transcript.html': [
    '63cf5fade3093174c8a370a2047b3d0d5a78b4dddef5a38eed429304567f82e7',
  ],
  'public/demos/freshkeep/demo.css': [
    '5ece622a0580f8a8edd645511bbf68693fbe20b3a627a663e8ca164464c753cd',
  ],
  'public/demos/freshkeep/showcase.css': [
    '835bc3a59058a3fd2dfd79a7f3be897d194808702609a2c07bb8702b9cadc3cb',
  ],
  'public/demos/freshkeep/demo.mjs': [
    '7fef4487c3e3130c1c52f91004f7887098ffbf5a7411087f3eeb50766dd4c037',
  ],
  'public/demos/freshkeep/model.mjs': [
    '9bcb14aee18857313543cc53ddbe739274a6227c368b870bf98ccf17a99e6ee8',
  ],
  'public/demos/freshkeep/release.mjs': [
    '60ae24d1b145e40074b718fb9ec54914b6e13f5face3d897902556bab5031edc',
  ],
  'public/demos/freshkeep/showcase.mjs': [
    'f6f1d3e5d9f16a9f79f8acd3d2a257003480763c5571ed41a9e01d373f5bf4bf',
  ],
  'public/demos/freshkeep/showcase.json': [
    '9c71572591abd90418ed0096dee49635d6c3adb3888bdc1818b008e4af096b87',
  ],
  'public/demos/freshkeep/media/freshkeep-walkthrough.mp4': [
    '89412971aa308f7bf7a3552e2a28b632f426a5d7a3cc0cb86ab0840a77b6eaa0',
  ],
  'public/demos/freshkeep/media/poster.jpg': [
    '1c57fe238a7baa8d51801a589381650f0e3d74ef067c2d5d5bd9bd87348f9116',
  ],
  'public/demos/freshkeep/media/walkthrough.vtt': [
    '23af30909050b1624a04a3ad648b36276bf1c22629bc52897087cb6e4323b592',
  ],
  'public/demos/freshkeep/media/metadata.json': [
    'cebd80468de71623234a86043941f3c350d8939d410d4e24c7506393666955f0',
  ],
  'public/images/projects/freshkeep-inventory.webp': [
    '95e7985054dc15c8a60ee3d45501324b1bfd08366ff5d0042b054c1be06159bd',
  ],
  'public/images/projects/freshkeep-batches.webp': [
    '74dd28342506a1b3b58a8adb9f75c0f1d94cbe40dc740def8b5998d90fedf4c5',
  ],
})

export const BOOTSTRAP_FRESHKEEP_GENERATED_HASHES = Object.freeze({
  'docs/freshkeep-showcase-manifest.json': [
    'f527957a14bdc53e38583e20cc75653a1bbc3ecf593727b98b5cc55a03773235',
    '0ed9db74f0a0b7a761edc5b901b221ac52ae476414cc88a382bd9cd5d1833022',
  ],
})

const FRESHKEEP_GENERATED_FILES = Object.freeze({
  projection: 'src/content/generated/freshkeep-showcase.json',
  compatManifest: 'docs/freshkeep-showcase-manifest.json',
  receipt: 'docs/freshkeep-package-import.json',
})

const CONTROL_FILES = new Set(['README.md', 'manifest.json'])
const EXPECTED_FILE_COUNT = Object.keys(FRESHKEEP_ROLE_MAPPINGS).length

function unmountFreshKeepHtml(html) {
  return html.replace(
    /\b(href|src|poster)="\/demos\/freshkeep\/([^"]+)"/g,
    '$1="$2"',
  )
}

function assertNoPrivateOrSecretLeaks(text, label) {
  assert(
    !/github\.com\/slvcn-jsh\/freshkeep/i.test(text),
    `${label}: private FreshKeep repository URL forbidden`,
  )
  assert(
    !/(?:postgres(?:ql)?:\/\/|[a-z]:[\\/]users[\\/]|bearer\s+[a-z0-9._-]|adb\s+-s\s+)/i.test(
      text,
    ),
    `${label}: private local path, credential, or device transport string forbidden`,
  )
}

export function validateFreshKeepManifestV1(manifest) {
  assertExactKeys(
    manifest,
    [
      'schemaVersion',
      'projectSlug',
      'sourcePublic',
      'packageSource',
      'android',
      'preview',
      'revisions',
      'demo',
      'avp',
      'screenshots',
      'evidence',
      'files',
      'migration',
    ],
    'manifest',
  )
  assert.equal(manifest.schemaVersion, 1, 'manifest: unsupported schemaVersion')
  assert.equal(
    manifest.projectSlug,
    'freshkeep',
    'manifest: unexpected projectSlug',
  )
  assert.equal(
    manifest.sourcePublic,
    false,
    'manifest: freshkeep sourcePublic must be false',
  )
  assert(
    !('repositoryUrl' in manifest),
    'manifest: private repositoryUrl is forbidden for freshkeep',
  )

  const ps = manifest.packageSource
  assertExactKeys(
    ps,
    ['baselineRevision', 'workingTree', 'sourceInputs', 'changesSha256'],
    'packageSource',
  )
  assert.match(
    ps.baselineRevision,
    GIT_SHA_RE,
    'packageSource.baselineRevision must be 40-char Git SHA',
  )
  assert(
    ['clean', 'modified'].includes(ps.workingTree),
    'packageSource.workingTree invalid',
  )
  assert(
    Array.isArray(ps.sourceInputs) && ps.sourceInputs.length > 0,
    'packageSource.sourceInputs must be a non-empty array',
  )
  const sortedInputs = [...ps.sourceInputs].sort()
  assert.deepEqual(
    ps.sourceInputs,
    sortedInputs,
    'packageSource.sourceInputs must be lexically sorted',
  )
  for (const inputRel of ps.sourceInputs) {
    assertSafeRelativePath(inputRel, 'packageSource.sourceInputs')
  }
  if (ps.workingTree === 'modified') {
    assert(
      typeof ps.changesSha256 === 'string' && SHA256_RE.test(ps.changesSha256),
      'modified packageSource requires changesSha256',
    )
  } else if (ps.changesSha256 !== null) {
    assert.match(
      ps.changesSha256,
      SHA256_RE,
      'packageSource.changesSha256 invalid',
    )
  }

  const android = manifest.android
  assertExactKeys(android, ['version', 'sourceCommit'], 'android')
  assert(
    typeof android.version === 'string' && android.version.length > 0,
    'android.version required',
  )
  assert.match(
    android.sourceCommit,
    GIT_SHA_RE,
    'android.sourceCommit must be 40-char Git SHA',
  )

  const preview = manifest.preview
  assertExactKeys(preview, ['showcaseVersion', 'updated'], 'preview')
  assert(
    typeof preview.showcaseVersion === 'string' &&
      preview.showcaseVersion.length > 0,
    'preview.showcaseVersion required',
  )
  assert.match(
    preview.updated,
    DATE_ONLY_RE,
    'preview.updated must be YYYY-MM-DD',
  )

  const rev = manifest.revisions
  assertExactKeys(
    rev,
    [
      'testedRevision',
      'testedDate',
      'mediaRevision',
      'mediaDate',
      'observedDeployedRevision',
      'observedDeployedAt',
      'deploymentStatusNote',
      'attributionNote',
    ],
    'revisions',
  )
  if (rev.testedRevision !== null) {
    assert.match(
      rev.testedRevision,
      GIT_SHA_RE,
      'revisions.testedRevision must be null or 40-char Git SHA',
    )
  }
  assert.match(
    rev.testedDate,
    DATE_ONLY_RE,
    'revisions.testedDate must be YYYY-MM-DD',
  )
  assert.match(
    rev.mediaRevision,
    GIT_SHA_RE,
    'revisions.mediaRevision must be 40-char Git SHA',
  )
  assert.match(
    rev.mediaDate,
    DATE_ONLY_RE,
    'revisions.mediaDate must be YYYY-MM-DD',
  )
  assert.equal(
    rev.observedDeployedRevision,
    null,
    'revisions.observedDeployedRevision must be null for freshkeep',
  )
  assert.equal(
    rev.observedDeployedAt,
    null,
    'revisions.observedDeployedAt must be null when revision is null',
  )
  assert(
    typeof rev.deploymentStatusNote === 'string' &&
      rev.deploymentStatusNote.length > 10,
  )
  assert(
    typeof rev.attributionNote === 'string' && rev.attributionNote.length > 10,
  )

  const demo = manifest.demo
  assertExactKeys(
    demo,
    [
      'kind',
      'previewType',
      'embedUrl',
      'fullViewUrl',
      'embedTitle',
      'persistence',
      'resetSupported',
      'embedHeight',
      'resetNote',
      'persistenceLabel',
    ],
    'demo',
  )
  assert.equal(demo.kind, 'embedded-preview')
  assert.equal(demo.previewType, 'browser-prototype')
  assert.equal(demo.embedUrl, '/demos/freshkeep/demo.html')
  assert.equal(demo.fullViewUrl, '/demos/freshkeep/demo.html')
  assert(typeof demo.embedTitle === 'string' && demo.embedTitle.length > 10)
  assert.equal(demo.persistence, 'memory-only')
  assert.equal(demo.resetSupported, true)
  assert.equal(demo.embedHeight, 800, 'demo.embedHeight must be canonical 800')
  assert(typeof demo.resetNote === 'string' && demo.resetNote.length > 10)
  assert(
    typeof demo.persistenceLabel === 'string' &&
      demo.persistenceLabel.length > 10,
  )

  const avp = manifest.avp
  assertExactKeys(
    avp,
    [
      'status',
      'src',
      'poster',
      'durationSeconds',
      'width',
      'height',
      'provenanceKind',
      'narrationKind',
      'generatedAt',
      'capturedAt',
      'captions',
      'chapters',
      'caveat',
    ],
    'avp',
  )
  assert.equal(avp.status, 'approved')
  assert.equal(avp.src, '/demos/freshkeep/media/freshkeep-walkthrough.mp4')
  assert.equal(avp.poster, '/demos/freshkeep/media/poster.jpg')
  assert.equal(avp.durationSeconds, 72)
  assert.equal(avp.width, 1280)
  assert.equal(avp.height, 720)
  assert.equal(avp.provenanceKind, 'native-screen-state-sequence')
  assert.equal(avp.narrationKind, 'silent-onscreen-text')
  assert.match(avp.generatedAt, ISO_TIME_RE)
  if (avp.capturedAt !== null) {
    assert.match(avp.capturedAt, ISO_TIME_RE)
  }
  assertExactKeys(
    avp.captions,
    ['mode', 'vttSrc', 'transcriptHref', 'isVerbatimTranscript'],
    'avp.captions',
  )
  assert.equal(avp.captions.mode, 'webvtt')
  assert.equal(avp.captions.vttSrc, '/demos/freshkeep/media/walkthrough.vtt')
  assert.equal(avp.captions.transcriptHref, '/demos/freshkeep/transcript.html')
  assert.equal(avp.captions.isVerbatimTranscript, true)
  assert(Array.isArray(avp.chapters) && avp.chapters.length === 8)
  for (const ch of avp.chapters) {
    assertExactKeys(
      ch,
      [
        'id',
        'title',
        'caption',
        'startSeconds',
        'durationSeconds',
        'source',
        'sourceSha256',
      ],
      `avp.chapters[${ch?.id ?? 'unknown'}]`,
    )
    assert.match(ch.sourceSha256, SHA256_RE)
  }
  assert(typeof avp.caveat === 'string' && avp.caveat.length > 10)

  assert(
    Array.isArray(manifest.screenshots) && manifest.screenshots.length === 2,
    'manifest.screenshots must declare 2 captures',
  )
  const seenShotRoles = new Set()
  for (const shot of manifest.screenshots) {
    assertExactKeys(
      shot,
      [
        'role',
        'file',
        'width',
        'height',
        'captureMethod',
        'capturedAt',
        'source',
        'sourceSha256',
        'reviewedSourceSha256',
        'sourceBaseRevision',
        'sourceWorkingTree',
        'contentCompatibleAncestor',
        'origin',
        'attributionNote',
      ],
      `screenshots[${shot?.role ?? 'unknown'}]`,
    )
    assert(
      shot.role === 'inventory' || shot.role === 'batches',
      `Unexpected screenshot role: ${shot.role}`,
    )
    assert(!seenShotRoles.has(shot.role))
    seenShotRoles.add(shot.role)
    assert.equal(
      shot.file,
      FRESHKEEP_ROLE_MAPPINGS[`screenshot-${shot.role}`].sourcePath,
    )
    assert.equal(shot.width, 720)
    assert.equal(shot.height, 1600)
    assert.equal(shot.captureMethod, 'synthetic-native-capture')
    if (shot.capturedAt !== null) assert.match(shot.capturedAt, ISO_TIME_RE)
    assertSafeRelativePath(shot.source, `screenshots[${shot.role}].source`)
    if (shot.sourceSha256 !== null) {
      assert.match(shot.sourceSha256, SHA256_RE)
    }
    assert.match(shot.reviewedSourceSha256, SHA256_RE)
    if (shot.sourceBaseRevision !== null) {
      assert.match(shot.sourceBaseRevision, GIT_SHA_RE)
    }
    assert(
      shot.sourceWorkingTree === null ||
        ['clean', 'modified', 'unrecorded'].includes(shot.sourceWorkingTree),
      `screenshots[${shot.role}].sourceWorkingTree invalid`,
    )
    if (shot.contentCompatibleAncestor !== null) {
      assert.match(shot.contentCompatibleAncestor, GIT_SHA_RE)
    }
    assert(typeof shot.origin === 'string' && shot.origin.length > 0)
    assert(
      typeof shot.attributionNote === 'string' &&
        shot.attributionNote.length > 10,
    )
  }

  const ev = manifest.evidence
  assertExactKeys(
    ev,
    ['file', 'kind', 'contentEncoding', 'source', 'summary'],
    'evidence',
  )
  assert.equal(ev.file, 'evidence/verification.json')
  assert.equal(ev.kind, 'historical-native-verification')
  assert.equal(ev.contentEncoding, 'utf8-lf')
  assertExactKeys(ev.source, ['path', 'bytes', 'sha256'], 'evidence.source')
  assert.match(ev.source.sha256, SHA256_RE)
  assertExactKeys(
    ev.summary,
    ['executedOn', 'testedRevision', 'jvmTestsPassed', 'deviceTestsPassed'],
    'evidence.summary',
  )
  assert.equal(ev.summary.executedOn, rev.testedDate)
  assert.equal(ev.summary.testedRevision, rev.testedRevision)
  assert(
    Number.isInteger(ev.summary.jvmTestsPassed) &&
      ev.summary.jvmTestsPassed >= 0,
  )
  assert(
    Number.isInteger(ev.summary.deviceTestsPassed) &&
      ev.summary.deviceTestsPassed >= 0,
  )

  assertExactKeys(
    manifest.migration,
    ['kind', 'textFiles', 'semanticChanges'],
    'migration',
  )
  assert.equal(manifest.migration.kind, 'scoped-lf-export-v1')
  assert(
    Array.isArray(manifest.migration.textFiles) &&
      manifest.migration.textFiles.length === 4,
    'migration.textFiles must declare 4 migrated CRLF files',
  )
  for (const tf of manifest.migration.textFiles) {
    assertExactKeys(
      tf,
      [
        'sourcePath',
        'sourceBytes',
        'sourceSha256',
        'sourceCrlfPairs',
        'exportBytes',
        'exportSha256',
        'reason',
      ],
      `migration.textFiles[${tf?.sourcePath ?? 'unknown'}]`,
    )
    assert.match(tf.sourceSha256, SHA256_RE)
    assert.match(tf.exportSha256, SHA256_RE)
  }
  assert(Array.isArray(manifest.migration.semanticChanges))

  assert(
    Array.isArray(manifest.files) &&
      manifest.files.length === EXPECTED_FILE_COUNT,
    `manifest.files must declare exact ${EXPECTED_FILE_COUNT} entries`,
  )
  const seenRoles = new Set()
  for (const row of manifest.files) {
    assertExactKeys(
      row,
      [
        'role',
        'sourcePath',
        'portfolioPath',
        'bytes',
        'sha256',
        'encoding',
        'transform',
      ],
      `files[${row?.role ?? 'unknown'}]`,
    )
    const spec = FRESHKEEP_ROLE_MAPPINGS[row.role]
    assert(spec, `manifest.files: unmapped role ${row.role}`)
    assert(!seenRoles.has(row.role), `Duplicate file role: ${row.role}`)
    seenRoles.add(row.role)
    assertSafeRelativePath(row.sourcePath, `files(${row.role}).sourcePath`)
    assert.equal(row.sourcePath, spec.sourcePath)
    assert.equal(row.portfolioPath, spec.publicUrl)
    assert.equal(row.encoding, spec.encoding)
    assert.equal(row.transform, spec.transform)
    assert(Number.isInteger(row.bytes) && row.bytes > 0)
    assert.match(row.sha256, SHA256_RE)
  }
  const sourceOrder = manifest.files.map((r) => r.sourcePath)
  assert.deepEqual(
    sourceOrder,
    [...sourceOrder].sort(),
    'manifest.files must be lexically sorted by sourcePath',
  )
}

function verifyRuntimeBundleDependencies(mountedFiles) {
  const expectedNames = new Set(
    mountedFiles
      .filter((f) => f.targetPath.startsWith('public/demos/freshkeep/'))
      .map((f) => f.sourcePath),
  )
  for (const item of mountedFiles) {
    if (!/\.(?:html|mjs)$/.test(item.sourcePath)) continue
    const text = item.mountedBytes.toString('utf8')
    assertNoPrivateOrSecretLeaks(text, item.sourcePath)
    const refs = item.sourcePath.endsWith('.html')
      ? [...text.matchAll(/(?:href|src|poster)="([^"]+)"/g)].map((m) => m[1])
      : [...text.matchAll(/\bfrom\s+['"]([^'"]+)['"]/g)].map((m) => m[1])
    for (const ref of refs) {
      const target = new URL(ref, `https://bundle.example/${item.sourcePath}`)
      assert.equal(
        target.origin,
        'https://bundle.example',
        `Remote dependency forbidden in ${item.sourcePath}: ${ref}`,
      )
      const rel =
        target.pathname.replace(/^\/demos\/freshkeep\//, '/').slice(1) ||
        'index.html'
      assert(
        expectedNames.has(rel),
        `Undeclared FreshKeep bundle dependency in ${item.sourcePath}: ${ref}`,
      )
    }
  }
}

export async function loadAndValidateFreshKeepPackage(sourceDir) {
  const sourceReal = await realpath(resolve(sourceDir))
  const manifestPath = await resolveSafeWithin(
    sourceReal,
    'manifest.json',
    'manifest.json',
  )
  const manifestRaw = await readFile(manifestPath)
  const manifestText = validateTextEncoding(
    manifestRaw,
    'utf8-lf',
    'manifest.json',
  )
  let manifest
  try {
    manifest = JSON.parse(manifestText)
  } catch (error) {
    throw new Error(`manifest.json: invalid JSON (${error.message})`, {
      cause: error,
    })
  }
  validateFreshKeepManifestV1(manifest)
  assertCanonicalJsonSerialization(
    manifestRaw,
    manifestText,
    manifest,
    'manifest.json',
  )

  const diskFiles = await walkRegularPackageFiles(sourceReal, sourceReal)
  const allowedPackageFiles = new Set([
    ...manifest.files.map((row) => row.sourcePath),
    ...diskFiles.filter((rel) => CONTROL_FILES.has(rel)),
  ])
  for (const rel of diskFiles) {
    assert(
      allowedPackageFiles.has(rel),
      `Unexpected extra file in package: ${rel}`,
    )
  }

  const payloads = new Map()
  const mountedFiles = []
  for (const row of manifest.files) {
    const absPath = await resolveSafeWithin(
      sourceReal,
      row.sourcePath,
      `files(${row.role})`,
    )
    const bytes = await readFile(absPath)
    const digest = sha256Hex(bytes)
    assert.equal(
      bytes.length,
      row.bytes,
      `Byte size mismatch for ${row.sourcePath}`,
    )
    assert.equal(digest, row.sha256, `SHA-256 mismatch for ${row.sourcePath}`)
    const decoded = validateTextEncoding(bytes, row.encoding, row.sourcePath)
    if (decoded !== null) {
      assertNoPrivateOrSecretLeaks(decoded, row.sourcePath)
    }

    const spec = FRESHKEEP_ROLE_MAPPINGS[row.role]
    let mountedBytes = bytes
    if (spec.transform === 'freshkeep-html-mount-v1') {
      assert(
        !/\b(?:href|src|poster)="\/demos\/freshkeep\//i.test(decoded),
        `${row.sourcePath}: source HTML must be portable/unmounted before freshkeep-html-mount-v1`,
      )
      mountedBytes = Buffer.from(mountFreshKeepHtml(decoded), 'utf8')
      assert.equal(
        unmountFreshKeepHtml(mountedBytes.toString('utf8')),
        decoded,
        `${row.sourcePath}: freshkeep-html-mount-v1 round-trip invertibility check failed`,
      )
    }
    payloads.set(row.role, { row, bytes, digest, decoded, mountedBytes })
    mountedFiles.push({
      role: row.role,
      sourcePath: row.sourcePath,
      targetPath: spec.portfolioPath,
      portfolioUrl: row.portfolioPath,
      sourceBytes: row.bytes,
      sourceSha256: row.sha256,
      bytes: mountedBytes.length,
      sha256: sha256Hex(mountedBytes),
      encoding: row.encoding,
      transform: spec.transform,
      mountedBytes,
    })
  }

  // Verify self-contained runtime bundle links/imports on mounted outputs.
  verifyRuntimeBundleDependencies(mountedFiles)

  // Cross-validate compatibility showcase.json, media/metadata.json, walkthrough.vtt, and verification.json.
  const compat = JSON.parse(payloads.get('compatibility').decoded)
  assert.equal(compat.schemaVersion, 1)
  assert.equal(compat.id, 'freshkeep')
  assert.equal(compat.showcaseVersion, manifest.preview.showcaseVersion)
  assert.equal(compat.updated, manifest.preview.updated)
  assert.equal(compat.android?.version, manifest.android.version)
  assert(
    manifest.android.sourceCommit.startsWith(
      compat.android?.sourceCommit ?? '',
    ),
    'showcase.json android.sourceCommit mismatch',
  )
  assert.equal(compat.demo?.persistence, manifest.demo.persistence)
  assert.equal(compat.demo?.embedHeight, manifest.demo.embedHeight)
  assert.equal(
    compat.walkthrough?.durationSeconds,
    manifest.avp.durationSeconds,
  )

  const media = JSON.parse(payloads.get('metadata').decoded)
  assert.equal(media.durationSeconds, manifest.avp.durationSeconds)
  assert.equal(media.width, manifest.avp.width)
  assert.equal(media.height, manifest.avp.height)
  assert.equal(
    media.videoSha256,
    payloads.get('avp').digest,
    'media/metadata.json videoSha256 mismatch',
  )
  assert.deepEqual(media.chapters, manifest.avp.chapters)

  const vtt = payloads.get('captions').decoded
  assert(
    vtt.startsWith('WEBVTT\n'),
    'walkthrough.vtt must begin with WEBVTT LF',
  )
  const cues = vtt.match(/-->/g) ?? []
  assert.equal(
    cues.length,
    manifest.avp.chapters.length,
    'walkthrough.vtt cue count must match 8 chapters',
  )

  const evidence = JSON.parse(payloads.get('verification').decoded)
  assert.equal(evidence.schemaVersion, 1)
  assert.equal(evidence.projectSlug, 'freshkeep')
  assert.equal(evidence.kind, manifest.evidence.kind)
  assert.equal(evidence.executedOn, manifest.evidence.summary.executedOn)
  assert.equal(evidence.testedRevision, manifest.revisions.testedRevision)
  assert.deepEqual(
    evidence.source,
    manifest.evidence.source,
    'evidence/verification.json source anchor mismatch',
  )
  assert.match(
    evidence.sourceAttribution?.inspectedBaseline ?? '',
    GIT_SHA_RE,
    'evidence/verification.json inspectedBaseline invalid',
  )
  assert.match(
    evidence.sourceAttribution?.contentCompatibleAncestor ?? '',
    GIT_SHA_RE,
    'evidence/verification.json contentCompatibleAncestor invalid',
  )
  assert.equal(
    evidence.unit?.testsPassed,
    manifest.evidence.summary.jvmTestsPassed,
    'evidence/verification.json jvmTestsPassed mismatch',
  )
  assert.equal(
    evidence.instrumentation?.testsPassed,
    manifest.evidence.summary.deviceTestsPassed,
    'evidence/verification.json deviceTestsPassed mismatch',
  )

  // Verify migration telemetry matches declared LF payload bytes.
  for (const tf of manifest.migration.textFiles) {
    const fileRow = manifest.files.find((f) => f.sourcePath === tf.sourcePath)
    assert(fileRow, `migration.textFiles missing file row: ${tf.sourcePath}`)
    assert.equal(tf.exportBytes, fileRow.bytes)
    assert.equal(tf.exportSha256, fileRow.sha256)
  }

  return {
    sourceReal,
    manifestRaw,
    manifestSha256: sha256Hex(manifestRaw),
    manifest,
    payloads,
    mountedFiles,
    evidence,
  }
}

export function buildFreshKeepCompatManifest(manifest, mountedFiles) {
  const runtimeFiles = mountedFiles.filter((f) =>
    f.targetPath.startsWith('public/demos/freshkeep/'),
  )
  return {
    schemaVersion: manifest.schemaVersion,
    projectSlug: manifest.projectSlug,
    showcaseVersion: manifest.preview.showcaseVersion,
    transform: 'freshkeep-html-mount-v1',
    assets: runtimeFiles.map((f) => ({
      name: f.sourcePath,
      sha256: f.sha256,
      sourceSha256: f.sourceSha256,
      bytes: f.bytes,
    })),
  }
}

export function buildFreshKeepLightweightProjection(
  manifest,
  manifestSha256,
  mountedFiles,
  evidence,
) {
  const avpFile = mountedFiles.find((f) => f.role === 'avp')
  const durationRounded = Math.round(manifest.avp.durationSeconds)
  const sizeMb = (avpFile.bytes / (1000 * 1000)).toFixed(1)
  return {
    schemaVersion: manifest.schemaVersion,
    projectSlug: manifest.projectSlug,
    sourcePublic: false,
    manifestSha256,
    packageSource: manifest.packageSource,
    android: manifest.android,
    preview: manifest.preview,
    revisions: manifest.revisions,
    demo: manifest.demo,
    avp: {
      src: manifest.avp.src,
      poster: manifest.avp.poster,
      vttSrc: manifest.avp.captions.vttSrc,
      transcriptHref: manifest.avp.captions.transcriptHref,
      durationSeconds: manifest.avp.durationSeconds,
      durationLabel: `${durationRounded} seconds`,
      resolution: `${manifest.avp.width}×${manifest.avp.height}`,
      fileSizeLabel: `${sizeMb} MB`,
      provenanceKind: manifest.avp.provenanceKind,
      narrationKind: manifest.avp.narrationKind,
      generatedAt: manifest.avp.generatedAt,
      capturedAt: manifest.avp.capturedAt,
      isVerbatimTranscript: manifest.avp.captions.isVerbatimTranscript,
      caveat: manifest.avp.caveat,
    },
    screenshots: manifest.screenshots.map((shot) => ({
      role: shot.role,
      portfolioUrl:
        FRESHKEEP_ROLE_MAPPINGS[`screenshot-${shot.role}`].publicUrl,
      width: shot.width,
      height: shot.height,
      captureMethod: shot.captureMethod,
      capturedAt: shot.capturedAt,
      source: shot.source,
      sourceSha256: shot.sourceSha256,
      reviewedSourceSha256: shot.reviewedSourceSha256,
      sourceBaseRevision: shot.sourceBaseRevision,
      sourceWorkingTree: shot.sourceWorkingTree,
      contentCompatibleAncestor: shot.contentCompatibleAncestor,
      origin: shot.origin,
      attributionNote: shot.attributionNote,
    })),
    evidenceSummary: {
      url: FRESHKEEP_ROLE_MAPPINGS.verification.publicUrl,
      executedOn: evidence.executedOn,
      testedRevision: evidence.testedRevision,
      jvmTestsPassed: evidence.unit.testsPassed,
      deviceTestsPassed: evidence.instrumentation.testsPassed,
      sourceAnchor: evidence.source,
      sourceAttribution: evidence.sourceAttribution,
    },
  }
}

export function buildFreshKeepImportReceipt(
  manifest,
  manifestSha256,
  mountedFiles,
) {
  return {
    schemaVersion: manifest.schemaVersion,
    projectSlug: manifest.projectSlug,
    sourcePublic: false,
    manifestSha256,
    packageSource: manifest.packageSource,
    manifest,
    files: mountedFiles.map((f) => ({
      role: f.role,
      sourcePath: f.sourcePath,
      targetPath: f.targetPath,
      portfolioUrl: f.portfolioUrl,
      sourceBytes: f.sourceBytes,
      sourceSha256: f.sourceSha256,
      bytes: f.bytes,
      sha256: f.sha256,
      encoding: f.encoding,
      transform: f.transform,
    })),
    generatedOutputs: [
      FRESHKEEP_GENERATED_FILES.projection,
      FRESHKEEP_GENERATED_FILES.compatManifest,
    ],
  }
}

async function validateAndReconstructFreshKeepPriorState(
  rootReal,
  previousReceiptBuf,
) {
  let receiptText
  let previousReceipt
  try {
    receiptText = validateTextEncoding(
      previousReceiptBuf,
      'utf8-lf',
      'prior receipt',
    )
    previousReceipt = JSON.parse(receiptText)
  } catch (error) {
    throw new Error(
      `Refusing intake: prior canonical receipt ${FRESHKEEP_GENERATED_FILES.receipt} is invalid (${error.message})`,
      { cause: error },
    )
  }

  assertExactKeys(
    previousReceipt,
    [
      'schemaVersion',
      'projectSlug',
      'sourcePublic',
      'manifestSha256',
      'packageSource',
      'manifest',
      'files',
      'generatedOutputs',
    ],
    'prior receipt',
  )
  validateFreshKeepManifestV1(previousReceipt.manifest)
  assert.equal(
    previousReceipt.schemaVersion,
    1,
    'Prior receipt schemaVersion invalid',
  )
  assert.equal(
    previousReceipt.projectSlug,
    'freshkeep',
    'Prior receipt projectSlug invalid',
  )
  assert.equal(
    previousReceipt.sourcePublic,
    false,
    'Prior receipt sourcePublic must be false',
  )

  const expectedManifestSha = sha256Hex(
    Buffer.from(serializeDeterministicJson(previousReceipt.manifest), 'utf8'),
  )
  assert.equal(
    previousReceipt.manifestSha256,
    expectedManifestSha,
    `Refusing to overwrite modified prior receipt ${FRESHKEEP_GENERATED_FILES.receipt}: manifestSha256 mismatch`,
  )
  assert.deepEqual(
    previousReceipt.packageSource,
    previousReceipt.manifest.packageSource,
    `Refusing to overwrite modified prior receipt ${FRESHKEEP_GENERATED_FILES.receipt}: packageSource mismatch`,
  )
  assert.deepEqual(
    previousReceipt.generatedOutputs,
    [
      FRESHKEEP_GENERATED_FILES.projection,
      FRESHKEEP_GENERATED_FILES.compatManifest,
    ],
    `Refusing to overwrite modified prior receipt ${FRESHKEEP_GENERATED_FILES.receipt}: generatedOutputs mismatch`,
  )

  assert(
    Array.isArray(previousReceipt.files) &&
      previousReceipt.files.length === EXPECTED_FILE_COUNT,
    'Prior receipt files length invalid',
  )

  const reconstructedFiles = []
  for (let i = 0; i < previousReceipt.manifest.files.length; i++) {
    const row = previousReceipt.manifest.files[i]
    const spec = FRESHKEEP_ROLE_MAPPINGS[row.role]
    const receiptRow = previousReceipt.files[i]
    assertExactKeys(
      receiptRow,
      [
        'role',
        'sourcePath',
        'targetPath',
        'portfolioUrl',
        'sourceBytes',
        'sourceSha256',
        'bytes',
        'sha256',
        'encoding',
        'transform',
      ],
      `prior receipt files[${i}]`,
    )
    assert.equal(
      receiptRow.role,
      row.role,
      `Refusing intake: prior receipt row ${i} role mismatch (${receiptRow.role} !== ${row.role})`,
    )
    assert.equal(
      receiptRow.sourcePath,
      spec.sourcePath,
      `Refusing intake: prior receipt ${row.role} sourcePath mismatch`,
    )
    assert.equal(
      receiptRow.targetPath,
      spec.portfolioPath,
      `Refusing intake: prior receipt ${row.role} targetPath mismatch`,
    )
    assert.equal(
      receiptRow.portfolioUrl,
      spec.publicUrl,
      `Refusing intake: prior receipt ${row.role} portfolioUrl mismatch`,
    )
    assert.equal(
      receiptRow.sourceBytes,
      row.bytes,
      `Refusing intake: prior receipt ${row.role} sourceBytes mismatch`,
    )
    assert.equal(
      receiptRow.sourceSha256,
      row.sha256,
      `Refusing intake: prior receipt ${row.role} sourceSha256 mismatch`,
    )
    assert.equal(
      receiptRow.encoding,
      spec.encoding,
      `Refusing intake: prior receipt ${row.role} encoding mismatch`,
    )
    assert.equal(
      receiptRow.transform,
      spec.transform,
      `Refusing intake: prior receipt ${row.role} transform mismatch`,
    )

    let expectedBytes = row.bytes
    let expectedSha256 = row.sha256
    if (spec.transform === 'freshkeep-html-mount-v1') {
      const targetAbs = await resolveSafeDestinationWithin(
        rootReal,
        spec.portfolioPath,
        'prior mounted HTML target',
      )
      const diskMountedBuf = await readIfExists(targetAbs)
      assert(
        diskMountedBuf !== null,
        `Refusing intake: prior mounted HTML target ${spec.portfolioPath} missing relative to prior receipt`,
      )
      const diskMountedText = validateTextEncoding(
        diskMountedBuf,
        spec.encoding,
        spec.portfolioPath,
      )
      const candidateSourceText = unmountFreshKeepHtml(diskMountedText)
      const candidateSourceBuf = Buffer.from(candidateSourceText, 'utf8')
      assert(
        candidateSourceBuf.length === row.bytes &&
          sha256Hex(candidateSourceBuf) === row.sha256,
        `Refusing to overwrite independently edited target ${spec.portfolioPath}: mounted HTML does not derive from prior manifest source ${row.sourcePath}`,
      )
      const expectedMountedBuf = Buffer.from(
        mountFreshKeepHtml(candidateSourceText),
        'utf8',
      )
      assert(
        expectedMountedBuf.length === diskMountedBuf.length &&
          sha256Hex(expectedMountedBuf) === sha256Hex(diskMountedBuf),
        `Refusing to overwrite independently edited target ${spec.portfolioPath}: mounted HTML failed freshkeep-html-mount-v1 round-trip`,
      )
      expectedBytes = expectedMountedBuf.length
      expectedSha256 = sha256Hex(expectedMountedBuf)
      assert(
        receiptRow.bytes === expectedBytes &&
          receiptRow.sha256 === expectedSha256,
        `Refusing to overwrite independently edited prior receipt ${FRESHKEEP_GENERATED_FILES.receipt}: ${row.role} mounted bytes/sha256 disagree with verified prior mount`,
      )
    } else {
      assert.equal(
        receiptRow.bytes,
        expectedBytes,
        `Refusing to overwrite independently edited prior receipt ${FRESHKEEP_GENERATED_FILES.receipt}: ${row.role} bytes mismatch`,
      )
      assert.equal(
        receiptRow.sha256,
        expectedSha256,
        `Refusing to overwrite independently edited prior receipt ${FRESHKEEP_GENERATED_FILES.receipt}: ${row.role} sha256 mismatch`,
      )
    }

    reconstructedFiles.push({
      role: row.role,
      sourcePath: spec.sourcePath,
      targetPath: spec.portfolioPath,
      portfolioUrl: spec.publicUrl,
      sourceBytes: row.bytes,
      sourceSha256: row.sha256,
      bytes: expectedBytes,
      sha256: expectedSha256,
      encoding: spec.encoding,
      transform: spec.transform,
    })
  }

  const expectedReceiptBuf = Buffer.from(
    serializeDeterministicJson(
      buildFreshKeepImportReceipt(
        previousReceipt.manifest,
        previousReceipt.manifestSha256,
        reconstructedFiles,
      ),
    ),
    'utf8',
  )
  assert.equal(
    sha256Hex(previousReceiptBuf),
    sha256Hex(expectedReceiptBuf),
    `Refusing to overwrite independently edited canonical receipt ${FRESHKEEP_GENERATED_FILES.receipt}`,
  )

  const priorEvRow = reconstructedFiles.find(
    (item) => item.role === 'verification',
  )
  assert(priorEvRow, 'Prior receipt missing reconstructed verification entry')
  const priorEvAbs = await resolveSafeDestinationWithin(
    rootReal,
    priorEvRow.targetPath,
    'prior verification evidence',
  )
  const priorEvBuf = await readIfExists(priorEvAbs)
  assert(
    priorEvBuf !== null && sha256Hex(priorEvBuf) === priorEvRow.sha256,
    `Refusing intake: prior verification evidence ${priorEvRow.targetPath} missing or modified relative to prior receipt`,
  )
  const priorEvidence = JSON.parse(priorEvBuf.toString('utf8'))

  const expectedPrevGenerated = {
    [FRESHKEEP_GENERATED_FILES.projection]: sha256Hex(
      Buffer.from(
        serializeDeterministicJson(
          buildFreshKeepLightweightProjection(
            previousReceipt.manifest,
            previousReceipt.manifestSha256,
            reconstructedFiles,
            priorEvidence,
          ),
        ),
        'utf8',
      ),
    ),
    [FRESHKEEP_GENERATED_FILES.compatManifest]: sha256Hex(
      Buffer.from(
        serializeDeterministicJson(
          buildFreshKeepCompatManifest(
            previousReceipt.manifest,
            reconstructedFiles,
          ),
        ),
        'utf8',
      ),
    ),
    [FRESHKEEP_GENERATED_FILES.receipt]: sha256Hex(expectedReceiptBuf),
  }

  const expectedPrevTargets = new Map(
    reconstructedFiles.map((item) => [item.targetPath, item.sha256]),
  )

  return { expectedPrevGenerated, expectedPrevTargets }
}

export async function importFreshKeepShowcase({
  sourceDir,
  portfolioRoot = process.cwd(),
  dryRun = false,
  injectWriteFailureAt = null,
  writeStageFile = writeFile,
}) {
  const pkg = await loadAndValidateFreshKeepPackage(sourceDir)
  const rootReal = await realpath(resolve(portfolioRoot))

  const receiptAbs = await resolveSafeDestinationWithin(
    rootReal,
    FRESHKEEP_GENERATED_FILES.receipt,
    'prior receipt',
  )
  const previousReceiptBuf = await readIfExists(receiptAbs)
  const priorState = previousReceiptBuf
    ? await validateAndReconstructFreshKeepPriorState(
        rootReal,
        previousReceiptBuf,
      )
    : null

  const writes = []
  for (const fileItem of pkg.mountedFiles) {
    const targetAbs = await resolveSafeDestinationWithin(
      rootReal,
      fileItem.targetPath,
      'target payload',
    )
    const existingBytes = await readIfExists(targetAbs)
    const existingHash = existingBytes ? sha256Hex(existingBytes) : null

    if (existingHash && existingHash !== fileItem.sha256) {
      if (priorState) {
        const expectedPrev = priorState.expectedPrevTargets.get(
          fileItem.targetPath,
        )
        assert.equal(
          existingHash,
          expectedPrev,
          `Refusing to overwrite independently edited target ${fileItem.targetPath}`,
        )
      } else {
        const allowedBootstrap =
          BOOTSTRAP_FRESHKEEP_TARGET_HASHES[fileItem.targetPath] ?? []
        assert(
          allowedBootstrap.includes(existingHash),
          `Refusing to overwrite unapproved/independently edited target ${fileItem.targetPath} (${existingHash})`,
        )
      }
    }

    writes.push({
      targetRel: fileItem.targetPath,
      targetAbs,
      bytes: fileItem.mountedBytes,
      existingBytes,
      kind: 'payload',
      expectedHash: fileItem.sha256,
      action:
        existingBytes === null
          ? 'create'
          : existingHash === fileItem.sha256
            ? 'unchanged'
            : 'update',
    })
  }

  const projectionBuf = Buffer.from(
    serializeDeterministicJson(
      buildFreshKeepLightweightProjection(
        pkg.manifest,
        pkg.manifestSha256,
        pkg.mountedFiles,
        pkg.evidence,
      ),
    ),
    'utf8',
  )
  const compatManifestBuf = Buffer.from(
    serializeDeterministicJson(
      buildFreshKeepCompatManifest(pkg.manifest, pkg.mountedFiles),
    ),
    'utf8',
  )
  const receiptBuf = Buffer.from(
    serializeDeterministicJson(
      buildFreshKeepImportReceipt(
        pkg.manifest,
        pkg.manifestSha256,
        pkg.mountedFiles,
      ),
    ),
    'utf8',
  )

  for (const [rel, buf] of [
    [FRESHKEEP_GENERATED_FILES.projection, projectionBuf],
    [FRESHKEEP_GENERATED_FILES.compatManifest, compatManifestBuf],
    [FRESHKEEP_GENERATED_FILES.receipt, receiptBuf],
  ]) {
    const targetAbs = await resolveSafeDestinationWithin(
      rootReal,
      rel,
      'generated output',
    )
    const existingBytes = await readIfExists(targetAbs)
    const existingHash = existingBytes ? sha256Hex(existingBytes) : null
    const incomingHash = sha256Hex(buf)
    if (existingHash && existingHash !== incomingHash) {
      if (priorState) {
        assert.equal(
          existingHash,
          priorState.expectedPrevGenerated[rel],
          `Refusing to overwrite independently edited generated file ${rel}`,
        )
      } else {
        const allowedBootstrap = BOOTSTRAP_FRESHKEEP_GENERATED_HASHES[rel] ?? []
        assert(
          allowedBootstrap.includes(existingHash),
          `Refusing to overwrite unapproved/independently edited generated file ${rel} (${existingHash})`,
        )
      }
    }
    writes.push({
      targetRel: rel,
      targetAbs,
      bytes: buf,
      existingBytes,
      kind: 'generated',
      expectedHash: incomingHash,
      action:
        existingBytes === null
          ? 'create'
          : existingHash === incomingHash
            ? 'unchanged'
            : 'update',
    })
  }

  const summary = {
    dryRun,
    manifestSha256: pkg.manifestSha256,
    created: writes
      .filter((w) => w.action === 'create')
      .map((w) => w.targetRel),
    updated: writes
      .filter((w) => w.action === 'update')
      .map((w) => w.targetRel),
    unchanged: writes
      .filter((w) => w.action === 'unchanged')
      .map((w) => w.targetRel),
  }

  if (dryRun) return summary

  await applyStagedWritesWithRollback({
    rootReal,
    writes,
    injectWriteFailureAt,
    writeStageFile,
  })

  return summary
}
