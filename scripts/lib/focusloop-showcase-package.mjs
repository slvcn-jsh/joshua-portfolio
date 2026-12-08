import assert from 'node:assert/strict'
import { readFile, realpath, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import {
  mountFocusLoopHtml,
  unmountFocusLoopHtml,
} from '../mount-focusloop.mjs'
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

export const FOCUSLOOP_ROLE_MAPPINGS = Object.freeze({
  'demo-module': {
    sourcePath: 'app.mjs',
    portfolioPath: 'public/demos/focusloop/app.mjs',
    publicUrl: '/demos/focusloop/app.mjs',
    encoding: 'utf8-lf',
    transform: 'none',
  },
  logo: {
    sourcePath: 'assets/loop.svg',
    portfolioPath: 'public/demos/focusloop/assets/loop.svg',
    publicUrl: '/demos/focusloop/assets/loop.svg',
    encoding: 'utf8-lf',
    transform: 'none',
  },
  'native-active': {
    sourcePath: 'assets/native-active.webp',
    portfolioPath: 'public/demos/focusloop/assets/native-active.webp',
    publicUrl: '/demos/focusloop/assets/native-active.webp',
    encoding: 'binary',
    transform: 'none',
  },
  'native-expanded': {
    sourcePath: 'assets/native-expanded.webp',
    portfolioPath: 'public/demos/focusloop/assets/native-expanded.webp',
    publicUrl: '/demos/focusloop/assets/native-expanded.webp',
    encoding: 'binary',
    transform: 'none',
  },
  'native-home': {
    sourcePath: 'assets/native-home.webp',
    portfolioPath: 'public/demos/focusloop/assets/native-home.webp',
    publicUrl: '/demos/focusloop/assets/native-home.webp',
    encoding: 'binary',
    transform: 'none',
  },
  'capture-provenance': {
    sourcePath: 'assets/provenance.json',
    portfolioPath: 'public/demos/focusloop/assets/provenance.json',
    publicUrl: '/demos/focusloop/assets/provenance.json',
    encoding: 'utf8-lf',
    transform: 'none',
  },
  'screenshot-home': {
    sourcePath: 'captures/focusloop-home.webp',
    portfolioPath: 'public/images/projects/focusloop-home.webp',
    publicUrl: '/images/projects/focusloop-home.webp',
    encoding: 'binary',
    transform: 'none',
  },
  'screenshot-session': {
    sourcePath: 'captures/focusloop-session.webp',
    portfolioPath: 'public/images/projects/focusloop-session.webp',
    publicUrl: '/images/projects/focusloop-session.webp',
    encoding: 'binary',
    transform: 'none',
  },
  demo: {
    sourcePath: 'demo.html',
    portfolioPath: 'public/demos/focusloop/demo.html',
    publicUrl: '/demos/focusloop/demo.html',
    encoding: 'utf8-lf',
    transform: 'focusloop-html-mount-v1',
  },
  verification: {
    sourcePath: 'evidence/focusloop-verification.json',
    portfolioPath: 'public/evidence/focusloop-verification.json',
    publicUrl: '/evidence/focusloop-verification.json',
    encoding: 'utf8-lf',
    transform: 'none',
  },
  page: {
    sourcePath: 'index.html',
    portfolioPath: 'public/demos/focusloop/index.html',
    publicUrl: '/demos/focusloop/index.html',
    encoding: 'utf8-lf',
    transform: 'focusloop-html-mount-v1',
  },
  metadata: {
    sourcePath: 'media/build-info.json',
    portfolioPath: 'public/demos/focusloop/media/build-info.json',
    publicUrl: '/demos/focusloop/media/build-info.json',
    encoding: 'utf8-lf',
    transform: 'none',
  },
  transcript: {
    sourcePath: 'media/transcript.html',
    portfolioPath: 'public/demos/focusloop/media/transcript.html',
    publicUrl: '/demos/focusloop/media/transcript.html',
    encoding: 'utf8-lf',
    transform: 'focusloop-html-mount-v1',
  },
  'transcript-markdown': {
    sourcePath: 'media/transcript.md',
    portfolioPath: 'public/demos/focusloop/media/transcript.md',
    publicUrl: '/demos/focusloop/media/transcript.md',
    encoding: 'utf8-lf',
    transform: 'none',
  },
  poster: {
    sourcePath: 'media/walkthrough-poster.jpg',
    portfolioPath: 'public/demos/focusloop/media/walkthrough-poster.jpg',
    publicUrl: '/demos/focusloop/media/walkthrough-poster.jpg',
    encoding: 'binary',
    transform: 'none',
  },
  avp: {
    sourcePath: 'media/walkthrough.mp4',
    portfolioPath: 'public/demos/focusloop/media/walkthrough.mp4',
    publicUrl: '/demos/focusloop/media/walkthrough.mp4',
    encoding: 'binary',
    transform: 'none',
  },
  captions: {
    sourcePath: 'media/walkthrough.vtt',
    portfolioPath: 'public/demos/focusloop/media/walkthrough.vtt',
    publicUrl: '/demos/focusloop/media/walkthrough.vtt',
    encoding: 'utf8-lf',
    transform: 'none',
  },
  compatibility: {
    sourcePath: 'milestone.json',
    portfolioPath: 'public/demos/focusloop/milestone.json',
    publicUrl: '/demos/focusloop/milestone.json',
    encoding: 'utf8-lf',
    transform: 'none',
  },
  'model-module': {
    sourcePath: 'session.mjs',
    portfolioPath: 'public/demos/focusloop/session.mjs',
    publicUrl: '/demos/focusloop/session.mjs',
    encoding: 'utf8-lf',
    transform: 'none',
  },
  'showcase-module': {
    sourcePath: 'site.mjs',
    portfolioPath: 'public/demos/focusloop/site.mjs',
    publicUrl: '/demos/focusloop/site.mjs',
    encoding: 'utf8-lf',
    transform: 'none',
  },
  stylesheet: {
    sourcePath: 'styles.css',
    portfolioPath: 'public/demos/focusloop/styles.css',
    publicUrl: '/demos/focusloop/styles.css',
    encoding: 'utf8-lf',
    transform: 'none',
  },
})

export const BOOTSTRAP_FOCUSLOOP_TARGET_HASHES = Object.freeze({
  'public/demos/focusloop/app.mjs': [
    '7238b3cf9f898fe459de3f2d8440e0b697eb16db2f5b81321947da4295ebbbca',
  ],
  'public/demos/focusloop/assets/loop.svg': [
    '0e8f88328ebc2188b67f66ee17cf8cce5e1c8630616ea59376fe0983f0d2f0d8',
  ],
  'public/demos/focusloop/assets/native-active.webp': [
    '3efb955a5861431c7c4085b986cdc84aadf65b14e9063d0c2ee5c0150f524a88',
  ],
  'public/demos/focusloop/assets/native-expanded.webp': [
    'b89eb3417372ef20ab6eb61d15450787609df44b243f5ad5bfe47acf46216c16',
  ],
  'public/demos/focusloop/assets/native-home.webp': [
    '55a93747cd69cb9627d439bb38e0452d4316c9e02bedfadc1d2aa81c401fc4a1',
  ],
  'public/demos/focusloop/assets/provenance.json': [
    'c5a7be61624d04bd20ecea0622dc6f70acea5340c4addda940b97b4dc03a0ce4',
  ],
  'public/images/projects/focusloop-home.webp': [
    '4c376dc596e7b1791fc30ba6fa7bd5868e722e87f1bc9eeabf3cfbb3927296c5',
  ],
  'public/images/projects/focusloop-session.webp': [
    '8dc95f26ca29e970644f4b02a9b7885fe25c1d4fb9be4b9727a4d045cfa31de4',
  ],
  'public/demos/focusloop/demo.html': [
    '4aad69914d7e2682bdb5086d504d5ac14e81a7f7635f2f10f9ce5896f87a781b',
  ],
  'public/demos/focusloop/index.html': [
    '24da39e62550f1d7fa490d520b3bc1c850e02d2984b7fbe3f2b8e51866888cde',
  ],
  'public/demos/focusloop/media/build-info.json': [
    '918c5f2c2ffb2011f669f51297f4ec8be150e96d96cc4af8b1bff1f737c92573',
  ],
  'public/demos/focusloop/media/transcript.md': [
    'f081997f980d8816ae0f3b2677127c7b8f71ef3eca7c1d08eb1476c408264e25',
  ],
  'public/demos/focusloop/media/walkthrough-poster.jpg': [
    '6df849831f88d94d656375512745eef76d66ced0b6be0f10405cbbd82ea56f44',
  ],
  'public/demos/focusloop/media/walkthrough.mp4': [
    'be5effc45232d6a79446d626b89a4a6499174b61a150221d0348af9a83219c30',
  ],
  'public/demos/focusloop/media/walkthrough.vtt': [
    'e9469412f3489581a9c0fc410d8583b3ad4720ba881ceb7be172f28526a7de22',
  ],
  'public/demos/focusloop/milestone.json': [
    '3144182b5e815257595dce1a025d3159454dac907c313138cfe1fb6b7d2ff2b0',
  ],
  'public/demos/focusloop/session.mjs': [
    'd2c1ced9762fe100f7387faff292da76065bd2e1b0eb1c8a4d48a7a935a6525e',
  ],
  'public/demos/focusloop/site.mjs': [
    'd31c2989c4218310f239aeb36f356a9768d8939cc0fa86e1563b6ac60f06256f',
  ],
  'public/demos/focusloop/styles.css': [
    '9fc8e6061044cfb79dab115a9b11bda84629ff4b0333237b2aeb864cd5247d79',
  ],
})

export const BOOTSTRAP_FOCUSLOOP_GENERATED_HASHES = Object.freeze({
  'docs/focusloop-showcase-manifest.json': [
    '6a5d1582f344c4d75583da46804bd04e2325cbf0b69986e0a559514ff65a5616',
  ],
  'src/content/focusloop-milestone.json': [
    '90c654c11740fe75b11d152ba44693733d1c888ef6e32536b45bfa12a0d88f59',
  ],
})

export const FOCUSLOOP_GENERATED_FILES = Object.freeze({
  projection: 'src/content/generated/focusloop-showcase.json',
  milestone: 'src/content/focusloop-milestone.json',
  compatManifest: 'docs/focusloop-showcase-manifest.json',
  receipt: 'docs/focusloop-package-import.json',
})

const CONTROL_FILES = new Set(['README.md', 'manifest.json'])
const FOCUSLOOP_REPOSITORY_URL = 'https://github.com/slvcn-jsh/FocusLoop'
const EXPECTED_FILE_COUNT = Object.keys(FOCUSLOOP_ROLE_MAPPINGS).length
const EXPECTED_GATES = Object.freeze({
  'P5-L01': 'DEFERRED / DOCUMENTED LIMITATION',
  'P7-LINUX': 'OPEN / UNVERIFIED / RELEASE-BLOCKING',
  'P7-LINK': 'OPEN / UNVERIFIED / RELEASE-BLOCKING',
})

function assertNoPrivateOrSecretLeaks(text, label) {
  assert(
    !/github\.com\/slvcn-jsh\/(?:freshkeep|resolveops|procura)/i.test(text),
    `${label}: private sister repository URL forbidden`,
  )
  assert(
    !/(?:postgres(?:ql)?:\/\/|[a-z]:[\\/]users[\\/]|bearer\s+[a-z0-9._-]|adb\s+-s\s+|dev\.focusloop\.spike|\bSM-F946B\b)/i.test(
      text,
    ),
    `${label}: private local path, credential, device identifier, or applicationId forbidden`,
  )
}

export function validateFocusLoopManifestV1(
  manifest,
  { allowLegacyPrivate = false } = {},
) {
  const isLegacyPrivate = allowLegacyPrivate && manifest?.sourcePublic === false
  assertExactKeys(
    manifest,
    [
      'schemaVersion',
      'projectSlug',
      'sourcePublic',
      ...(isLegacyPrivate ? [] : ['repositoryUrl']),
      'packageSource',
      'android',
      'preview',
      'revisions',
      'developmentBaseline',
      'demo',
      'avp',
      'screenshots',
      'evidence',
      'files',
      'migration',
      'gates',
    ],
    'manifest',
  )
  assert.equal(manifest.schemaVersion, 1, 'manifest: unsupported schemaVersion')
  assert.equal(
    manifest.projectSlug,
    'focusloop',
    'manifest: unexpected projectSlug',
  )
  if (isLegacyPrivate) {
    assert.equal(
      manifest.sourcePublic,
      false,
      'manifest: legacy focusloop sourcePublic must be false',
    )
    assert(
      !('repositoryUrl' in manifest),
      'manifest: private repositoryUrl is forbidden for legacy focusloop receipt',
    )
  } else {
    assert.equal(
      manifest.sourcePublic,
      true,
      'manifest: focusloop sourcePublic must be true',
    )
    assert.equal(
      manifest.repositoryUrl,
      FOCUSLOOP_REPOSITORY_URL,
      `manifest: repositoryUrl must equal ${FOCUSLOOP_REPOSITORY_URL}`,
    )
  }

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
  assert.deepEqual(
    ps.sourceInputs,
    [...ps.sourceInputs].sort(),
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
      'artifactFirstCommittedAtRevision',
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
  assert.equal(
    rev.observedDeployedRevision,
    null,
    'revisions.observedDeployedRevision must be null for focusloop',
  )
  assert.equal(
    rev.observedDeployedAt,
    null,
    'revisions.observedDeployedAt must be null when revision is null',
  )
  assert.match(
    rev.artifactFirstCommittedAtRevision,
    GIT_SHA_RE,
    'revisions.artifactFirstCommittedAtRevision must be 40-char Git SHA',
  )
  assert(
    typeof rev.attributionNote === 'string' && rev.attributionNote.length > 10,
  )

  const devBase = manifest.developmentBaseline
  assertExactKeys(
    devBase,
    [
      'observedOn',
      'remoteBranch',
      'remoteRevision',
      'localDevelopmentRevision',
      'localDevelopmentVersion',
      'included',
      'note',
    ],
    'developmentBaseline',
  )
  assert.match(devBase.observedOn, DATE_ONLY_RE)
  assert.equal(typeof devBase.remoteBranch, 'string')
  assert.match(devBase.remoteRevision, GIT_SHA_RE)
  assert.match(devBase.localDevelopmentRevision, GIT_SHA_RE)
  assert.equal(typeof devBase.localDevelopmentVersion, 'string')
  assert.equal(
    devBase.included,
    false,
    'developmentBaseline.included must be false',
  )
  assert(typeof devBase.note === 'string' && devBase.note.length > 10)

  const demo = manifest.demo
  assertExactKeys(
    demo,
    [
      'kind',
      'previewType',
      'embedUrl',
      'fullViewUrl',
      'overviewUrl',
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
  assert.equal(demo.previewType, 'browser-simulation')
  assert.equal(demo.embedUrl, '/demos/focusloop/demo.html')
  assert.equal(demo.fullViewUrl, '/demos/focusloop/demo.html')
  assert.equal(demo.overviewUrl, '/demos/focusloop/index.html')
  assert(typeof demo.embedTitle === 'string' && demo.embedTitle.length > 10)
  assert.equal(demo.persistence, 'memory-only')
  assert.equal(demo.resetSupported, true)
  assert(
    Number.isInteger(demo.embedHeight) && demo.embedHeight >= 600,
    'demo.embedHeight must be an integer >= 600',
  )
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
      'assemblyDate',
      'capturedAt',
      'captions',
      'chapters',
      'caveat',
    ],
    'avp',
  )
  assert.equal(avp.status, 'approved')
  assert.equal(avp.src, '/demos/focusloop/media/walkthrough.mp4')
  assert.equal(avp.poster, '/demos/focusloop/media/walkthrough-poster.jpg')
  assert(
    typeof avp.durationSeconds === 'number' &&
      Number.isFinite(avp.durationSeconds) &&
      avp.durationSeconds > 60,
  )
  assert.equal(avp.width, 1280)
  assert.equal(avp.height, 720)
  assert.equal(avp.provenanceKind, 'native-screen-state-sequence')
  assert.equal(avp.narrationKind, 'synthetic-speech')
  if (avp.generatedAt !== null) assert.match(avp.generatedAt, ISO_TIME_RE)
  assert.match(avp.assemblyDate, DATE_ONLY_RE)
  if (avp.capturedAt !== null) assert.match(avp.capturedAt, ISO_TIME_RE)
  assertExactKeys(
    avp.captions,
    ['mode', 'vttSrc', 'transcriptHref', 'isVerbatimTranscript'],
    'avp.captions',
  )
  assert.equal(avp.captions.mode, 'webvtt')
  assert.equal(avp.captions.vttSrc, '/demos/focusloop/media/walkthrough.vtt')
  assert.equal(
    avp.captions.transcriptHref,
    '/demos/focusloop/media/transcript.html',
  )
  assert.equal(avp.captions.isVerbatimTranscript, true)
  assert(Array.isArray(avp.chapters) && avp.chapters.length === 8)
  for (const ch of avp.chapters) {
    assertExactKeys(
      ch,
      [
        'id',
        'title',
        'narration',
        'startSeconds',
        'durationSeconds',
        'source',
        'sourceSha256',
        'captureTime',
        'note',
      ],
      `avp.chapters[${ch?.id ?? 'unknown'}]`,
    )
    assert(typeof ch.narration === 'string' && ch.narration.length > 10)
    if (ch.sourceSha256 !== null) assert.match(ch.sourceSha256, SHA256_RE)
    if (ch.captureTime !== null) assert.match(ch.captureTime, ISO_TIME_RE)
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
        'sourceBaseRevision',
        'sourceWorkingTree',
        'contentCompatibleAncestor',
        'origin',
        'reviewDate',
        'attributionNote',
      ],
      `screenshots[${shot?.role ?? 'unknown'}]`,
    )
    assert(
      shot.role === 'home' || shot.role === 'session',
      `Unexpected screenshot role: ${shot.role}`,
    )
    assert(!seenShotRoles.has(shot.role))
    seenShotRoles.add(shot.role)
    assert.equal(
      shot.file,
      FOCUSLOOP_ROLE_MAPPINGS[`screenshot-${shot.role}`].sourcePath,
    )
    assert.equal(shot.width, 945)
    assert.equal(shot.height, 2176)
    assert.equal(shot.captureMethod, 'synthetic-native-capture')
    if (shot.capturedAt !== null) assert.match(shot.capturedAt, ISO_TIME_RE)
    assertSafeRelativePath(shot.source, `screenshots[${shot.role}].source`)
    if (shot.sourceSha256 !== null) assert.match(shot.sourceSha256, SHA256_RE)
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
    assert.match(shot.reviewDate, DATE_ONLY_RE)
    assert(
      typeof shot.attributionNote === 'string' &&
        shot.attributionNote.length > 10,
    )
  }

  const ev = manifest.evidence
  assertExactKeys(
    ev,
    [
      'src',
      'kind',
      'executedOn',
      'testedRevision',
      'currentProducerBaseline',
      'record',
    ],
    'evidence',
  )
  assert.equal(ev.src, '/evidence/focusloop-verification.json')
  assert.equal(ev.kind, 'sanitized-historical-native-and-producer-attribution')
  assert.equal(ev.executedOn, rev.testedDate)
  assert.equal(ev.testedRevision, rev.testedRevision)
  assert.equal(ev.currentProducerBaseline, ps.baselineRevision)
  assert.equal(ev.record, 'evidence/focusloop-verification.json')

  assertExactKeys(
    manifest.migration,
    ['policy', 'textDerivatives'],
    'migration',
  )
  assert(
    typeof manifest.migration.policy === 'string' &&
      manifest.migration.policy.length > 10,
  )
  assert(
    Array.isArray(manifest.migration.textDerivatives) &&
      manifest.migration.textDerivatives.length === 4,
    'migration.textDerivatives must declare 4 migrated CRLF files',
  )
  for (const td of manifest.migration.textDerivatives) {
    assertExactKeys(
      td,
      [
        'sourcePath',
        'kind',
        'original',
        'output',
        'historicalGit',
        'crlfPairs',
      ],
      `migration.textDerivatives[${td?.sourcePath ?? 'unknown'}]`,
    )
    assert.equal(td.kind, 'CRLF-to-LF-export-only')
    for (const block of [td.original, td.output, td.historicalGit]) {
      assertExactKeys(block, ['bytes', 'sha256'], 'migration.hashEntry')
      assert(Number.isInteger(block.bytes) && block.bytes > 0)
      assert.match(block.sha256, SHA256_RE)
    }
    assert(Number.isInteger(td.crlfPairs) && td.crlfPairs > 0)
  }

  assertExactKeys(manifest.gates, ['P5-L01', 'P7-LINUX', 'P7-LINK'], 'gates')
  assert.deepEqual(manifest.gates, EXPECTED_GATES, 'manifest.gates mismatch')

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
    const spec = FOCUSLOOP_ROLE_MAPPINGS[row.role]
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

function verifyFocusLoopBundleDependencies(mountedFiles) {
  const expectedNames = new Set(
    mountedFiles
      .filter((f) => f.targetPath.startsWith('public/demos/focusloop/'))
      .map((f) => f.sourcePath),
  )
  const htmlTextsByRel = new Map()
  for (const item of mountedFiles) {
    if (!item.sourcePath.endsWith('.html')) continue
    htmlTextsByRel.set(item.sourcePath, item.mountedBytes.toString('utf8'))
  }
  for (const item of mountedFiles) {
    if (!/\.(?:html|mjs)$/.test(item.sourcePath)) continue
    const text = item.mountedBytes.toString('utf8')
    assertNoPrivateOrSecretLeaks(text, item.sourcePath)
    const refs = item.sourcePath.endsWith('.html')
      ? [...text.matchAll(/(?:href|src|poster)="([^"]+)"/g)].map((m) => m[1])
      : [...text.matchAll(/(?:from\s+|import\s*)['"]([^'"]+)['"]/g)].map(
          (m) => m[1],
        )
    for (const ref of refs) {
      const target = new URL(ref, `https://bundle.example/${item.sourcePath}`)
      assert.equal(
        target.origin,
        'https://bundle.example',
        `Remote dependency forbidden in ${item.sourcePath}: ${ref}`,
      )
      const rel =
        target.pathname.replace(/^\/demos\/focusloop\//, '/').slice(1) ||
        'index.html'
      assert(
        expectedNames.has(rel),
        `Undeclared FocusLoop bundle dependency in ${item.sourcePath}: ${ref}`,
      )
      if (target.hash && htmlTextsByRel.has(rel)) {
        const frag = target.hash.slice(1)
        assert(
          htmlTextsByRel.get(rel).includes(`id="${frag}"`),
          `Missing FocusLoop HTML fragment target ${ref} from ${item.sourcePath}`,
        )
      }
    }
  }
}

export async function loadAndValidateFocusLoopPackage(sourceDir) {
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
  validateFocusLoopManifestV1(manifest)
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

    const spec = FOCUSLOOP_ROLE_MAPPINGS[row.role]
    let mountedBytes = bytes
    if (spec.transform === 'focusloop-html-mount-v1') {
      assert(
        !/\b(?:href|src|poster)="\/demos\/focusloop\//i.test(decoded),
        `${row.sourcePath}: source HTML must be portable/unmounted before focusloop-html-mount-v1`,
      )
      mountedBytes = Buffer.from(
        mountFocusLoopHtml(decoded, spec.sourcePath),
        'utf8',
      )
      assert.equal(
        unmountFocusLoopHtml(mountedBytes.toString('utf8'), spec.sourcePath),
        decoded,
        `${row.sourcePath}: focusloop-html-mount-v1 round-trip invertibility check failed`,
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

  verifyFocusLoopBundleDependencies(mountedFiles)

  const milestone = JSON.parse(payloads.get('compatibility').decoded)
  assert.equal(milestone.showcaseVersion, manifest.preview.showcaseVersion)
  assert.equal(milestone.nativeVersion, manifest.android.version)
  assert.equal(milestone.sourceCommit, manifest.android.sourceCommit)
  assert.equal(milestone.updated, manifest.preview.updated)
  assert.equal(milestone.nativeEvidenceDate, manifest.revisions.testedDate)

  const buildInfo = JSON.parse(payloads.get('metadata').decoded)
  assert.equal(buildInfo.sourceCommit, milestone.sourceCommit)
  assert.equal(buildInfo.nativeVersion, milestone.nativeVersion)
  assert.equal(buildInfo.updated, milestone.updated)
  assert.equal(
    Number(buildInfo.probe?.format?.duration),
    manifest.avp.durationSeconds,
    'media/build-info.json duration disagrees with manifest.avp.durationSeconds',
  )
  assert.equal(
    Number(buildInfo.probe?.format?.size),
    payloads.get('avp').bytes.length,
    'media/build-info.json probe size disagrees with AVP byte length',
  )
  const videoStream = buildInfo.probe?.streams?.find(
    (s) => s.codec_name === 'h264',
  )
  assert(videoStream, 'media/build-info.json missing h264 stream')
  assert.equal(videoStream.width, manifest.avp.width)
  assert.equal(videoStream.height, manifest.avp.height)

  const vtt = payloads.get('captions').decoded
  assert(
    vtt.startsWith('WEBVTT\n'),
    'media/walkthrough.vtt must begin with WEBVTT LF',
  )
  const cues = vtt.match(/-->/g) ?? []
  assert.equal(cues.length, 22, 'media/walkthrough.vtt must contain 22 cues')

  const transcriptHtml = payloads.get('transcript').decoded
  for (const ch of manifest.avp.chapters) {
    assert(
      transcriptHtml.includes(ch.narration),
      `media/transcript.html missing verbatim chapter narration for ${ch.id}`,
    )
  }

  const evidence = JSON.parse(payloads.get('verification').decoded)
  assert.equal(evidence.schemaVersion, 1)
  assert.equal(evidence.projectSlug, 'focusloop')
  assert.equal(evidence.kind, manifest.evidence.kind)
  assert.equal(
    evidence.historicalNative?.executedOn,
    manifest.revisions.testedDate,
  )
  assert.equal(evidence.historicalNative?.version, manifest.android.version)
  assert.equal(
    evidence.historicalNative?.testedRevision,
    manifest.revisions.testedRevision,
  )
  assert.equal(
    evidence.historicalNative?.documentationRevision,
    manifest.revisions.mediaRevision,
  )
  assert.equal(
    evidence.historicalNative?.jvm?.passed,
    36,
    'evidence jvm.passed must remain historical 36',
  )
  assert.equal(
    evidence.historicalNative?.instrumentation?.passed,
    26,
    'evidence instrumentation.passed must remain historical 26',
  )
  assert.equal(
    evidence.currentProducer?.implementationBaseline,
    manifest.packageSource.baselineRevision,
  )
  assert.equal(
    evidence.currentProducer?.includedInputsSha256,
    manifest.packageSource.changesSha256,
  )
  assert.equal(evidence.deployment?.observedDeployedRevision, null)
  assert.deepEqual(evidence.gates, EXPECTED_GATES)

  for (const td of manifest.migration.textDerivatives) {
    const fileRow = manifest.files.find((f) => f.sourcePath === td.sourcePath)
    assert(
      fileRow,
      `migration.textDerivatives missing file row: ${td.sourcePath}`,
    )
    assert.equal(td.output.bytes, fileRow.bytes)
    assert.equal(td.output.sha256, fileRow.sha256)
  }

  return {
    sourceReal,
    manifestRaw,
    manifestSha256: sha256Hex(manifestRaw),
    manifest,
    payloads,
    mountedFiles,
    milestone,
    evidence,
  }
}

export function buildFocusLoopCompatManifest(manifest, mountedFiles) {
  const runtimeFiles = mountedFiles.filter((f) =>
    f.targetPath.startsWith('public/demos/focusloop/'),
  )
  return {
    schemaVersion: manifest.schemaVersion,
    projectSlug: manifest.projectSlug,
    manifestSha256: sha256Hex(
      Buffer.from(serializeDeterministicJson(manifest), 'utf8'),
    ),
    milestone: null,
    disclosure:
      'Separate browser simulation; native video uses independent synthetic test captures and local synthetic narration.',
    assets: runtimeFiles
      .map((f) => ({
        path: f.portfolioUrl,
        bytes: f.bytes,
        sha256: f.sha256,
        sourceSha256: f.sourceSha256,
      }))
      .sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0)),
  }
}

function buildFocusLoopCompatManifestWithMilestone(
  manifest,
  milestone,
  mountedFiles,
) {
  const base = buildFocusLoopCompatManifest(manifest, mountedFiles)
  return {
    ...base,
    milestone,
  }
}

export function buildFocusLoopLightweightProjection(
  manifest,
  mountedFiles,
  evidence,
) {
  const avpFile = mountedFiles.find((f) => f.role === 'avp')
  const durationRounded = Math.round(manifest.avp.durationSeconds)
  const sizeMb = (avpFile.bytes / (1000 * 1000)).toFixed(2)
  return {
    schemaVersion: manifest.schemaVersion,
    projectSlug: manifest.projectSlug,
    sourcePublic: manifest.sourcePublic,
    ...(manifest.sourcePublic ? { repositoryUrl: manifest.repositoryUrl } : {}),
    android: manifest.android,
    preview: manifest.preview,
    revisions: {
      testedRevision: manifest.revisions.testedRevision,
      testedDate: manifest.revisions.testedDate,
      mediaRevision: manifest.revisions.mediaRevision,
      mediaDate: manifest.revisions.mediaDate,
      observedDeployedRevision: manifest.revisions.observedDeployedRevision,
      observedDeployedAt: manifest.revisions.observedDeployedAt,
      attributionNote: manifest.revisions.attributionNote,
    },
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
      downloadLabel: `Download walkthrough (MP4, ${sizeMb} MB)`,
      provenanceKind: manifest.avp.provenanceKind,
      narrationKind: manifest.avp.narrationKind,
      assemblyDate: manifest.avp.assemblyDate,
      isVerbatimTranscript: manifest.avp.captions.isVerbatimTranscript,
      caveat: manifest.avp.caveat,
    },
    screenshots: manifest.screenshots.map((shot) => ({
      role: shot.role,
      portfolioUrl:
        FOCUSLOOP_ROLE_MAPPINGS[`screenshot-${shot.role}`].publicUrl,
      width: shot.width,
      height: shot.height,
      captureMethod: shot.captureMethod,
      reviewDate: shot.reviewDate,
    })),
    evidenceSummary: {
      url: manifest.evidence.src,
      executedOn: evidence.historicalNative.executedOn,
      testedRevision: evidence.historicalNative.testedRevision,
      documentationRevision: evidence.historicalNative.documentationRevision,
      jvmTestsPassed: evidence.historicalNative.jvm.passed,
      deviceTestsPassed: evidence.historicalNative.instrumentation.passed,
      lintErrors: evidence.historicalNative.lint.errors,
      lintWarnings: evidence.historicalNative.lint.warnings,
    },
  }
}

export function buildFocusLoopImportReceipt(
  manifest,
  manifestSha256,
  mountedFiles,
) {
  return {
    schemaVersion: manifest.schemaVersion,
    projectSlug: manifest.projectSlug,
    sourcePublic: manifest.sourcePublic,
    ...(manifest.sourcePublic ? { repositoryUrl: manifest.repositoryUrl } : {}),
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
      FOCUSLOOP_GENERATED_FILES.projection,
      FOCUSLOOP_GENERATED_FILES.milestone,
      FOCUSLOOP_GENERATED_FILES.compatManifest,
    ],
  }
}

async function validateAndReconstructFocusLoopPriorState(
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
      `Refusing intake: prior canonical receipt ${FOCUSLOOP_GENERATED_FILES.receipt} is invalid (${error.message})`,
      { cause: error },
    )
  }

  const isLegacyPrivate = previousReceipt?.sourcePublic === false
  assertExactKeys(
    previousReceipt,
    [
      'schemaVersion',
      'projectSlug',
      'sourcePublic',
      ...(isLegacyPrivate ? [] : ['repositoryUrl']),
      'manifestSha256',
      'packageSource',
      'manifest',
      'files',
      'generatedOutputs',
    ],
    'prior receipt',
  )
  validateFocusLoopManifestV1(previousReceipt.manifest, {
    allowLegacyPrivate: true,
  })
  assert.equal(
    previousReceipt.schemaVersion,
    1,
    'Prior receipt schemaVersion invalid',
  )
  assert.equal(
    previousReceipt.projectSlug,
    'focusloop',
    'Prior receipt projectSlug invalid',
  )
  assert.equal(
    previousReceipt.sourcePublic,
    previousReceipt.manifest.sourcePublic,
    'Prior receipt sourcePublic disagrees with manifest',
  )
  if (previousReceipt.sourcePublic) {
    assert.equal(
      previousReceipt.repositoryUrl,
      FOCUSLOOP_REPOSITORY_URL,
      'Prior receipt repositoryUrl invalid',
    )
  }

  const expectedManifestSha = sha256Hex(
    Buffer.from(serializeDeterministicJson(previousReceipt.manifest), 'utf8'),
  )
  assert.equal(
    previousReceipt.manifestSha256,
    expectedManifestSha,
    `Refusing to overwrite modified prior receipt ${FOCUSLOOP_GENERATED_FILES.receipt}: manifestSha256 mismatch`,
  )
  assert.deepEqual(
    previousReceipt.packageSource,
    previousReceipt.manifest.packageSource,
    `Refusing to overwrite modified prior receipt ${FOCUSLOOP_GENERATED_FILES.receipt}: packageSource mismatch`,
  )
  assert.deepEqual(
    previousReceipt.generatedOutputs,
    [
      FOCUSLOOP_GENERATED_FILES.projection,
      FOCUSLOOP_GENERATED_FILES.milestone,
      FOCUSLOOP_GENERATED_FILES.compatManifest,
    ],
    `Refusing to overwrite modified prior receipt ${FOCUSLOOP_GENERATED_FILES.receipt}: generatedOutputs mismatch`,
  )

  assert(
    Array.isArray(previousReceipt.files) &&
      previousReceipt.files.length === EXPECTED_FILE_COUNT,
    'Prior receipt files length invalid',
  )

  const reconstructedFiles = []
  for (let i = 0; i < previousReceipt.manifest.files.length; i++) {
    const row = previousReceipt.manifest.files[i]
    const spec = FOCUSLOOP_ROLE_MAPPINGS[row.role]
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
    if (spec.transform === 'focusloop-html-mount-v1') {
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
      const candidateSourceText = unmountFocusLoopHtml(
        diskMountedText,
        spec.sourcePath,
      )
      const candidateSourceBuf = Buffer.from(candidateSourceText, 'utf8')
      assert(
        candidateSourceBuf.length === row.bytes &&
          sha256Hex(candidateSourceBuf) === row.sha256,
        `Refusing to overwrite independently edited target ${spec.portfolioPath}: mounted HTML does not derive from prior manifest source ${row.sourcePath}`,
      )
      const expectedMountedBuf = Buffer.from(
        mountFocusLoopHtml(candidateSourceText, spec.sourcePath),
        'utf8',
      )
      assert(
        expectedMountedBuf.length === diskMountedBuf.length &&
          sha256Hex(expectedMountedBuf) === sha256Hex(diskMountedBuf),
        `Refusing to overwrite independently edited target ${spec.portfolioPath}: mounted HTML failed focusloop-html-mount-v1 round-trip`,
      )
      expectedBytes = expectedMountedBuf.length
      expectedSha256 = sha256Hex(expectedMountedBuf)
      assert(
        receiptRow.bytes === expectedBytes &&
          receiptRow.sha256 === expectedSha256,
        `Refusing to overwrite independently edited prior receipt ${FOCUSLOOP_GENERATED_FILES.receipt}: ${row.role} mounted bytes/sha256 disagree with verified prior mount`,
      )
    } else {
      assert.equal(
        receiptRow.bytes,
        expectedBytes,
        `Refusing to overwrite independently edited prior receipt ${FOCUSLOOP_GENERATED_FILES.receipt}: ${row.role} bytes mismatch`,
      )
      assert.equal(
        receiptRow.sha256,
        expectedSha256,
        `Refusing to overwrite independently edited prior receipt ${FOCUSLOOP_GENERATED_FILES.receipt}: ${row.role} sha256 mismatch`,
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
      buildFocusLoopImportReceipt(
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
    `Refusing to overwrite independently edited canonical receipt ${FOCUSLOOP_GENERATED_FILES.receipt}`,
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

  const priorMilestoneRow = reconstructedFiles.find(
    (item) => item.role === 'compatibility',
  )
  assert(
    priorMilestoneRow,
    'Prior receipt missing reconstructed milestone entry',
  )
  const priorMilestoneAbs = await resolveSafeDestinationWithin(
    rootReal,
    priorMilestoneRow.targetPath,
    'prior compatibility milestone',
  )
  const priorMilestoneBuf = await readIfExists(priorMilestoneAbs)
  assert(
    priorMilestoneBuf !== null &&
      sha256Hex(priorMilestoneBuf) === priorMilestoneRow.sha256,
    `Refusing intake: prior compatibility milestone ${priorMilestoneRow.targetPath} missing or modified relative to prior receipt`,
  )
  const priorMilestone = JSON.parse(priorMilestoneBuf.toString('utf8'))

  const expectedPrevGenerated = {
    [FOCUSLOOP_GENERATED_FILES.projection]: sha256Hex(
      Buffer.from(
        serializeDeterministicJson(
          buildFocusLoopLightweightProjection(
            previousReceipt.manifest,
            reconstructedFiles,
            priorEvidence,
          ),
        ),
        'utf8',
      ),
    ),
    [FOCUSLOOP_GENERATED_FILES.milestone]: sha256Hex(
      Buffer.from(serializeDeterministicJson(priorMilestone), 'utf8'),
    ),
    [FOCUSLOOP_GENERATED_FILES.compatManifest]: sha256Hex(
      Buffer.from(
        serializeDeterministicJson(
          buildFocusLoopCompatManifestWithMilestone(
            previousReceipt.manifest,
            priorMilestone,
            reconstructedFiles,
          ),
        ),
        'utf8',
      ),
    ),
    [FOCUSLOOP_GENERATED_FILES.receipt]: sha256Hex(expectedReceiptBuf),
  }

  const expectedPrevTargets = new Map(
    reconstructedFiles.map((item) => [item.targetPath, item.sha256]),
  )

  return { expectedPrevGenerated, expectedPrevTargets }
}

export async function importFocusLoopShowcase({
  sourceDir,
  portfolioRoot = process.cwd(),
  dryRun = false,
  injectWriteFailureAt = null,
  writeStageFile = writeFile,
}) {
  const pkg = await loadAndValidateFocusLoopPackage(sourceDir)
  const rootReal = await realpath(resolve(portfolioRoot))

  const receiptAbs = await resolveSafeDestinationWithin(
    rootReal,
    FOCUSLOOP_GENERATED_FILES.receipt,
    'prior receipt',
  )
  const previousReceiptBuf = await readIfExists(receiptAbs)
  const priorState = previousReceiptBuf
    ? await validateAndReconstructFocusLoopPriorState(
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
          BOOTSTRAP_FOCUSLOOP_TARGET_HASHES[fileItem.targetPath] ?? []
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
      buildFocusLoopLightweightProjection(
        pkg.manifest,
        pkg.mountedFiles,
        pkg.evidence,
      ),
    ),
    'utf8',
  )
  const milestoneBuf = Buffer.from(
    serializeDeterministicJson(pkg.milestone),
    'utf8',
  )
  const compatManifestBuf = Buffer.from(
    serializeDeterministicJson(
      buildFocusLoopCompatManifestWithMilestone(
        pkg.manifest,
        pkg.milestone,
        pkg.mountedFiles,
      ),
    ),
    'utf8',
  )
  const receiptBuf = Buffer.from(
    serializeDeterministicJson(
      buildFocusLoopImportReceipt(
        pkg.manifest,
        pkg.manifestSha256,
        pkg.mountedFiles,
      ),
    ),
    'utf8',
  )

  for (const [rel, buf] of [
    [FOCUSLOOP_GENERATED_FILES.projection, projectionBuf],
    [FOCUSLOOP_GENERATED_FILES.milestone, milestoneBuf],
    [FOCUSLOOP_GENERATED_FILES.compatManifest, compatManifestBuf],
    [FOCUSLOOP_GENERATED_FILES.receipt, receiptBuf],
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
        const allowedBootstrap = BOOTSTRAP_FOCUSLOOP_GENERATED_HASHES[rel] ?? []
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
