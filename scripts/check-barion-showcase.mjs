import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

function sha256(bytes) {
  return createHash('sha256').update(bytes).digest('hex')
}

export async function checkBarionShowcase(
  root,
  {
    publicRoot = 'public',
    receiptPath = 'docs/barion-package-import.json',
    generatedPath = 'src/content/generated/barion-showcase.json',
    avpManifestPath = 'docs/barion-avp-manifest.json',
  } = {},
) {
  const receipt = JSON.parse(await readFile(receiptPath, 'utf8'))
  assert.equal(
    receipt.files?.length,
    9,
    'Barion import receipt must record 9 files',
  )
  const generated = JSON.parse(await readFile(generatedPath, 'utf8'))
  const avpManifest = JSON.parse(await readFile(avpManifestPath, 'utf8'))

  const pkgManifest = receipt.manifest
  const demo = pkgManifest.demo.url
  const testedShort = pkgManifest.revisions.testedRevision.slice(0, 7)
  const mediaShort = pkgManifest.revisions.mediaRevision.slice(0, 7)
  const homeShot = pkgManifest.screenshots.find((s) => s.role === 'home')
  const sourceShot = pkgManifest.screenshots.find((s) => s.role === 'source')
  assert(homeShot && sourceShot, 'Barion receipt missing home/source captures')
  const captureShort = homeShot.sourceBaseRevision.slice(0, 7)

  // Cross-file agreement between canonical receipt manifest and generated projection
  assert.equal(
    generated.manifestSha256,
    receipt.manifestSha256,
    'Generated barion-showcase.json manifestSha256 disagrees with import receipt',
  )
  assert.deepEqual(
    generated.packageSource,
    receipt.packageSource,
    'Generated barion-showcase.json packageSource disagrees with import receipt',
  )
  assert.equal(
    generated.repositoryUrl,
    pkgManifest.repositoryUrl,
    'Generated barion-showcase.json repositoryUrl disagrees with import receipt',
  )
  assert.equal(
    generated.demoUrl,
    demo,
    'Generated barion-showcase.json demoUrl disagrees with import receipt',
  )
  assert.equal(generated.resetSupported, pkgManifest.demo.resetSupported)
  assert.equal(generated.resetNote, pkgManifest.demo.resetNote)
  assert.deepEqual(generated.revisions, pkgManifest.revisions)
  assert.equal(generated.avp.durationSeconds, pkgManifest.avp.durationSeconds)
  assert.equal(
    generated.avp.resolution,
    `${pkgManifest.avp.width}×${pkgManifest.avp.height}`,
  )
  assert.equal(generated.screenshots.length, pkgManifest.screenshots.length)
  for (const shot of pkgManifest.screenshots) {
    const genShot = generated.screenshots.find((s) => s.role === shot.role)
    assert(genShot, `Generated projection missing screenshot role ${shot.role}`)
    assert.equal(genShot.width, shot.width)
    assert.equal(genShot.height, shot.height)
    assert.equal(genShot.capturedAt, shot.capturedAt)
    assert.equal(genShot.priorDisplayDate, shot.priorDisplayDate)
    assert.equal(genShot.sourceBaseRevision, shot.sourceBaseRevision)
    assert.equal(genShot.sourceWorkingTree, shot.sourceWorkingTree)
  }

  for (const page of ['index.html', 'projects.html', 'projects/barion.html']) {
    const html = await readFile(resolve(root, page), 'utf8')
    assert(html.includes(`href="${demo}"`), `${page}: live Barion link missing`)
  }

  const html = await readFile(resolve(root, 'projects/barion.html'), 'utf8')
  assert(
    html.includes('Try Barion in your browser'),
    'Barion visitor showcase heading missing',
  )
  assert(
    html.includes('isolated browser OPFS SQLite') &&
      html.includes('without an account') &&
      html.includes('Optional sign-in'),
    'Barion visitor boundary copy missing',
  )
  assert(
    html.includes(`href="${generated.avp.transcriptHref}"`) &&
      html.includes(`href="${generated.avp.src}"`) &&
      html.includes(generated.avp.durationLabel) &&
      html.includes(`href="${generated.repositoryUrl}"`),
    'Barion AVP or repository links disagree with generated showcase metadata',
  )
  assert(
    html.includes('Historical local') && html.includes(captureShort),
    `Barion static captures must carry historical ${captureShort} attribution`,
  )
  assert(
    !html.includes('84 Jest &amp; pytest suites') &&
      !html.includes('84 Jest & pytest suites'),
    'Barion case study must not combine Jest and pytest under a single 84 suite count',
  )

  // Verify public <-> dist raw-byte parity for verification record & cross-file facts.
  const evFile = receipt.files.find((f) => f.role === 'verification')
  assert(evFile, 'Barion receipt missing verification file mapping')
  const evRel = evFile.portfolioUrl.slice(1)
  const [pubRecordBytes, distRecordBytes] = await Promise.all([
    readFile(resolve(publicRoot, evRel)),
    readFile(resolve(root, evRel)),
  ])
  assert.equal(
    sha256(distRecordBytes),
    sha256(pubRecordBytes),
    'Barion verification record public <-> dist hash mismatch',
  )
  assert.equal(
    sha256(distRecordBytes),
    evFile.sha256,
    'Barion verification record receipt SHA-256 mismatch',
  )
  const recordText = distRecordBytes.toString('utf8')
  assert(
    !/(?:postgres(?:ql)?:\/\/|[a-z]:[\\/]users[\\/]|bearer\s+[a-z0-9._-]+)/i.test(
      recordText,
    ),
    'Barion public evidence contains private environment or credential material',
  )
  const record = JSON.parse(recordText)
  assert.equal(record.demoUrl, demo)
  assert.equal(record.executedOn, generated.evidenceSummary.executedOn)
  assert.equal(record.baseCommit, generated.evidenceSummary.baseCommit)
  assert.equal(record.baseCommit, pkgManifest.revisions.testedRevision)
  assert.equal(
    record.result.frontendSuitesPassed,
    generated.evidenceSummary.frontendSuitesPassed,
  )
  assert.equal(
    record.result.frontendTestsPassed,
    generated.evidenceSummary.frontendTestsPassed,
    'Generated barion-showcase.json frontendTestsPassed disagrees with verification JSON',
  )
  assert.equal(
    record.result.backendTestsPassed,
    generated.evidenceSummary.backendTestsPassed,
    'Generated barion-showcase.json backendTestsPassed disagrees with verification JSON',
  )
  assert.equal(
    record.result.backendTestsSkipped,
    generated.evidenceSummary.backendTestsSkipped,
  )
  assert.equal(record.liveHeaders.crossOriginIsolated, true)
  assert(
    html.includes(
      `${record.result.frontendSuitesPassed} frontend Jest suites`,
    ) &&
      html.includes(String(record.result.frontendTestsPassed)) &&
      html.includes(String(record.result.backendTestsPassed)) &&
      html.includes(testedShort) &&
      html.includes(mediaShort),
    'Built Barion case study disagrees with canonical metadata or verification JSON',
  )

  // Verify AVP manifest agrees with canonical mediaRevision/mediaDate and receipt AVP files
  assert.equal(avpManifest.assets.length, 5)
  assert.equal(avpManifest.demoUrl, demo)
  assert.equal(avpManifest.generatedOn, pkgManifest.revisions.mediaDate)
  assert.equal(
    avpManifest.sourceCommit,
    mediaShort,
    'Barion AVP manifest sourceCommit disagrees with canonical mediaRevision',
  )
  assert.equal(avpManifest.width, pkgManifest.avp.width)
  assert.equal(avpManifest.height, pkgManifest.avp.height)
  assert.equal(avpManifest.durationSeconds, pkgManifest.avp.durationSeconds)
  for (const asset of avpManifest.assets) {
    const receiptRow = receipt.files.find((f) => f.portfolioUrl === asset.path)
    assert(receiptRow, `Barion receipt missing AVP asset ${asset.path}`)
    assert.equal(asset.bytes, receiptRow.bytes)
    assert.equal(asset.sha256, receiptRow.sha256)
  }

  for (const file of receipt.files) {
    const rel = file.portfolioUrl.slice(1)
    const [pubBytes, distBytes] = await Promise.all([
      readFile(resolve(publicRoot, rel)),
      readFile(resolve(root, rel)),
    ])
    assert.equal(
      sha256(pubBytes),
      file.sha256,
      `Receipt public mismatch: ${file.targetPath}`,
    )
    assert.equal(
      sha256(distBytes),
      file.sha256,
      `Receipt dist mismatch: ${file.portfolioUrl}`,
    )
    assert.equal(distBytes.length, file.bytes)
  }

  const distSidecarBytes = await readFile(
    resolve(root, 'demos/barion/media/metadata.json'),
  )
  assert(
    !distSidecarBytes.includes(0x0d),
    'Barion dist metadata.json must remain UTF-8 LF (contains CR byte)',
  )
  const sidecar = JSON.parse(distSidecarBytes.toString('utf8'))
  for (const asset of avpManifest.assets) {
    const entry = sidecar.assets.find((item) => item.path === asset.path)
    assert(entry, `Barion metadata.json missing ${asset.path}`)
    assert.equal(
      entry.bytes,
      asset.bytes,
      `Barion metadata.json stale bytes for ${asset.path}`,
    )
    assert.equal(
      entry.sha256,
      asset.sha256,
      `Barion metadata.json stale sha256 for ${asset.path}`,
    )
  }

  console.log(
    'PASS: Barion live links, isolated storage boundaries, cross-file metadata/revision agreement, AVP asset hashes, LF sidecar, and 9-file canonical import receipt parity.',
  )
}
