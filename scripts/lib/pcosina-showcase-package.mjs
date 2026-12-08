import assert from 'node:assert/strict'
import { readFile, realpath, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import {
  applyStagedWritesWithRollback,
  assertCanonicalJsonSerialization,
  assertExactKeys,
  DATE_ONLY_RE,
  GIT_SHA_RE,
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

export const PCOSINA_REPO_URL = 'https://github.com/slvcn-jsh/PCOSina'

export const PCOSINA_ROLE_MAPPINGS = Object.freeze({
  avp: {
    sourcePath: 'media/pcosina-avp.mp4',
    portfolioPath: 'public/demos/pcosina/media/pcosina-avp.mp4',
    publicUrl: '/demos/pcosina/media/pcosina-avp.mp4',
    encoding: 'binary',
    transform: 'none',
  },
  poster: {
    sourcePath: 'media/poster.jpg',
    portfolioPath: 'public/demos/pcosina/media/poster.jpg',
    publicUrl: '/demos/pcosina/media/poster.jpg',
    encoding: 'binary',
    transform: 'none',
  },
  captions: {
    sourcePath: 'media/walkthrough.vtt',
    portfolioPath: 'public/demos/pcosina/media/walkthrough.vtt',
    publicUrl: '/demos/pcosina/media/walkthrough.vtt',
    encoding: 'utf8-lf',
    transform: 'none',
  },
  stylesheet: {
    sourcePath: 'media/overview.css',
    portfolioPath: 'public/demos/pcosina/media/overview.css',
    publicUrl: '/demos/pcosina/media/overview.css',
    encoding: 'utf8-lf',
    transform: 'none',
  },
  transcript: {
    sourcePath: 'transcript.html',
    portfolioPath: 'public/demos/pcosina/transcript.html',
    publicUrl: '/demos/pcosina/transcript.html',
    encoding: 'utf8-lf',
    transform: 'none',
  },
  metadata: {
    sourcePath: 'media/metadata.json',
    portfolioPath: 'public/demos/pcosina/media/metadata.json',
    publicUrl: '/demos/pcosina/media/metadata.json',
    encoding: 'utf8-lf',
    transform: 'none',
  },
  'screenshot-grocery': {
    sourcePath: 'captures/pcosina-grocery.webp',
    portfolioPath: 'public/images/pcosina-grocery.webp',
    publicUrl: '/images/pcosina-grocery.webp',
    encoding: 'binary',
    transform: 'none',
  },
  'screenshot-plan': {
    sourcePath: 'captures/pcosina-plan.webp',
    portfolioPath: 'public/images/pcosina-plan.webp',
    publicUrl: '/images/pcosina-plan.webp',
    encoding: 'binary',
    transform: 'none',
  },
  verification: {
    sourcePath: 'evidence/verification.json',
    portfolioPath: 'public/evidence/pcosina-preview-verification.json',
    publicUrl: '/evidence/pcosina-preview-verification.json',
    encoding: 'utf8-lf',
    transform: 'none',
  },
})

export const PCOSINA_GENERATED_FILES = Object.freeze({
  showcase: 'src/content/generated/pcosina-showcase.json',
  receipt: 'docs/pcosina-package-import.json',
})

// Pre-intake tracked asset hashes permitted once before canonical receipt creation.
export const PCOSINA_BOOTSTRAP_TARGET_HASHES = Object.freeze({
  'public/images/pcosina-grocery.webp': [
    '0f0f2ec8c5c5abe7c3f9db77d717dd1d649e239f1694a3ac7ff3eedd1c1575fd',
  ],
  'public/images/pcosina-plan.webp': [
    'f8dfbf9e46981930b3b332b1b5c36b9288ff5c9a12fccd57400fe14434d33ae4',
  ],
  'public/demos/pcosina/media/pcosina-avp.mp4': [
    '91628c96aa34ac711e623d28ca70a8a0b534d2dd001b71e61999bd313f2683e3',
  ],
  'public/demos/pcosina/media/poster.jpg': [
    '481d96b59aef83587b94ae8116d9ec08ab35ad0d2d96ec7450754caf1b6ea86a',
  ],
  'public/evidence/pcosina-preview-verification.json': [
    '1719cf5090a84e14812a225d1b30e662ea8af4764ca3ce3f106d58be771f4c28',
    '02e905b9d4e804af83641db3670a51b012fe7e7fb2b4f324b49d74a875d7ff2c',
  ],
  'public/demos/pcosina/media/metadata.json': [
    'f0d92203e4c06b7893c2bf95c0f60a0826fdcf224d2f336807f6ee7aab8044ca',
    'a97c9299d2885ffe9e252bdf17d2f93c20648de2568d0b3f1f40006afd9aa6cb',
  ],
  'public/demos/pcosina/media/overview.css': [
    '9bd163eeffa548c43aa5859a6ae66fd4412e9b481ecdbf48e9099ad68a61ff68',
    '951535ff0b0302ea367b5d4affbfb98a698ffc0a1b5ed2476ed418e123ffb18f',
  ],
  'public/demos/pcosina/transcript.html': [
    'a7feacf10724e93fae417f7eb27054b5b1629a9939f2b078acb6386205c72903',
    '77d5ff50689ec48949590a06ad8b5b9f1e3d1cf53de342849a471431eaf59831',
  ],
})

const CONTROL_FILES = new Set(['README.md', 'manifest.json'])

const FORBIDDEN_SECRET_PATTERNS = [
  {
    name: 'database connection string',
    pattern: /postgres(?:ql)?:\/\//i,
  },
  {
    name: 'Windows user path',
    pattern: /[a-z]:\\users\\/i,
  },
  {
    name: 'POSIX home path',
    pattern: /\/(?:Users|home)\/[^\s"'`]+/i,
  },
  {
    name: 'bearer credential',
    pattern: /\bbearer\s+[a-z0-9._-]{8,}/i,
  },
  {
    name: 'API key material',
    pattern: /AIza[0-9A-Za-z_-]{20,}/,
  },
  {
    name: 'private key block',
    pattern: /BEGIN [A-Z ]*PRIVATE KEY/,
  },
  {
    name: 'private sister repo link',
    pattern:
      /github\.com\/slvcn-jsh\/(?:FocusLoop|ResolveOps|procura|freshkeep)/i,
  },
]

function assertNoPrivateOrSecretLeaks(text, label) {
  for (const rule of FORBIDDEN_SECRET_PATTERNS) {
    assert(
      !rule.pattern.test(text),
      `${label}: forbidden ${rule.name} detected`,
    )
  }
}

function parseVttTimestamp(ts, label) {
  const match = /^(\d{2}):(\d{2}):(\d{2})\.(\d{3})$/.exec(ts)
  assert(match, `${label}: invalid VTT timestamp ${ts}`)
  const hours = Number(match[1])
  const minutes = Number(match[2])
  const seconds = Number(match[3])
  const millis = Number(match[4])
  assert(
    minutes < 60 && seconds < 60,
    `${label}: out-of-range VTT timestamp ${ts}`,
  )
  return hours * 3600 + minutes * 60 + seconds + millis / 1000
}

function parseVttCues(vttText) {
  assert(
    vttText.startsWith('WEBVTT\n') || vttText.startsWith('WEBVTT\r\n'),
    'media/walkthrough.vtt must begin with WEBVTT',
  )
  const blocks = vttText.trim().split(/\n\s*\n/)
  const cues = []
  let previousEnd = -1
  for (const block of blocks) {
    const lines = block.split('\n').filter((line) => line.length > 0)
    if (lines[0] === 'WEBVTT' || lines[0]?.startsWith('NOTE')) continue
    const timingIdx = lines.findIndex((line) => line.includes('-->'))
    assert(timingIdx >= 0, `Invalid VTT cue block: ${block}`)
    const timingMatch = /^(\S+)\s+-->\s+(\S+)$/.exec(lines[timingIdx].trim())
    assert(timingMatch, `Invalid VTT cue timing line: ${lines[timingIdx]}`)
    const start = parseVttTimestamp(timingMatch[1], 'walkthrough.vtt')
    const end = parseVttTimestamp(timingMatch[2], 'walkthrough.vtt')
    assert(end > start, `VTT cue end must exceed start: ${lines[timingIdx]}`)
    assert(
      start >= previousEnd - 0.001,
      `Overlapping or out-of-order VTT cue: ${lines[timingIdx]}`,
    )
    previousEnd = end
    const textLines = lines.slice(timingIdx + 1)
    assert(
      textLines.length > 0 && textLines.length <= 2,
      `VTT cue must have 1-2 lines: ${lines[timingIdx]}`,
    )
    cues.push({ start, end, text: textLines.join(' ').trim() })
  }
  return cues
}

function normalizeSpoken(text) {
  return text
    .replace(/&#x27;/g, "'")
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
}

function computeChangesSha256(sourceInputs) {
  const joined = sourceInputs
    .map((entry) => `${entry.path}:${entry.sha256}\n`)
    .join('')
  return sha256Hex(Buffer.from(joined, 'utf8'))
}

function assertPreservedGates(gates, label) {
  assertExactKeys(
    gates,
    ['FocusLoop-WebKit-transcript', 'P5-L01', 'P7-LINK', 'P7-LINUX'],
    label,
  )
  assert.match(gates['P5-L01'], /DEFERRED.*PRESERVED/i)
  assert.match(gates['FocusLoop-WebKit-transcript'], /DOCUMENTED LIMITATION/i)
  assert.match(gates['P7-LINK'], /OPEN.*UNVERIFIED.*RELEASE-BLOCKING/i)
  assert.match(gates['P7-LINUX'], /OPEN.*UNVERIFIED.*RELEASE-BLOCKING/i)
}

export function validatePcosinaManifestV1(manifest) {
  assertExactKeys(
    manifest,
    [
      'schemaVersion',
      'projectSlug',
      'sourcePublic',
      'packageSource',
      'metadata',
      'gates',
      'files',
    ],
    'manifest',
  )
  assert.equal(manifest.schemaVersion, 1, 'manifest: unsupported schemaVersion')
  assert.equal(manifest.projectSlug, 'pcosina', 'manifest: unexpected slug')
  assert.equal(
    manifest.sourcePublic,
    true,
    'manifest: expected sourcePublic=true',
  )

  const ps = manifest.packageSource
  assertExactKeys(
    ps,
    [
      'baselineRevision',
      'workingTree',
      'publishedSourceCommitVerified',
      'sourceInputs',
      'changesSha256',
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
  assert.equal(
    typeof ps.publishedSourceCommitVerified,
    'boolean',
    'packageSource.publishedSourceCommitVerified must be boolean',
  )
  if (ps.workingTree === 'modified') {
    assert.equal(
      ps.publishedSourceCommitVerified,
      false,
      'modified snapshot must not claim publishedSourceCommitVerified',
    )
  }
  assert(
    Array.isArray(ps.sourceInputs) && ps.sourceInputs.length > 0,
    'packageSource.sourceInputs must be non-empty array',
  )
  let prevPath = ''
  for (const item of ps.sourceInputs) {
    assertExactKeys(item, ['path', 'bytes', 'sha256'], 'sourceInputs[]')
    assert(
      typeof item.path === 'string' &&
        item.path.length > 0 &&
        !item.path.startsWith('/') &&
        !item.path.includes('\\') &&
        !item.path.includes('..'),
      `sourceInputs invalid path: ${item.path}`,
    )
    assert(
      prevPath === '' || prevPath < item.path,
      `sourceInputs must be strictly sorted and unique (${prevPath} vs ${item.path})`,
    )
    prevPath = item.path
    assert(
      !/^(?:\.env|web\/dist\/|output\/phase6\/)|^(?:manifest\.json|README\.md)$/i.test(
        item.path,
      ),
      `sourceInputs contains forbidden control/build path: ${item.path}`,
    )
    assert(Number.isInteger(item.bytes) && item.bytes >= 0)
    assert.match(item.sha256, SHA256_RE)
  }
  assert.match(
    ps.changesSha256,
    SHA256_RE,
    'packageSource.changesSha256 invalid',
  )
  assert.equal(
    computeChangesSha256(ps.sourceInputs),
    ps.changesSha256,
    'packageSource.changesSha256 does not match sourceInputs digest',
  )

  assertExactKeys(
    manifest.metadata,
    ['sourcePath', 'bytes', 'sha256'],
    'manifest.metadata',
  )
  assertPreservedGates(manifest.gates, 'manifest.gates')

  assert(Array.isArray(manifest.files), 'manifest.files must be an array')
  const expectedRoles = Object.keys(PCOSINA_ROLE_MAPPINGS).sort()
  assert.equal(
    manifest.files.length,
    expectedRoles.length,
    `manifest.files must declare ${expectedRoles.length} payloads`,
  )
  const seenRoles = new Set()
  const seenSources = new Set()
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
      `files[${row?.role}]`,
    )
    const spec = PCOSINA_ROLE_MAPPINGS[row.role]
    assert(spec, `manifest.files: unknown role ${row.role}`)
    assert(
      !seenRoles.has(row.role),
      `manifest.files: duplicate role ${row.role}`,
    )
    seenRoles.add(row.role)
    assert(
      !seenSources.has(row.sourcePath),
      `duplicate sourcePath ${row.sourcePath}`,
    )
    seenSources.add(row.sourcePath)
    assert.equal(row.sourcePath, spec.sourcePath)
    assert.equal(row.portfolioPath, spec.publicUrl)
    assert.equal(row.encoding, spec.encoding)
    assert.equal(row.transform, spec.transform)
    assert(Number.isInteger(row.bytes) && row.bytes > 0)
    assert.match(row.sha256, SHA256_RE)
  }
  assert.deepEqual([...seenRoles].sort(), expectedRoles)

  const metadataRow = manifest.files.find((f) => f.role === 'metadata')
  assert.equal(manifest.metadata.sourcePath, metadataRow.sourcePath)
  assert.equal(manifest.metadata.bytes, metadataRow.bytes)
  assert.equal(manifest.metadata.sha256, metadataRow.sha256)
}

function validateCrossFileSemantics(
  manifest,
  metadata,
  vttText,
  htmlText,
  verification,
) {
  assertNoPrivateOrSecretLeaks(htmlText, 'transcript.html')
  assert(
    !/<script\b/i.test(htmlText),
    'transcript.html must not contain scripts',
  )

  assert.equal(
    metadata.schemaVersion,
    1,
    'metadata.json schemaVersion mismatch',
  )
  assert.equal(
    metadata.projectSlug,
    'pcosina',
    'metadata.json projectSlug mismatch',
  )
  assert.equal(
    metadata.sourcePublic,
    true,
    'metadata.json sourcePublic mismatch',
  )
  assert.equal(metadata.source?.repository, PCOSINA_REPO_URL)
  assert.equal(
    metadata.source?.publicBaselineRevision,
    manifest.packageSource.baselineRevision,
    'metadata.json publicBaselineRevision mismatch',
  )
  assert.equal(metadata.source?.currentUncommittedInputsPublished, false)

  assert.equal(
    metadata.revisions?.producerBaseline,
    manifest.packageSource.baselineRevision,
    'metadata.revisions.producerBaseline mismatch',
  )
  assert.equal(metadata.revisions?.observedDeployedRevision, null)
  assert.equal(metadata.revisions?.observedDeployedAt, null)
  assert.deepEqual(metadata.gates, manifest.gates, 'metadata.gates mismatch')

  assert.equal(metadata.avp?.status, 'approved-retained')
  assert.equal(metadata.avp?.width, 1920)
  assert.equal(metadata.avp?.height, 1080)
  assert.equal(metadata.avp?.durationSeconds, 160)
  assert.equal(metadata.avp?.src, '/demos/pcosina/media/pcosina-avp.mp4')
  assert.equal(metadata.avp?.poster, '/demos/pcosina/media/poster.jpg')
  assert.equal(metadata.avp?.captions?.mode, 'webvtt-and-burned-in')
  assert.equal(
    metadata.avp?.captions?.vttSrc,
    '/demos/pcosina/media/walkthrough.vtt',
  )
  assert.equal(
    metadata.avp?.captions?.transcriptHref,
    '/demos/pcosina/transcript.html',
  )
  assert.equal(metadata.avp?.captions?.isVerbatimTranscript, true)

  assert.deepEqual(metadata.provenance?.captures?.dimensions, [784, 1745])
  assert.equal(metadata.provenance?.captures?.originalsRecovered, false)
  assert.equal(metadata.provenance?.film?.regenerated, false)
  assert.equal(metadata.provenance?.poster?.regenerated, false)
  assert.equal(metadata.accessibility?.independentListeningReviewed, false)
  assert.equal(metadata.accessibility?.fullSoundAuditCompleted, false)

  const narration = metadata.accessibility?.narration
  assert(
    narration && Array.isArray(narration.cues) && narration.cues.length > 0,
  )
  assert.equal(narration.language, 'en')
  assert.equal(narration.durationSeconds, 160)
  let prevNarEnd = -1
  for (const cue of narration.cues) {
    assert(
      typeof cue.start === 'number' &&
        typeof cue.end === 'number' &&
        cue.end > cue.start &&
        cue.start >= prevNarEnd - 0.001 &&
        cue.end <= 160,
      `Invalid narration cue interval: ${JSON.stringify(cue)}`,
    )
    assert(typeof cue.text === 'string' && cue.text.trim().length > 0)
    prevNarEnd = cue.end
  }

  assert.equal(
    metadata.demo?.kind,
    'separately-hosted-genuine-browser-companion',
  )
  assert.equal(metadata.demo?.configurationVariable, 'PCOSINA_PREVIEW_URL')
  assert.equal(metadata.demo?.previewUrl, null)
  assert.equal(metadata.demo?.simulation, false)
  assert.equal(metadata.demo?.nativeParityVerified, false)
  assert.equal(metadata.demo?.resetSupported, true)

  assert.equal(metadata.ownership?.researchTeam, 'Quadrant')
  assert.equal(
    metadata.ownership?.soleDeveloperClaim,
    false,
    'PCOSina ownership must not claim soleDeveloperClaim',
  )
  assert(
    Array.isArray(metadata.ownership?.researchAuthors) &&
      metadata.ownership.researchAuthors.includes('Joshua E. Salvacion') &&
      metadata.ownership.researchAuthors.length >= 4,
    'metadata.ownership.researchAuthors incomplete',
  )

  const vttCues = parseVttCues(vttText)
  assert(
    vttCues.length >= narration.cues.length,
    `walkthrough.vtt cue count (${vttCues.length}) below narration count (${narration.cues.length})`,
  )
  assert(
    vttCues[vttCues.length - 1].end <= 160,
    'walkthrough.vtt cue extends past 160s video duration',
  )
  const vttJoined = normalizeSpoken(vttCues.map((c) => c.text).join(' '))
  const narJoined = normalizeSpoken(narration.cues.map((c) => c.text).join(' '))
  assert.equal(
    vttJoined,
    narJoined,
    'walkthrough.vtt spoken text disagrees with metadata narration cues',
  )

  assert(
    htmlText.includes('media/overview.css'),
    'transcript.html missing stylesheet link',
  )
  assert(
    htmlText.includes('/projects/pcosina#product'),
    'transcript.html missing /projects/pcosina#product back link',
  )
  assert(
    htmlText.includes('media/pcosina-avp.mp4'),
    'transcript.html missing film link',
  )
  assert(
    htmlText.includes('media/walkthrough.vtt'),
    'transcript.html missing VTT link',
  )
  assert(
    htmlText.includes('Quadrant'),
    'transcript.html missing Quadrant research attribution',
  )
  assert(
    /independent human listening/i.test(htmlText) &&
      /sound audit/i.test(htmlText),
    'transcript.html missing pending listening/sound audit disclosure',
  )
  const liMatches = [...htmlText.matchAll(/<li>[\s\S]*?<\/li>/g)]
  assert.equal(
    liMatches.length,
    narration.cues.length,
    `transcript.html utterance count (${liMatches.length}) must match metadata (${narration.cues.length})`,
  )
  for (let i = 0; i < narration.cues.length; i++) {
    const plainLi = normalizeSpoken(liMatches[i][0].replace(/<[^>]+>/g, ' '))
    const expectedLine = normalizeSpoken(narration.cues[i].text)
    assert(
      plainLi.includes(expectedLine),
      `transcript.html item ${i + 1} disagrees with narration cue: ${plainLi}`,
    )
  }

  assert.equal(verification.schemaVersion, 1, 'verification.json schemaVersion')
  assert.equal(verification.projectSlug, 'pcosina', 'verification.json slug')
  assert.match(verification.executedOn, DATE_ONLY_RE, 'verification.executedOn')
  assert.equal(
    verification.testedSource?.baselineRevision,
    manifest.packageSource.baselineRevision,
    'verification.json baselineRevision mismatch',
  )
  assert.equal(
    verification.testedSource?.changesSha256,
    manifest.packageSource.changesSha256,
    'verification.json changesSha256 mismatch',
  )
  assert.equal(
    verification.testedSource?.workingTree,
    manifest.packageSource.workingTree,
    'verification.json workingTree mismatch',
  )
  assert.equal(verification.deployment?.deploymentPerformed, false)
  assert.equal(verification.deployment?.observedDeployedRevision, null)
  assert.equal(verification.deployment?.observedAt, null)
  assert.equal(verification.current?.androidDeviceVerified, false)
  assert.equal(verification.current?.consumerIntakeVerified, false)
  assert.equal(verification.current?.hostedLivePlanningVerified, false)
  assert.deepEqual(
    verification.gates,
    manifest.gates,
    'verification.json gates mismatch',
  )
  const webCheck = verification.current?.checks?.find(
    (c) => c.command === 'npm test -- --run' && c.status === 'passed',
  )
  const pyCheck = verification.current?.checks?.find(
    (c) => /pytest/.test(c.command ?? '') && c.status === 'passed',
  )
  assert(
    webCheck &&
      Number.isInteger(webCheck.testsPassed) &&
      webCheck.testsPassed > 0,
  )
  assert(
    pyCheck && Number.isInteger(pyCheck.testsPassed) && pyCheck.testsPassed > 0,
  )
}

export async function loadAndValidatePcosinaPackage(sourceDir) {
  const sourceReal = await realpath(resolve(sourceDir))
  const foundFiles = await walkRegularPackageFiles(sourceReal, sourceReal)
  const expectedFiles = [
    ...CONTROL_FILES,
    ...Object.values(PCOSINA_ROLE_MAPPINGS).map((s) => s.sourcePath),
  ].sort()

  for (const rel of foundFiles) {
    assert(
      expectedFiles.includes(rel),
      `Unexpected extra file in package: ${rel}`,
    )
  }
  for (const rel of expectedFiles) {
    assert(foundFiles.includes(rel), `Missing required package file: ${rel}`)
  }

  const readmeAbs = await resolveSafeWithin(
    sourceReal,
    'README.md',
    'README.md',
  )
  const readmeText = validateTextEncoding(
    await readFile(readmeAbs),
    'utf8-lf',
    'README.md',
  )
  assertNoPrivateOrSecretLeaks(readmeText, 'README.md')

  const manifestAbs = await resolveSafeWithin(
    sourceReal,
    'manifest.json',
    'manifest.json',
  )
  const manifestRaw = await readFile(manifestAbs)
  const manifestText = validateTextEncoding(
    manifestRaw,
    'utf8-lf',
    'manifest.json',
  )
  const manifest = JSON.parse(manifestText)
  assertCanonicalJsonSerialization(
    manifestRaw,
    manifestText,
    manifest,
    'manifest.json',
  )
  validatePcosinaManifestV1(manifest)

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
    if (decoded !== null) {
      assertNoPrivateOrSecretLeaks(decoded, row.sourcePath)
    }
    payloads.set(row.role, { row, bytes, digest, decoded })
  }

  const metadata = JSON.parse(payloads.get('metadata').decoded)
  const verification = JSON.parse(payloads.get('verification').decoded)
  assert.equal(
    metadata.accessibility?.narration?.mediaSha256,
    payloads.get('avp').digest,
    'metadata.json narration mediaSha256 disagrees with media/pcosina-avp.mp4',
  )

  validateCrossFileSemantics(
    manifest,
    metadata,
    payloads.get('captions').decoded,
    payloads.get('transcript').decoded,
    verification,
  )

  return {
    sourceReal,
    manifestRaw,
    manifestSha256: sha256Hex(manifestRaw),
    manifest,
    payloads,
    metadata,
    verification,
  }
}

export function buildPcosinaShowcaseProjection(
  manifest,
  metadata,
  verification,
) {
  const avpRow = manifest.files.find((f) => f.role === 'avp')
  const avpMb = (avpRow.bytes / (1024 * 1024)).toFixed(1)
  const webCheck = verification.current.checks.find(
    (c) => c.command === 'npm test -- --run',
  )
  const pyCheck = verification.current.checks.find((c) =>
    /pytest/.test(c.command ?? ''),
  )
  const durationRounded = Math.round(metadata.avp.durationSeconds)

  return {
    schemaVersion: manifest.schemaVersion,
    projectSlug: manifest.projectSlug,
    sourcePublic: manifest.sourcePublic,
    repositoryUrl: metadata.source.repository,
    publicBaselineRevision: metadata.source.publicBaselineRevision,
    workingTree: manifest.packageSource.workingTree,
    publishedSourceCommitVerified:
      manifest.packageSource.publishedSourceCommitVerified,
    revisions: {
      testedRevision: verification.testedSource.baselineRevision,
      testedDate: verification.executedOn,
      historicalHostingCorrection:
        metadata.revisions.historicalHostingCorrection,
      mediaRevision: metadata.revisions.mediaRevision,
      mediaDate: metadata.provenance.film.preparedOn,
      observedDeployedRevision: metadata.revisions.observedDeployedRevision,
      observedDeployedAt: metadata.revisions.observedDeployedAt,
      captureRevision: metadata.revisions.captureRevision,
    },
    avp: {
      status: metadata.avp.status,
      src: metadata.avp.src,
      poster: metadata.avp.poster,
      vttSrc: metadata.avp.captions.vttSrc,
      transcriptHref: metadata.avp.captions.transcriptHref,
      width: metadata.avp.width,
      height: metadata.avp.height,
      durationSeconds: metadata.avp.durationSeconds,
      durationLabel: `${durationRounded} seconds`,
      resolution: `${metadata.avp.width}×${metadata.avp.height}`,
      fileSizeLabel: `${avpMb} MB`,
      kind: metadata.avp.kind,
      masterFilename: metadata.provenance.film.masterFilename,
      preparedOn: metadata.provenance.film.preparedOn,
      isVerbatimTranscript: metadata.avp.captions.isVerbatimTranscript,
      independentListeningReviewed:
        metadata.accessibility.independentListeningReviewed,
      fullSoundAuditCompleted: metadata.accessibility.fullSoundAuditCompleted,
      utteranceCount: metadata.accessibility.narration.cues.length,
      rightsNote: metadata.provenance.rights,
    },
    demo: {
      kind: metadata.demo.kind,
      configurationVariable: metadata.demo.configurationVariable,
      query: metadata.demo.query,
      persistence: metadata.demo.persistence,
      resetSupported: metadata.demo.resetSupported,
      resetNote: metadata.demo.resetNote,
      acceptanceScope: metadata.demo.acceptanceScope,
      limits: metadata.demo.limits,
      liveRequirements: metadata.demo.liveRequirements,
      unconfiguredFallback: metadata.demo.unconfiguredFallback,
    },
    screenshots: [
      {
        role: 'plan',
        portfolioUrl: PCOSINA_ROLE_MAPPINGS['screenshot-plan'].publicUrl,
        width: metadata.provenance.captures.dimensions[0],
        height: metadata.provenance.captures.dimensions[1],
        originalsRecovered: metadata.provenance.captures.originalsRecovered,
      },
      {
        role: 'grocery',
        portfolioUrl: PCOSINA_ROLE_MAPPINGS['screenshot-grocery'].publicUrl,
        width: metadata.provenance.captures.dimensions[0],
        height: metadata.provenance.captures.dimensions[1],
        originalsRecovered: metadata.provenance.captures.originalsRecovered,
      },
    ],
    ownership: {
      soleDeveloperClaim: metadata.ownership.soleDeveloperClaim,
      projectCredit: metadata.ownership.projectCredit,
      researchTeam: metadata.ownership.researchTeam,
      researchAuthors: metadata.ownership.researchAuthors,
      individual: metadata.ownership.individual,
      recognition: metadata.ownership.recognition,
    },
    evidenceSummary: {
      url: PCOSINA_ROLE_MAPPINGS.verification.publicUrl,
      executedOn: verification.executedOn,
      baselineRevision: verification.testedSource.baselineRevision,
      webTestFiles: webCheck.testFiles,
      webTestsPassed: webCheck.testsPassed,
      backendTestsPassed: pyCheck.testsPassed,
      hostedLivePlanningVerified:
        verification.current.hostedLivePlanningVerified,
      androidDeviceVerified: verification.current.androidDeviceVerified,
    },
  }
}

export function buildPcosinaImportReceipt(manifest, manifestSha256) {
  return {
    schemaVersion: manifest.schemaVersion,
    projectSlug: manifest.projectSlug,
    manifestSha256,
    packageSource: {
      baselineRevision: manifest.packageSource.baselineRevision,
      workingTree: manifest.packageSource.workingTree,
      publishedSourceCommitVerified:
        manifest.packageSource.publishedSourceCommitVerified,
      sourceInputsCount: manifest.packageSource.sourceInputs.length,
      changesSha256: manifest.packageSource.changesSha256,
    },
    manifest,
    files: manifest.files.map((row) => ({
      role: row.role,
      sourcePath: row.sourcePath,
      targetPath: PCOSINA_ROLE_MAPPINGS[row.role].portfolioPath,
      portfolioUrl: row.portfolioPath,
      bytes: row.bytes,
      sha256: row.sha256,
      encoding: row.encoding,
      transform: row.transform,
    })),
    generatedOutputs: [
      PCOSINA_GENERATED_FILES.showcase,
      PCOSINA_GENERATED_FILES.receipt,
    ],
  }
}

async function validateAndReconstructPcosinaPriorState(
  rootReal,
  previousReceiptBuf,
) {
  let previousReceipt
  try {
    const receiptText = validateTextEncoding(
      previousReceiptBuf,
      'utf8-lf',
      'prior receipt',
    )
    previousReceipt = JSON.parse(receiptText)
  } catch (error) {
    throw new Error(
      `Refusing intake: prior canonical receipt ${PCOSINA_GENERATED_FILES.receipt} is invalid (${error.message})`,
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
  validatePcosinaManifestV1(previousReceipt.manifest)

  const expectedManifestSha = sha256Hex(
    Buffer.from(serializeDeterministicJson(previousReceipt.manifest), 'utf8'),
  )
  assert.equal(
    previousReceipt.manifestSha256,
    expectedManifestSha,
    `Refusing to overwrite modified prior receipt ${PCOSINA_GENERATED_FILES.receipt}: manifestSha256 mismatch`,
  )

  const expectedReceiptBuf = Buffer.from(
    serializeDeterministicJson(
      buildPcosinaImportReceipt(
        previousReceipt.manifest,
        previousReceipt.manifestSha256,
      ),
    ),
    'utf8',
  )
  assert.equal(
    sha256Hex(previousReceiptBuf),
    sha256Hex(expectedReceiptBuf),
    `Refusing to overwrite independently edited canonical receipt ${PCOSINA_GENERATED_FILES.receipt}`,
  )

  assert.equal(
    previousReceipt.files.length,
    previousReceipt.manifest.files.length,
    'Prior receipt files length mismatch',
  )

  const priorPayloads = new Map()
  for (let i = 0; i < previousReceipt.manifest.files.length; i++) {
    const mRow = previousReceipt.manifest.files[i]
    const rRow = previousReceipt.files[i]
    const spec = PCOSINA_ROLE_MAPPINGS[mRow.role]
    assert.equal(
      rRow.role,
      mRow.role,
      `Refusing intake: prior receipt row ${i} role mismatch`,
    )
    assert.equal(rRow.targetPath, spec.portfolioPath)
    assert.equal(rRow.bytes, mRow.bytes)
    assert.equal(rRow.sha256, mRow.sha256)

    const priorTargetAbs = await resolveSafeDestinationWithin(
      rootReal,
      rRow.targetPath,
      `prior target ${rRow.role}`,
    )
    const priorTargetBuf = await readIfExists(priorTargetAbs)
    assert(
      priorTargetBuf !== null &&
        priorTargetBuf.length === mRow.bytes &&
        sha256Hex(priorTargetBuf) === mRow.sha256,
      `Refusing intake: prior payload ${rRow.targetPath} missing or modified relative to prior manifest`,
    )
    priorPayloads.set(mRow.role, priorTargetBuf)
  }

  const priorMeta = JSON.parse(
    validateTextEncoding(
      priorPayloads.get('metadata'),
      'utf8-lf',
      'prior metadata',
    ),
  )
  const priorVerification = JSON.parse(
    validateTextEncoding(
      priorPayloads.get('verification'),
      'utf8-lf',
      'prior verification',
    ),
  )
  const priorVtt = validateTextEncoding(
    priorPayloads.get('captions'),
    'utf8-lf',
    'prior captions',
  )
  const priorHtml = validateTextEncoding(
    priorPayloads.get('transcript'),
    'utf8-lf',
    'prior transcript',
  )
  assert.equal(
    priorMeta.accessibility?.narration?.mediaSha256,
    sha256Hex(priorPayloads.get('avp')),
    'Refusing intake: prior metadata disagrees with prior avp bytes',
  )
  validateCrossFileSemantics(
    previousReceipt.manifest,
    priorMeta,
    priorVtt,
    priorHtml,
    priorVerification,
  )

  const expectedPrevGenerated = {
    [PCOSINA_GENERATED_FILES.showcase]: sha256Hex(
      Buffer.from(
        serializeDeterministicJson(
          buildPcosinaShowcaseProjection(
            previousReceipt.manifest,
            priorMeta,
            priorVerification,
          ),
        ),
        'utf8',
      ),
    ),
    [PCOSINA_GENERATED_FILES.receipt]: sha256Hex(expectedReceiptBuf),
  }

  return { previousReceipt, expectedPrevGenerated }
}

export async function importPcosinaShowcase({
  sourceDir,
  portfolioRoot = process.cwd(),
  dryRun = false,
  injectWriteFailureAt = null,
  writeStageFile = writeFile,
}) {
  const pkg = await loadAndValidatePcosinaPackage(sourceDir)
  const rootReal = await realpath(resolve(portfolioRoot))

  const receiptAbs = await resolveSafeDestinationWithin(
    rootReal,
    PCOSINA_GENERATED_FILES.receipt,
    'prior receipt',
  )
  const previousReceiptBuf = await readIfExists(receiptAbs)
  const priorState = previousReceiptBuf
    ? await validateAndReconstructPcosinaPriorState(
        rootReal,
        previousReceiptBuf,
      )
    : null
  const previousReceipt = priorState ? priorState.previousReceipt : null

  const writes = []
  for (const row of pkg.manifest.files) {
    const targetRel = PCOSINA_ROLE_MAPPINGS[row.role].portfolioPath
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
        const expectedPrev = previousReceipt.manifest.files.find(
          (item) => item.role === row.role,
        )?.sha256
        assert.equal(
          existingHash,
          expectedPrev,
          `Refusing to overwrite independently edited target ${targetRel}`,
        )
      } else {
        const allowedBootstrap =
          PCOSINA_BOOTSTRAP_TARGET_HASHES[targetRel] ?? []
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

  const showcaseBuf = Buffer.from(
    serializeDeterministicJson(
      buildPcosinaShowcaseProjection(
        pkg.manifest,
        pkg.metadata,
        pkg.verification,
      ),
    ),
    'utf8',
  )
  const receiptBuf = Buffer.from(
    serializeDeterministicJson(
      buildPcosinaImportReceipt(pkg.manifest, pkg.manifestSha256),
    ),
    'utf8',
  )

  for (const [rel, buf] of [
    [PCOSINA_GENERATED_FILES.showcase, showcaseBuf],
    [PCOSINA_GENERATED_FILES.receipt, receiptBuf],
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
      assert(
        priorState,
        `Refusing to overwrite unowned generated file ${rel} (${existingHash})`,
      )
      assert.equal(
        existingHash,
        priorState.expectedPrevGenerated[rel],
        `Refusing to overwrite independently edited generated file ${rel}`,
      )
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
