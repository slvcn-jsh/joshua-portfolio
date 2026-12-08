import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import { relative, resolve } from 'node:path'
import { createHash } from 'node:crypto'
import sharp from 'sharp'
import {
  buildProcuraImportReceipt,
  buildProcuraShowcaseProjection,
  PROCURA_ROLE_MAPPINGS,
  serializeDeterministicJson,
  sha256Hex,
  validateProcuraManifestV1,
} from './lib/procura-showcase-package.mjs'

const HISTORICAL_VERIFICATION_SHA256 =
  '5fda007d5079fdebbe4042d7ee11e5d8280c59747a8d9e138ab4f17cc66efcfb'

export async function checkProcuraShowcase(arg) {
  const options =
    typeof arg === 'string'
      ? { root: resolve(arg, 'demos/procura'), distRoot: resolve(arg) }
      : (arg ?? {})
  const {
    root = resolve('dist/demos/procura'),
    distRoot = resolve('dist'),
    publicRoot = resolve('public'),
    receiptPath = 'docs/procura-package-import.json',
    generatedPath = 'src/content/generated/procura-showcase.json',
  } = options

  const demo = 'https://procura-mauve.vercel.app'
  for (const page of ['index.html', 'projects.html', 'projects/procura.html']) {
    const html = await readFile(resolve(distRoot, page), 'utf8')
    assert(
      html.includes(`href="${demo}"`),
      `${page}: live Procura link missing`,
    )
    assert(
      !/github\.com\/slvcn-jsh\/procura/i.test(html),
      `${page}: private Procura repo link leaked`,
    )
  }

  const html = await readFile(
    resolve(distRoot, 'projects/procura.html'),
    'utf8',
  )
  assert(
    html.includes('Try the procurement workflow'),
    'Procura visitor guidance missing',
  )
  assert(
    !html.includes('Receiving and inventory are outside this persisted path'),
    'Obsolete Procura scope remains',
  )

  // Preserved historical Dec 5/6 verification record
  const [histPubBytes, histDistBytes] = await Promise.all([
    readFile(resolve(publicRoot, 'evidence/procura-verification.json')),
    readFile(resolve(distRoot, 'evidence/procura-verification.json')),
  ])
  assert.equal(
    createHash('sha256').update(histPubBytes).digest('hex'),
    HISTORICAL_VERIFICATION_SHA256,
    'Historical public/evidence/procura-verification.json hash drifted',
  )
  assert.equal(
    createHash('sha256').update(histDistBytes).digest('hex'),
    HISTORICAL_VERIFICATION_SHA256,
    'Historical dist/evidence/procura-verification.json hash drifted',
  )
  const recordText = histDistBytes.toString('utf8')
  assert(
    !/(?:postgres(?:ql)?:\/\/|[a-z]:[\\/]users[\\/]|procura_session=|Procura-Demo-Workspace-)/i.test(
      recordText,
    ),
    'Public evidence contains private environment or credential material',
  )
  const record = JSON.parse(recordText)
  assert.equal(record.demoUrl, demo)
  assert.equal(record.executedOn, '2026-12-05')
  assert.equal(record.localVerification.apiUnitAndPostgresqlTests.passed, 168)
  assert.equal(record.localVerification.ordinaryBrowserAssertions.passed, 245)
  assert.equal(record.liveVerification.totalChecks, 27)
  assert.equal(record.applicationRevision.publishedSourceCommitVerified, false)
  assert.equal(record.publicDemoBoundaries.privateVisitorIsolation, false)

  // Preserved Dec 6 media manifest & dimensions
  const manifest = JSON.parse(
    await readFile('docs/procura-media-manifest.json', 'utf8'),
  )
  assert.equal(manifest.assets.length, 2)
  for (const asset of manifest.assets) {
    assert(/^\/images\/projects\/procura-[a-z-]+\.webp$/.test(asset.path))
    const bytes = await readFile(resolve(distRoot, asset.path.slice(1)))
    assert.equal(
      createHash('sha256').update(bytes).digest('hex'),
      asset.sha256,
      `Capture hash: ${asset.path}`,
    )
    assert.equal(bytes.length, asset.bytes)
    const metadata = await sharp(bytes).metadata()
    assert.equal(metadata.width, asset.width)
    assert.equal(metadata.height, asset.height)
    assert.equal(metadata.format, 'webp')
  }

  // Canonical Phase 6 intake verification
  const [receiptRawBuf, generatedRawBuf] = await Promise.all([
    readFile(receiptPath),
    readFile(generatedPath),
  ])
  for (const [label, buf] of [
    ['receipt', receiptRawBuf],
    ['generatedProjection', generatedRawBuf],
  ]) {
    assert(
      !buf.includes(0x0d),
      `Procura generated JSON ${label} must preserve LF without CR bytes`,
    )
  }

  const receipt = JSON.parse(receiptRawBuf.toString('utf8'))
  const generated = JSON.parse(generatedRawBuf.toString('utf8'))
  validateProcuraManifestV1(receipt.manifest)

  const manifestSha = sha256Hex(
    Buffer.from(serializeDeterministicJson(receipt.manifest), 'utf8'),
  )
  assert.equal(receipt.manifestSha256, manifestSha)
  const expectedReceiptBuf = Buffer.from(
    serializeDeterministicJson(
      buildProcuraImportReceipt(receipt.manifest, receipt.manifestSha256),
    ),
    'utf8',
  )
  assert.equal(
    sha256Hex(receiptRawBuf),
    sha256Hex(expectedReceiptBuf),
    'docs/procura-package-import.json disagrees with manifest projection',
  )

  const bundleFiles = []
  async function walk(directory) {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const full = resolve(directory, entry.name)
      if (entry.isDirectory()) await walk(full)
      else bundleFiles.push(full)
    }
  }
  await walk(root)
  assert.equal(
    bundleFiles.length,
    6,
    'Expected only the 6 reviewed Procura files under dist/demos/procura',
  )
  const expectedRelFiles = new Set([
    'transcript.html',
    'media/metadata.json',
    'media/overview.css',
    'media/procura-avp.mp4',
    'media/poster.jpg',
    'media/walkthrough.vtt',
  ])
  for (const full of bundleFiles) {
    const rel = relative(root, full).replaceAll('\\', '/')
    assert(expectedRelFiles.has(rel), `Unexpected Procura bundle file: ${rel}`)
  }

  for (const row of receipt.files) {
    const spec = PROCURA_ROLE_MAPPINGS[row.role]
    assert(spec, `Unknown receipt role ${row.role}`)
    assert.equal(row.targetPath, spec.portfolioPath)
    const relFromDist = spec.publicUrl.slice(1)
    const [pubBytes, distBytes] = await Promise.all([
      readFile(resolve(publicRoot, relFromDist)),
      readFile(resolve(distRoot, relFromDist)),
    ])
    assert.equal(pubBytes.length, row.bytes)
    assert.equal(sha256Hex(pubBytes), row.sha256)
    assert.equal(distBytes.length, row.bytes)
    assert.equal(sha256Hex(distBytes), row.sha256)
  }

  const evRow = receipt.files.find((f) => f.role === 'verification')
  assert(evRow, 'Procura receipt missing verification mapping')
  const canonicalEvBytes = await readFile(
    resolve(distRoot, evRow.portfolioUrl.slice(1)),
  )
  const canonicalEvText = canonicalEvBytes.toString('utf8')
  assert(
    !/(?:github\.com\/slvcn-jsh\/procura|postgres(?:ql)?:\/\/|[a-z]:[\\/]users[\\/]|procura_session=|Procura-Demo-Workspace-|Procura-browser-test-only-|passwordHash|DATABASE_URL|bearer\s+)/i.test(
      canonicalEvText,
    ),
    'Procura canonical evidence contains private environment or credential material',
  )
  const canonicalEv = JSON.parse(canonicalEvText)
  assert.equal(canonicalEv.publishedSourceCommitVerified, false)
  const expectedProjectionBuf = Buffer.from(
    serializeDeterministicJson(
      buildProcuraShowcaseProjection(
        receipt.manifest,
        receipt.manifestSha256,
        canonicalEv,
      ),
    ),
    'utf8',
  )
  assert.equal(
    sha256Hex(generatedRawBuf),
    sha256Hex(expectedProjectionBuf),
    'src/content/generated/procura-showcase.json disagrees with canonical projection',
  )

  const distSidecarBytes = await readFile(resolve(root, 'media/metadata.json'))
  assert(
    !distSidecarBytes.includes(0x0d),
    'Procura dist metadata.json must remain UTF-8 LF',
  )
  const sidecar = JSON.parse(distSidecarBytes.toString('utf8'))
  assert.equal(sidecar.assets.length, 5)
  for (const asset of sidecar.assets) {
    const receiptRow = receipt.files.find((f) => f.portfolioUrl === asset.path)
    assert(receiptRow, `Procura metadata.json unknown asset ${asset.path}`)
    assert.equal(asset.bytes, receiptRow.bytes)
    assert.equal(asset.sha256, receiptRow.sha256)
  }

  const vtt = await readFile(resolve(root, 'media/walkthrough.vtt'), 'utf8')
  assert(vtt.startsWith('WEBVTT'))
  assert.equal((vtt.match(/-->/g) ?? []).length, 16)

  const transcript = await readFile(resolve(root, 'transcript.html'), 'utf8')
  assert(transcript.includes('/demos/procura/media/overview.css'))
  assert(transcript.includes('href="/projects/procura"'))
  assert(!/<script\b/i.test(transcript))

  assert(
    html.includes(`href="${generated.avp.transcriptHref}"`) &&
      html.includes(`href="${generated.avp.src}"`) &&
      html.includes(generated.avp.durationLabel) &&
      html.includes(generated.evidenceSummary.url) &&
      html.includes('shared') &&
      html.includes('read-only'),
    'Procura case study missing AVP links, canonical evidence, or shared fictional DB disclosures',
  )

  console.log(
    'PASS: Procura live links, 9-payload canonical parity, 6-file AVP bundle, 16 WebVTT cues, preserved Dec 6 captures/historical evidence, and shared fictional DB disclosures.',
  )
}
