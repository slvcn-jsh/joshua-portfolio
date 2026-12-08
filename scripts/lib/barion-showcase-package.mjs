import assert from 'node:assert/strict'
import { readFile, realpath, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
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

export const ROLE_MAPPINGS = Object.freeze({
  avp: {
    sourcePath: 'media/barion-avp.mp4',
    portfolioPath: 'public/demos/barion/media/barion-avp.mp4',
    publicUrl: '/demos/barion/media/barion-avp.mp4',
    encoding: 'binary',
  },
  poster: {
    sourcePath: 'media/poster.jpg',
    portfolioPath: 'public/demos/barion/media/poster.jpg',
    publicUrl: '/demos/barion/media/poster.jpg',
    encoding: 'binary',
  },
  captions: {
    sourcePath: 'media/walkthrough.vtt',
    portfolioPath: 'public/demos/barion/media/walkthrough.vtt',
    publicUrl: '/demos/barion/media/walkthrough.vtt',
    encoding: 'utf8-lf',
  },
  stylesheet: {
    sourcePath: 'media/overview.css',
    portfolioPath: 'public/demos/barion/media/overview.css',
    publicUrl: '/demos/barion/media/overview.css',
    encoding: 'utf8-lf',
  },
  transcript: {
    sourcePath: 'transcript.html',
    portfolioPath: 'public/demos/barion/transcript.html',
    publicUrl: '/demos/barion/transcript.html',
    encoding: 'utf8-lf',
  },
  metadata: {
    sourcePath: 'media/metadata.json',
    portfolioPath: 'public/demos/barion/media/metadata.json',
    publicUrl: '/demos/barion/media/metadata.json',
    encoding: 'utf8-lf',
  },
  'screenshot-home': {
    sourcePath: 'captures/barion-current-home.webp',
    portfolioPath: 'public/images/barion-current-home.webp',
    publicUrl: '/images/barion-current-home.webp',
    encoding: 'binary',
  },
  'screenshot-source': {
    sourcePath: 'captures/barion-current-source.webp',
    portfolioPath: 'public/images/barion-current-source.webp',
    publicUrl: '/images/barion-current-source.webp',
    encoding: 'binary',
  },
  verification: {
    sourcePath: 'evidence/verification.json',
    portfolioPath: 'public/evidence/barion-verification.json',
    publicUrl: '/evidence/barion-verification.json',
    encoding: 'utf8-preserved',
  },
})

export const BOOTSTRAP_TARGET_HASHES = Object.freeze({
  'public/demos/barion/media/barion-avp.mp4': [
    '67f89bf5f96f546a06faa6e3583485549eb5e83ce73bd2f023e9876f22270445',
  ],
  'public/demos/barion/media/poster.jpg': [
    '6ea27b1a011d6b42ad3313db3643ce8126bb91c8c63e5f178ef862f2a2004bc4',
  ],
  'public/demos/barion/media/walkthrough.vtt': [
    '41684abf92f6996e71ffbdbc1d4ce5470c77fc0301139fc45d4073cfc0a1845f',
  ],
  'public/demos/barion/media/overview.css': [
    'cb69dca8ab7078b0b4b74007d557acf5e1ddff6980b2f446be97dde9071c1ec5',
  ],
  'public/demos/barion/transcript.html': [
    '4b2554e5fe6406c24eb006af16728764ed793b12591388bb6bee3a6c0323655b',
  ],
  // First-time intake explicitly accepts migrating the documented stale CRLF sidecar only.
  'public/demos/barion/media/metadata.json': [
    '3b15f4d567914007f1d8fdaff7dff9b35c48b73518c4861af9e241adf1e32daf',
  ],
  'public/images/barion-current-home.webp': [
    '864f650092070f2f9e5fd73dd29ceff994dc89858f99405146ce7db125e35c86',
  ],
  'public/images/barion-current-source.webp': [
    '7fe1ddb28afda31e427511d441e822c5cc4099b99d9e92c10e725f60c1a19e11',
  ],
  'public/evidence/barion-verification.json': [
    'b87a6504326ddf73453a437ea36eefcbf67cfe7346ee01c09e0c6ff246d25a2f',
  ],
})

export const BOOTSTRAP_GENERATED_HASHES = Object.freeze({
  // Pre-Phase-4 AVP manifest tracked before canonical intake (LF or CRLF checkout).
  'docs/barion-avp-manifest.json': [
    '9e90e0e81a0f4a49a11f9f6d94494a0670df090a6ed755f4a1b588ca6182b842',
    'b0715fc9ae97c814e728f5c3d4091744f22415b1a32b8a903a35da85ab573d1a',
  ],
})

const GENERATED_FILES = Object.freeze({
  projection: 'src/content/generated/barion-showcase.json',
  avpManifest: 'docs/barion-avp-manifest.json',
  receipt: 'docs/barion-package-import.json',
})

const CONTROL_FILES = new Set(['README.md', 'manifest.json'])

async function validateAndReconstructPriorState(rootReal, previousReceiptBuf) {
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
      `Refusing intake: prior canonical receipt ${GENERATED_FILES.receipt} is invalid (${error.message})`,
      { cause: error },
    )
  }

  assertExactKeys(
    previousReceipt,
    [
      'schemaVersion',
      'projectSlug',
      'manifestSha256',
      'packageSource',
      'manifest',
      'files',
      'generatedOutputs',
    ],
    'prior receipt',
  )
  validateManifestV1(previousReceipt.manifest)

  const expectedManifestSha = sha256Hex(
    Buffer.from(serializeDeterministicJson(previousReceipt.manifest), 'utf8'),
  )
  assert.equal(
    previousReceipt.manifestSha256,
    expectedManifestSha,
    `Refusing to overwrite modified prior receipt ${GENERATED_FILES.receipt}: manifestSha256 mismatch`,
  )

  const expectedReceiptBuf = Buffer.from(
    serializeDeterministicJson(
      buildImportReceipt(
        previousReceipt.manifest,
        previousReceipt.manifestSha256,
      ),
    ),
    'utf8',
  )
  assert.equal(
    sha256Hex(previousReceiptBuf),
    sha256Hex(expectedReceiptBuf),
    `Refusing to overwrite independently edited canonical receipt ${GENERATED_FILES.receipt}`,
  )

  const priorEvRow = previousReceipt.files.find(
    (item) => item.role === 'verification',
  )
  assert(
    priorEvRow &&
      priorEvRow.targetPath === ROLE_MAPPINGS.verification.portfolioPath,
    'Prior receipt missing verification evidence mapping',
  )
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
    [GENERATED_FILES.projection]: sha256Hex(
      Buffer.from(
        serializeDeterministicJson(
          buildLightweightProjection(
            previousReceipt.manifest,
            previousReceipt.manifestSha256,
            priorEvidence,
          ),
        ),
        'utf8',
      ),
    ),
    [GENERATED_FILES.avpManifest]: sha256Hex(
      Buffer.from(
        serializeDeterministicJson(
          buildAvpManifestProjection(previousReceipt.manifest),
        ),
        'utf8',
      ),
    ),
    [GENERATED_FILES.receipt]: sha256Hex(expectedReceiptBuf),
  }

  return { previousReceipt, expectedPrevGenerated }
}

export function validateManifestV1(manifest) {
  assertExactKeys(
    manifest,
    [
      'schemaVersion',
      'projectSlug',
      'repositoryUrl',
      'packageSource',
      'revisions',
      'demo',
      'avp',
      'screenshots',
      'evidence',
      'files',
    ],
    'manifest',
  )
  assert.equal(manifest.schemaVersion, 1, 'manifest: unsupported schemaVersion')
  assert.equal(
    manifest.projectSlug,
    'barion',
    'manifest: unexpected projectSlug',
  )
  assert.equal(
    manifest.repositoryUrl,
    'https://github.com/slvcn-jsh/barion',
    'manifest: repositoryUrl mismatch',
  )

  const ps = manifest.packageSource
  assertExactKeys(
    ps,
    ['baselineRevision', 'workingTree', 'changesSha256'],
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
  assert.match(
    rev.testedRevision,
    GIT_SHA_RE,
    'revisions.testedRevision must be 40-char Git SHA',
  )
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
  if (rev.observedDeployedRevision === null) {
    assert.equal(
      rev.observedDeployedAt,
      null,
      'observedDeployedAt must be null when revision is null',
    )
  } else {
    assert.match(
      rev.observedDeployedRevision,
      GIT_SHA_RE,
      'observedDeployedRevision invalid SHA',
    )
    assert(
      typeof rev.observedDeployedAt === 'string' &&
        ISO_TIME_RE.test(rev.observedDeployedAt),
      'observedDeployedAt invalid ISO',
    )
  }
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
      'url',
      'resetSupported',
      'resetNote',
      'signupRequiredForLocalStudy',
      'cloudAiRequiresSignIn',
      'medicalAdvice',
      'storage',
      'requiredHeaders',
    ],
    'demo',
  )
  assert.equal(demo.kind, 'external-launch')
  assert.equal(demo.url, 'https://barion-lemon.vercel.app')
  assert.equal(demo.resetSupported, false)
  assert(typeof demo.resetNote === 'string' && demo.resetNote.length > 10)
  assert.equal(demo.signupRequiredForLocalStudy, false)
  assert.equal(demo.cloudAiRequiresSignIn, true)
  assert.equal(demo.medicalAdvice, false)
  assert.equal(demo.storage, 'browser-opfs-sqlite-per-visitor')
  assertExactKeys(
    demo.requiredHeaders,
    ['crossOriginOpenerPolicy', 'crossOriginEmbedderPolicy', 'xFrameOptions'],
    'demo.requiredHeaders',
  )
  assert.equal(demo.requiredHeaders.crossOriginOpenerPolicy, 'same-origin')
  assert.equal(demo.requiredHeaders.crossOriginEmbedderPolicy, 'credentialless')
  assert.equal(demo.requiredHeaders.xFrameOptions, 'DENY')

  const avp = manifest.avp
  assertExactKeys(
    avp,
    [
      'status',
      'durationSeconds',
      'width',
      'height',
      'captureMethod',
      'narrationKind',
      'voice',
      'sourceObservedAt',
      'sourceAttribution',
      'captionsMode',
      'isVerbatimTranscript',
      'chapters',
    ],
    'avp',
  )
  assert.equal(avp.status, 'approved')
  assert.equal(avp.durationSeconds, 81.27)
  assert.equal(avp.width, 1280)
  assert.equal(avp.height, 720)
  assert.equal(avp.captureMethod, 'narrated-live-browser-capture-sequence')
  assert.equal(avp.narrationKind, 'synthetic-speech')
  assert.equal(avp.voice, 'Microsoft Zira Desktop')
  assert.match(avp.sourceObservedAt, ISO_TIME_RE)
  assert.equal(
    avp.sourceAttribution,
    'historical-record; deployed-revision-unobserved',
  )
  assert.equal(avp.captionsMode, 'webvtt')
  assert.equal(avp.isVerbatimTranscript, true)
  assert(
    Array.isArray(avp.chapters) && avp.chapters.length === 8,
    'avp.chapters must contain 8 chapters',
  )
  for (const [idx, ch] of avp.chapters.entries()) {
    assertExactKeys(
      ch,
      ['key', 'title', 'screenshot', 'clipSeconds'],
      `avp.chapters[${idx}]`,
    )
    assert(typeof ch.key === 'string' && ch.key.length > 0)
    assert(typeof ch.title === 'string' && ch.title.length > 0)
    assert(typeof ch.screenshot === 'string' && ch.screenshot.length > 0)
    assert(
      typeof ch.clipSeconds === 'number' &&
        Number.isFinite(ch.clipSeconds) &&
        ch.clipSeconds > 0,
    )
  }

  assert(
    Array.isArray(manifest.screenshots) && manifest.screenshots.length === 2,
    'manifest.screenshots must contain 2 entries',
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
        'capturedAt',
        'priorDisplayDate',
        'sourceBaseRevision',
        'sourceWorkingTree',
        'historical',
        'attributionNote',
      ],
      `screenshot(${shot?.role})`,
    )
    assert(['home', 'source'].includes(shot.role))
    assert(
      !seenShotRoles.has(shot.role),
      `Duplicate screenshot role: ${shot.role}`,
    )
    seenShotRoles.add(shot.role)
    assert.equal(shot.file, ROLE_MAPPINGS[`screenshot-${shot.role}`].sourcePath)
    if (shot.role === 'home') {
      assert.equal(shot.width, 1366)
      assert.equal(shot.height, 900)
    } else {
      assert.equal(shot.width, 390)
      assert.equal(shot.height, 844)
    }
    assert.match(shot.capturedAt, ISO_TIME_RE)
    assert.match(shot.priorDisplayDate, DATE_ONLY_RE)
    assert.match(shot.sourceBaseRevision, GIT_SHA_RE)
    assert.equal(shot.sourceWorkingTree, 'modified')
    assert.equal(shot.historical, true)
    assert(
      typeof shot.attributionNote === 'string' &&
        shot.attributionNote.length > 10,
    )
  }

  assertExactKeys(
    manifest.evidence,
    ['file', 'kind', 'contentEncoding'],
    'evidence',
  )
  assert.equal(manifest.evidence.file, 'evidence/verification.json')
  assert.equal(manifest.evidence.kind, 'historical-application-verification')
  assert.equal(manifest.evidence.contentEncoding, 'utf8-preserved')

  assert(
    Array.isArray(manifest.files) && manifest.files.length === 9,
    'manifest.files must contain exactly 9 roles',
  )
  const seenRoles = new Set()
  const seenSources = new Set()
  const seenTargets = new Set()
  for (const row of manifest.files) {
    assertExactKeys(
      row,
      ['role', 'sourcePath', 'portfolioPath', 'bytes', 'sha256', 'encoding'],
      `files(${row?.role})`,
    )
    const spec = ROLE_MAPPINGS[row.role]
    assert(spec, `Unknown file role: ${row.role}`)
    assert(!seenRoles.has(row.role), `Duplicate file role: ${row.role}`)
    seenRoles.add(row.role)
    assertSafeRelativePath(row.sourcePath, `files(${row.role}).sourcePath`)
    assert.equal(
      row.sourcePath,
      spec.sourcePath,
      `Unexpected sourcePath for role ${row.role}`,
    )
    assert.equal(
      row.portfolioPath,
      spec.publicUrl,
      `Unexpected portfolioPath for role ${row.role}`,
    )
    assert(
      !seenSources.has(row.sourcePath),
      `Duplicate sourcePath: ${row.sourcePath}`,
    )
    assert(
      !seenTargets.has(row.portfolioPath),
      `Duplicate portfolioPath: ${row.portfolioPath}`,
    )
    seenSources.add(row.sourcePath)
    seenTargets.add(row.portfolioPath)
    assert(
      Number.isSafeInteger(row.bytes) && row.bytes > 0,
      `Invalid bytes for ${row.role}`,
    )
    assert.match(row.sha256, SHA256_RE, `Invalid sha256 for ${row.role}`)
    assert.equal(
      row.encoding,
      spec.encoding,
      `Invalid encoding for ${row.role}`,
    )
  }
  const sourceOrder = manifest.files.map((r) => r.sourcePath)
  assert.deepEqual(
    sourceOrder,
    [...sourceOrder].sort(),
    'manifest.files must be lexically sorted by sourcePath',
  )
}

export async function loadAndValidateBarionPackage(sourceDir) {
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
  const manifest = JSON.parse(manifestText)
  validateManifestV1(manifest)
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
    payloads.set(row.role, { row, bytes, digest, decoded })
  }

  // Cross-validate metadata.json, walkthrough.vtt, transcript.html, and evidence/verification.json
  const sidecar = JSON.parse(payloads.get('metadata').decoded)
  assert.equal(
    sidecar.liveUrl,
    manifest.demo.url,
    'metadata.json liveUrl mismatch',
  )
  assert(
    manifest.revisions.mediaRevision.startsWith(sidecar.sourceCommit),
    'metadata.json sourceCommit mismatch',
  )
  assert.equal(
    sidecar.durationSeconds,
    manifest.avp.durationSeconds,
    'metadata.json duration mismatch',
  )
  assert.equal(
    sidecar.resolution,
    `${manifest.avp.width}x${manifest.avp.height}`,
    'metadata.json resolution mismatch',
  )
  assert.equal(
    sidecar.chapters?.length,
    manifest.avp.chapters.length,
    'metadata.json chapter count mismatch',
  )
  assert(
    Array.isArray(sidecar.assets) && sidecar.assets.length === 5,
    'metadata.json must describe the 5 AVP assets',
  )
  for (const avpRole of [
    'avp',
    'poster',
    'captions',
    'stylesheet',
    'transcript',
  ]) {
    const p = payloads.get(avpRole)
    const entry = sidecar.assets.find(
      (item) => item.path === p.row.portfolioPath,
    )
    assert(entry, `metadata.json missing AVP asset ${p.row.portfolioPath}`)
    assert.equal(
      entry.bytes,
      p.bytes.length,
      `metadata.json stale byte size for ${p.row.portfolioPath}`,
    )
    assert.equal(
      entry.sha256,
      p.digest,
      `metadata.json stale SHA-256 for ${p.row.portfolioPath}`,
    )
  }

  const vtt = payloads.get('captions').decoded
  assert(vtt.startsWith('WEBVTT'), 'walkthrough.vtt must begin with WEBVTT')
  assert.equal(
    (vtt.match(/-->/g) ?? []).length,
    13,
    'walkthrough.vtt must contain 13 caption cues',
  )

  const html = payloads.get('transcript').decoded
  assert(
    html.includes('/demos/barion/media/overview.css'),
    'transcript.html missing overview.css link',
  )
  assert(
    html.includes('/projects/barion#product'),
    'transcript.html missing case-study back link',
  )

  const evidenceRaw = payloads.get('verification').decoded
  assert(
    !/(?:postgres(?:ql)?:\/\/|[a-z]:[\\/]users[\\/]|bearer\s+[a-z0-9._-]+)/i.test(
      evidenceRaw,
    ),
    'verification.json contains forbidden environment/credential text',
  )
  const evidence = JSON.parse(evidenceRaw)
  assert.equal(
    evidence.baseCommit,
    manifest.revisions.testedRevision,
    'verification.json baseCommit mismatch',
  )
  assert.equal(
    evidence.executedOn,
    manifest.revisions.testedDate,
    'verification.json executedOn mismatch',
  )
  assert.equal(
    evidence.demoUrl,
    manifest.demo.url,
    'verification.json demoUrl mismatch',
  )

  return {
    sourceReal,
    manifestRaw,
    manifestSha256: sha256Hex(manifestRaw),
    manifest,
    payloads,
    evidence,
  }
}

export function buildAvpManifestProjection(manifest) {
  const avpRows = ['avp', 'poster', 'captions', 'stylesheet', 'transcript'].map(
    (role) => {
      const row = manifest.files.find((item) => item.role === role)
      return {
        path: row.portfolioPath,
        bytes: row.bytes,
        sha256: row.sha256,
      }
    },
  )
  return {
    generatedOn: manifest.revisions.mediaDate,
    demoUrl: manifest.demo.url,
    sourceCommit: manifest.revisions.mediaRevision.slice(0, 7),
    width: manifest.avp.width,
    height: manifest.avp.height,
    durationSeconds: manifest.avp.durationSeconds,
    assets: avpRows,
  }
}

export function buildLightweightProjection(manifest, manifestSha256, evidence) {
  const durationRounded = Math.round(manifest.avp.durationSeconds)
  const avpRow = manifest.files.find((row) => row.role === 'avp')
  const sizeMb = (Math.floor((avpRow.bytes / (1000 * 1000)) * 10) / 10).toFixed(
    1,
  )
  return {
    schemaVersion: manifest.schemaVersion,
    projectSlug: manifest.projectSlug,
    manifestSha256,
    repositoryUrl: manifest.repositoryUrl,
    demoUrl: manifest.demo.url,
    resetSupported: manifest.demo.resetSupported,
    resetNote: manifest.demo.resetNote,
    packageSource: manifest.packageSource,
    revisions: manifest.revisions,
    avp: {
      src: '/demos/barion/media/barion-avp.mp4',
      poster: '/demos/barion/media/poster.jpg',
      vttSrc: '/demos/barion/media/walkthrough.vtt',
      transcriptHref: '/demos/barion/transcript.html',
      durationSeconds: manifest.avp.durationSeconds,
      durationLabel: `${durationRounded} seconds`,
      resolution: `${manifest.avp.width}×${manifest.avp.height}`,
      fileSizeLabel: `${sizeMb} MB`,
      downloadLabel: `Download recording (MP4, ${sizeMb} MB)`,
      captureMethod: manifest.avp.captureMethod,
      narrationKind: manifest.avp.narrationKind,
      sourceObservedAt: manifest.avp.sourceObservedAt,
      sourceAttribution: manifest.avp.sourceAttribution,
      captionsMode: manifest.avp.captionsMode,
      isVerbatimTranscript: manifest.avp.isVerbatimTranscript,
    },
    screenshots: manifest.screenshots.map((shot) => ({
      role: shot.role,
      portfolioUrl: ROLE_MAPPINGS[`screenshot-${shot.role}`].publicUrl,
      width: shot.width,
      height: shot.height,
      capturedAt: shot.capturedAt,
      priorDisplayDate: shot.priorDisplayDate,
      sourceBaseRevision: shot.sourceBaseRevision,
      sourceWorkingTree: shot.sourceWorkingTree,
      historical: shot.historical,
    })),
    evidenceSummary: {
      url: '/evidence/barion-verification.json',
      executedOn: evidence.executedOn,
      baseCommit: evidence.baseCommit,
      frontendSuitesPassed: evidence.result.frontendSuitesPassed,
      frontendTestsPassed: evidence.result.frontendTestsPassed,
      backendTestsPassed: evidence.result.backendTestsPassed,
      backendTestsSkipped: evidence.result.backendTestsSkipped,
    },
  }
}

export function buildImportReceipt(manifest, manifestSha256) {
  return {
    schemaVersion: manifest.schemaVersion,
    projectSlug: manifest.projectSlug,
    manifestSha256,
    packageSource: manifest.packageSource,
    manifest,
    files: manifest.files.map((row) => ({
      role: row.role,
      sourcePath: row.sourcePath,
      targetPath: ROLE_MAPPINGS[row.role].portfolioPath,
      portfolioUrl: row.portfolioPath,
      bytes: row.bytes,
      sha256: row.sha256,
      encoding: row.encoding,
    })),
    generatedOutputs: [GENERATED_FILES.projection, GENERATED_FILES.avpManifest],
  }
}

export async function importBarionShowcase({
  sourceDir,
  portfolioRoot = process.cwd(),
  dryRun = false,
  injectWriteFailureAt = null,
  writeStageFile = writeFile,
}) {
  const pkg = await loadAndValidateBarionPackage(sourceDir)
  const rootReal = await realpath(resolve(portfolioRoot))

  const receiptAbs = await resolveSafeDestinationWithin(
    rootReal,
    GENERATED_FILES.receipt,
    'prior receipt',
  )
  const previousReceiptBuf = await readIfExists(receiptAbs)
  const priorState = previousReceiptBuf
    ? await validateAndReconstructPriorState(rootReal, previousReceiptBuf)
    : null
  const previousReceipt = priorState ? priorState.previousReceipt : null

  const writes = []
  for (const row of pkg.manifest.files) {
    const targetRel = ROLE_MAPPINGS[row.role].portfolioPath
    const targetAbs = await resolveSafeDestinationWithin(
      rootReal,
      targetRel,
      'target payload',
    )
    const incomingBytes = pkg.payloads.get(row.role).bytes
    const existingBytes = await readIfExists(targetAbs)
    const existingHash = existingBytes ? sha256Hex(existingBytes) : null

    if (existingHash && existingHash !== row.sha256) {
      if (previousReceipt) {
        const expectedPrev = previousReceipt.files?.find(
          (item) => item.targetPath === targetRel,
        )?.sha256
        assert.equal(
          existingHash,
          expectedPrev,
          `Refusing to overwrite independently edited target ${targetRel}`,
        )
      } else {
        const allowedBootstrap = BOOTSTRAP_TARGET_HASHES[targetRel] ?? []
        assert(
          allowedBootstrap.includes(existingHash),
          `Refusing to overwrite unapproved/independently edited target ${targetRel} (${existingHash})`,
        )
      }
    }

    writes.push({
      targetRel,
      targetAbs,
      bytes: incomingBytes,
      existingBytes,
      kind: 'payload',
      expectedHash: row.sha256,
      action:
        existingBytes === null
          ? 'create'
          : existingHash === row.sha256
            ? 'unchanged'
            : 'update',
    })
  }

  const projectionBuf = Buffer.from(
    serializeDeterministicJson(
      buildLightweightProjection(
        pkg.manifest,
        pkg.manifestSha256,
        pkg.evidence,
      ),
    ),
    'utf8',
  )
  const avpManifestBuf = Buffer.from(
    serializeDeterministicJson(buildAvpManifestProjection(pkg.manifest)),
    'utf8',
  )
  const receiptBuf = Buffer.from(
    serializeDeterministicJson(
      buildImportReceipt(pkg.manifest, pkg.manifestSha256),
    ),
    'utf8',
  )

  for (const [rel, buf] of [
    [GENERATED_FILES.projection, projectionBuf],
    [GENERATED_FILES.avpManifest, avpManifestBuf],
    [GENERATED_FILES.receipt, receiptBuf],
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
        const allowedBootstrap = BOOTSTRAP_GENERATED_HASHES[rel] ?? []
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
