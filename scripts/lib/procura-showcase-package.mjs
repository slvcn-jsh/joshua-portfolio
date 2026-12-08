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

export const PROCURA_ROLE_MAPPINGS = Object.freeze({
  avp: {
    sourcePath: 'media/procura-avp.mp4',
    portfolioPath: 'public/demos/procura/media/procura-avp.mp4',
    publicUrl: '/demos/procura/media/procura-avp.mp4',
    encoding: 'binary',
  },
  poster: {
    sourcePath: 'media/poster.jpg',
    portfolioPath: 'public/demos/procura/media/poster.jpg',
    publicUrl: '/demos/procura/media/poster.jpg',
    encoding: 'binary',
  },
  captions: {
    sourcePath: 'media/walkthrough.vtt',
    portfolioPath: 'public/demos/procura/media/walkthrough.vtt',
    publicUrl: '/demos/procura/media/walkthrough.vtt',
    encoding: 'utf8-lf',
  },
  stylesheet: {
    sourcePath: 'media/overview.css',
    portfolioPath: 'public/demos/procura/media/overview.css',
    publicUrl: '/demos/procura/media/overview.css',
    encoding: 'utf8-lf',
  },
  metadata: {
    sourcePath: 'media/metadata.json',
    portfolioPath: 'public/demos/procura/media/metadata.json',
    publicUrl: '/demos/procura/media/metadata.json',
    encoding: 'utf8-lf',
  },
  transcript: {
    sourcePath: 'transcript.html',
    portfolioPath: 'public/demos/procura/transcript.html',
    publicUrl: '/demos/procura/transcript.html',
    encoding: 'utf8-lf',
  },
  'screenshot-workspace': {
    sourcePath: 'captures/procura-workspace.webp',
    portfolioPath: 'public/images/projects/procura-workspace.webp',
    publicUrl: '/images/projects/procura-workspace.webp',
    encoding: 'binary',
  },
  'screenshot-mobile': {
    sourcePath: 'captures/procura-demo-mobile.webp',
    portfolioPath: 'public/images/projects/procura-demo-mobile.webp',
    publicUrl: '/images/projects/procura-demo-mobile.webp',
    encoding: 'binary',
  },
  verification: {
    sourcePath: 'evidence/verification.json',
    portfolioPath: 'public/evidence/procura-showcase-verification.json',
    publicUrl: '/evidence/procura-showcase-verification.json',
    encoding: 'utf8-lf',
  },
})

export const PROCURA_DEC6_CAPTURE_HASHES = Object.freeze({
  workspace: 'b19219ed1dde9bb20ae23ab5a692fb5597dabd3e31ffc339ff02e48ccbf70e34',
  mobile: '4c2036b6823c0bafe92dc9e34d0ab204f2c8f282829aded39cf8308f617d9dff',
})

// Accepted December 6 captures already present in Portfolio V2 before Phase 6 Procura intake.
export const PROCURA_BOOTSTRAP_TARGET_HASHES = Object.freeze({
  'public/images/projects/procura-workspace.webp': [
    PROCURA_DEC6_CAPTURE_HASHES.workspace,
  ],
  'public/images/projects/procura-demo-mobile.webp': [
    PROCURA_DEC6_CAPTURE_HASHES.mobile,
  ],
})

export const PROCURA_BOOTSTRAP_GENERATED_HASHES = Object.freeze({})

export const PROCURA_GENERATED_FILES = Object.freeze({
  projection: 'src/content/generated/procura-showcase.json',
  receipt: 'docs/procura-package-import.json',
})

const CONTROL_FILES = new Set(['README.md', 'manifest.json'])

const FORBIDDEN_EVIDENCE_RE =
  /(?:github\.com\/slvcn-jsh\/procura|postgres(?:ql)?:\/\/|[a-z]:[\\/]users[\\/]|procura_session=|Procura-Demo-Workspace-|Procura-browser-test-only-|passwordHash|DATABASE_URL|bearer\s+[a-z0-9._-]+|(?<![.\d])(?:10|172\.(?:1[6-9]|2\d|3[01])|192\.168)\.\d{1,3}\.\d{1,3}(?![.\d]))/i

const FORBIDDEN_PUBLIC_IPV4_RE =
  /(?<![.\d])(?!127\.0\.0\.1\b)(?!0\.0\.0\.0\b)(?:[1-9]\d?|1\d\d|2[0-4]\d|25[0-5])(?:\.(?:\d|[1-9]\d|1\d\d|2[0-4]\d|25[0-5])){3}(?![.\d])/

function assertCleanText(rawText, label) {
  assert(
    !FORBIDDEN_EVIDENCE_RE.test(rawText) &&
      !FORBIDDEN_PUBLIC_IPV4_RE.test(rawText),
    `${label}: contains forbidden private source, environment, session, IP, or credential text`,
  )
}

export function validateProcuraManifestV1(manifest) {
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
    'procura',
    'manifest: unexpected projectSlug',
  )
  assert.equal(
    manifest.repositoryUrl,
    'private',
    'manifest: repositoryUrl must remain private',
  )

  const ps = manifest.packageSource
  assertExactKeys(
    ps,
    [
      'baselineRevision',
      'workingTree',
      'changesSha256',
      'applicationDirtyInputsSha256',
      'applicationDirtyPathCount',
      'publishedSourceCommitVerified',
    ],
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
  assert.match(
    ps.applicationDirtyInputsSha256,
    SHA256_RE,
    'packageSource.applicationDirtyInputsSha256 must be 64-hex SHA-256',
  )
  assert(
    Number.isSafeInteger(ps.applicationDirtyPathCount) &&
      ps.applicationDirtyPathCount > 0,
    'packageSource.applicationDirtyPathCount must be positive integer',
  )
  assert.equal(
    ps.publishedSourceCommitVerified,
    false,
    'packageSource.publishedSourceCommitVerified must be false for unpublished dirty tree',
  )

  const rev = manifest.revisions
  assertExactKeys(
    rev,
    [
      'packagingBaseline',
      'testedSourceIdentity',
      'testedDate',
      'mediaDate',
      'observedDeployedRevision',
      'observedDeploymentId',
      'observedDeploymentAt',
      'observedBuildSourceSha256',
      'deploymentStatusNote',
      'attributionNote',
    ],
    'revisions',
  )
  assert.equal(
    rev.packagingBaseline,
    ps.baselineRevision,
    'revisions.packagingBaseline must match packageSource.baselineRevision',
  )
  assert(
    typeof rev.testedSourceIdentity === 'string' &&
      rev.testedSourceIdentity.length > 10,
    'revisions.testedSourceIdentity required',
  )
  assert.match(
    rev.testedDate,
    DATE_ONLY_RE,
    'revisions.testedDate must be YYYY-MM-DD',
  )
  assert.match(
    rev.mediaDate,
    DATE_ONLY_RE,
    'revisions.mediaDate must be YYYY-MM-DD',
  )
  assert.equal(
    rev.observedDeployedRevision,
    null,
    'revisions.observedDeployedRevision must remain null',
  )
  assert(
    typeof rev.observedDeploymentId === 'string' &&
      rev.observedDeploymentId.length > 0,
    'revisions.observedDeploymentId required',
  )
  assert.match(
    rev.observedDeploymentAt,
    ISO_TIME_RE,
    'revisions.observedDeploymentAt must be ISO timestamp',
  )
  assert.match(
    rev.observedBuildSourceSha256,
    SHA256_RE,
    'revisions.observedBuildSourceSha256 must be 64-hex SHA-256',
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
      'url',
      'resetSupported',
      'resetNote',
      'signupRequired',
      'visitorIsolation',
      'sharedFictionalDatabase',
      'accountAdministrationReadOnly',
      'sourceVisibility',
      'hostingNote',
    ],
    'demo',
  )
  assert.equal(demo.kind, 'external-launch', 'demo.kind mismatch')
  assert.equal(
    demo.url,
    'https://procura-mauve.vercel.app',
    'demo.url mismatch',
  )
  assert.equal(demo.resetSupported, false, 'demo.resetSupported must be false')
  assert(typeof demo.resetNote === 'string' && demo.resetNote.length > 10)
  assert.equal(demo.signupRequired, false, 'demo.signupRequired must be false')
  assert(
    typeof demo.visitorIsolation === 'string' &&
      demo.visitorIsolation.length > 10,
  )
  assert.equal(
    demo.sharedFictionalDatabase,
    true,
    'demo.sharedFictionalDatabase must be true',
  )
  assert.equal(
    demo.accountAdministrationReadOnly,
    true,
    'demo.accountAdministrationReadOnly must be true',
  )
  assert.equal(
    demo.sourceVisibility,
    'private',
    'demo.sourceVisibility must be private',
  )
  assert(typeof demo.hostingNote === 'string' && demo.hostingNote.length > 10)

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
      'captureObservedOn',
      'sourceAttribution',
      'captionsMode',
      'isVerbatimTranscript',
      'chapters',
    ],
    'avp',
  )
  assert.equal(avp.status, 'approved', 'avp.status must be approved')
  assert(
    typeof avp.durationSeconds === 'number' &&
      Number.isFinite(avp.durationSeconds) &&
      avp.durationSeconds >= 60 &&
      avp.durationSeconds <= 90,
    'avp.durationSeconds must be between 60 and 90 seconds',
  )
  assert.equal(avp.width, 1280, 'avp.width must be 1280')
  assert.equal(avp.height, 720, 'avp.height must be 720')
  assert.equal(
    avp.captureMethod,
    'narrated-local-disposable-instance-capture-sequence',
    'avp.captureMethod mismatch',
  )
  assert.equal(
    avp.narrationKind,
    'synthetic-speech',
    'avp.narrationKind mismatch',
  )
  assert(typeof avp.voice === 'string' && avp.voice.length > 0)
  assert.match(avp.captureObservedOn, DATE_ONLY_RE)
  assert(
    typeof avp.sourceAttribution === 'string' &&
      avp.sourceAttribution.length > 5,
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
        'captureObservedOn',
        'sourceRevision',
        'historical',
        'attributionNote',
      ],
      `screenshot(${shot?.role})`,
    )
    assert(['workspace', 'mobile'].includes(shot.role))
    assert(
      !seenShotRoles.has(shot.role),
      `Duplicate screenshot role: ${shot.role}`,
    )
    seenShotRoles.add(shot.role)
    assert.equal(
      shot.file,
      PROCURA_ROLE_MAPPINGS[`screenshot-${shot.role}`].sourcePath,
      `Unexpected screenshot file for ${shot.role}`,
    )
    if (shot.role === 'workspace') {
      assert.equal(shot.width, 1440, 'workspace screenshot width must be 1440')
      assert.equal(
        shot.height,
        1100,
        'workspace screenshot height must be 1100',
      )
    } else {
      assert.equal(shot.width, 390, 'mobile screenshot width must be 390')
      assert.equal(shot.height, 844, 'mobile screenshot height must be 844')
    }
    assert.equal(
      shot.captureObservedOn,
      '2026-12-06',
      'screenshot.captureObservedOn must remain 2026-12-06',
    )
    assert.equal(
      shot.sourceRevision,
      null,
      'screenshot.sourceRevision must remain null for unpublished tree captures',
    )
    assert.equal(shot.historical, true, 'screenshot.historical must be true')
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
  assert.equal(manifest.evidence.kind, 'sanitized-producer-verification')
  assert.equal(manifest.evidence.contentEncoding, 'utf8-lf')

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
    const spec = PROCURA_ROLE_MAPPINGS[row.role]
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
    if (row.role === 'screenshot-workspace') {
      assert.equal(
        row.sha256,
        PROCURA_DEC6_CAPTURE_HASHES.workspace,
        'Preserved Dec 6 procura-workspace.webp SHA-256 mismatch',
      )
    } else if (row.role === 'screenshot-mobile') {
      assert.equal(
        row.sha256,
        PROCURA_DEC6_CAPTURE_HASHES.mobile,
        'Preserved Dec 6 procura-demo-mobile.webp SHA-256 mismatch',
      )
    }
  }
  const sourceOrder = manifest.files.map((r) => r.sourcePath)
  assert.deepEqual(
    sourceOrder,
    [...sourceOrder].sort(),
    'manifest.files must be lexically sorted by sourcePath',
  )
}

export async function loadAndValidateProcuraPackage(sourceDir) {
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
  validateProcuraManifestV1(manifest)
  assertCanonicalJsonSerialization(
    manifestRaw,
    manifestText,
    manifest,
    'manifest.json',
  )
  assertCleanText(manifestText, 'manifest.json')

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
  const sidecarText = payloads.get('metadata').decoded
  assertCleanText(sidecarText, 'media/metadata.json')
  const sidecar = JSON.parse(sidecarText)
  assert.equal(
    sidecar.liveUrl,
    manifest.demo.url,
    'metadata.json liveUrl mismatch',
  )
  assert.equal(
    sidecar.sourceCommit,
    manifest.revisions.packagingBaseline,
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
    16,
    'walkthrough.vtt must contain 16 caption cues',
  )
  assertCleanText(vtt, 'media/walkthrough.vtt')

  const html = payloads.get('transcript').decoded
  assert(
    html.includes('/demos/procura/media/overview.css'),
    'transcript.html missing overview.css link',
  )
  assert(
    html.includes('href="/projects/procura"'),
    'transcript.html missing case-study back link',
  )
  assert(!/<script\b/i.test(html), 'transcript.html must remain script-free')
  assertCleanText(html, 'transcript.html')

  const evidenceRaw = payloads.get('verification').decoded
  assertCleanText(evidenceRaw, 'evidence/verification.json')
  const evidence = JSON.parse(evidenceRaw)
  assert.equal(
    evidence.projectSlug,
    manifest.projectSlug,
    'verification.json projectSlug mismatch',
  )
  assert.equal(
    evidence.packagingBaseline,
    manifest.revisions.packagingBaseline,
    'verification.json packagingBaseline mismatch',
  )
  assert.equal(
    evidence.publishedSourceCommitVerified,
    false,
    'verification.json publishedSourceCommitVerified must be false',
  )
  assert.equal(
    evidence.privateSource,
    true,
    'verification.json privateSource must be true',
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

export function buildProcuraShowcaseProjection(
  manifest,
  manifestSha256,
  evidence,
) {
  const durationRounded = Math.round(manifest.avp.durationSeconds)
  const avpRow = manifest.files.find((row) => row.role === 'avp')
  const sizeMb = (Math.floor((avpRow.bytes / (1000 * 1000)) * 10) / 10).toFixed(
    1,
  )
  const orderedShots = ['workspace', 'mobile'].map((role) =>
    manifest.screenshots.find((item) => item.role === role),
  )

  return {
    schemaVersion: manifest.schemaVersion,
    projectSlug: manifest.projectSlug,
    manifestSha256,
    sourcePublic: false,
    demoUrl: manifest.demo.url,
    packageSource: manifest.packageSource,
    revisions: manifest.revisions,
    demo: {
      resetSupported: manifest.demo.resetSupported,
      resetNote: manifest.demo.resetNote,
      signupRequired: manifest.demo.signupRequired,
      visitorIsolation: manifest.demo.visitorIsolation,
      sharedFictionalDatabase: manifest.demo.sharedFictionalDatabase,
      accountAdministrationReadOnly:
        manifest.demo.accountAdministrationReadOnly,
      hostingNote: manifest.demo.hostingNote,
    },
    avp: {
      src: '/demos/procura/media/procura-avp.mp4',
      poster: '/demos/procura/media/poster.jpg',
      vttSrc: '/demos/procura/media/walkthrough.vtt',
      transcriptHref: '/demos/procura/transcript.html',
      durationSeconds: manifest.avp.durationSeconds,
      durationLabel: `${durationRounded} seconds`,
      resolution: `${manifest.avp.width}×${manifest.avp.height}`,
      fileSizeLabel: `${sizeMb} MB`,
      downloadLabel: `Download recording (MP4, ${sizeMb} MB)`,
      captureMethod: manifest.avp.captureMethod,
      narrationKind: manifest.avp.narrationKind,
      voice: manifest.avp.voice,
      captureObservedOn: manifest.avp.captureObservedOn,
      sourceAttribution: manifest.avp.sourceAttribution,
      captionsMode: manifest.avp.captionsMode,
      isVerbatimTranscript: manifest.avp.isVerbatimTranscript,
      chapters: manifest.avp.chapters.map((ch) => ({
        key: ch.key,
        title: ch.title,
        clipSeconds: ch.clipSeconds,
      })),
    },
    screenshots: orderedShots.map((shot) => ({
      role: shot.role,
      portfolioUrl: PROCURA_ROLE_MAPPINGS[`screenshot-${shot.role}`].publicUrl,
      width: shot.width,
      height: shot.height,
      captureObservedOn: shot.captureObservedOn,
      sourceRevision: shot.sourceRevision,
      historical: shot.historical,
      attributionNote: shot.attributionNote,
    })),
    evidenceSummary: {
      url: '/evidence/procura-showcase-verification.json',
      historicalUrl: '/evidence/procura-verification.json',
      packagingBaseline: evidence.packagingBaseline,
      publishedSourceCommitVerified: evidence.publishedSourceCommitVerified,
      localVerifiedOn: evidence.localVerification?.verifiedOn ?? null,
      hostedObservedOn: evidence.hostedVerification?.observedOn ?? null,
      mediaCapturedOn: evidence.mediaCapture?.capturedOn ?? null,
      deploymentId: evidence.hostedVerification?.deploymentId ?? null,
      privateSource: evidence.privateSource,
    },
  }
}

export function buildProcuraImportReceipt(manifest, manifestSha256) {
  return {
    schemaVersion: manifest.schemaVersion,
    projectSlug: manifest.projectSlug,
    manifestSha256,
    packageSource: manifest.packageSource,
    manifest,
    files: manifest.files.map((row) => ({
      role: row.role,
      sourcePath: row.sourcePath,
      targetPath: PROCURA_ROLE_MAPPINGS[row.role].portfolioPath,
      portfolioUrl: row.portfolioPath,
      bytes: row.bytes,
      sha256: row.sha256,
      encoding: row.encoding,
    })),
    generatedOutputs: [PROCURA_GENERATED_FILES.projection],
  }
}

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
      `Refusing intake: prior canonical receipt ${PROCURA_GENERATED_FILES.receipt} is invalid (${error.message})`,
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
  validateProcuraManifestV1(previousReceipt.manifest)

  const expectedManifestSha = sha256Hex(
    Buffer.from(serializeDeterministicJson(previousReceipt.manifest), 'utf8'),
  )
  assert.equal(
    previousReceipt.manifestSha256,
    expectedManifestSha,
    `Refusing to overwrite modified prior receipt ${PROCURA_GENERATED_FILES.receipt}: manifestSha256 mismatch`,
  )

  const expectedReceiptBuf = Buffer.from(
    serializeDeterministicJson(
      buildProcuraImportReceipt(
        previousReceipt.manifest,
        previousReceipt.manifestSha256,
      ),
    ),
    'utf8',
  )
  assert.equal(
    sha256Hex(previousReceiptBuf),
    sha256Hex(expectedReceiptBuf),
    `Refusing to overwrite independently edited canonical receipt ${PROCURA_GENERATED_FILES.receipt}`,
  )

  const priorEvRow = previousReceipt.files.find(
    (item) => item.role === 'verification',
  )
  assert(
    priorEvRow &&
      priorEvRow.targetPath ===
        PROCURA_ROLE_MAPPINGS.verification.portfolioPath,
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
    [PROCURA_GENERATED_FILES.projection]: sha256Hex(
      Buffer.from(
        serializeDeterministicJson(
          buildProcuraShowcaseProjection(
            previousReceipt.manifest,
            previousReceipt.manifestSha256,
            priorEvidence,
          ),
        ),
        'utf8',
      ),
    ),
    [PROCURA_GENERATED_FILES.receipt]: sha256Hex(expectedReceiptBuf),
  }

  return { previousReceipt, expectedPrevGenerated }
}

export async function importProcuraShowcase({
  sourceDir,
  portfolioRoot = process.cwd(),
  dryRun = false,
  injectWriteFailureAt = null,
  writeStageFile = writeFile,
}) {
  const pkg = await loadAndValidateProcuraPackage(sourceDir)
  const rootReal = await realpath(resolve(portfolioRoot))

  const receiptAbs = await resolveSafeDestinationWithin(
    rootReal,
    PROCURA_GENERATED_FILES.receipt,
    'prior receipt',
  )
  const previousReceiptBuf = await readIfExists(receiptAbs)
  const priorState = previousReceiptBuf
    ? await validateAndReconstructPriorState(rootReal, previousReceiptBuf)
    : null
  const previousReceipt = priorState ? priorState.previousReceipt : null

  const writes = []
  for (const row of pkg.manifest.files) {
    const targetRel = PROCURA_ROLE_MAPPINGS[row.role].portfolioPath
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
        const allowedBootstrap =
          PROCURA_BOOTSTRAP_TARGET_HASHES[targetRel] ?? []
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
      buildProcuraShowcaseProjection(
        pkg.manifest,
        pkg.manifestSha256,
        pkg.evidence,
      ),
    ),
    'utf8',
  )
  const receiptBuf = Buffer.from(
    serializeDeterministicJson(
      buildProcuraImportReceipt(pkg.manifest, pkg.manifestSha256),
    ),
    'utf8',
  )

  for (const [rel, buf] of [
    [PROCURA_GENERATED_FILES.projection, projectionBuf],
    [PROCURA_GENERATED_FILES.receipt, receiptBuf],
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
        const allowedBootstrap = PROCURA_BOOTSTRAP_GENERATED_HASHES[rel] ?? []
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
