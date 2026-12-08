import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile, readdir } from 'node:fs/promises'
import { relative, resolve } from 'node:path'
import {
  buildResolveOpsImportReceipt,
  buildResolveOpsShowcaseProjection,
  RESOLVEOPS_ROLE_MAPPINGS,
  serializeDeterministicJson,
  sha256Hex,
  validateResolveOpsManifestV1,
} from './lib/resolveops-showcase-package.mjs'

const HISTORICAL_VERIFICATION_SHA256 =
  '9dc2bf668f2c294fc29e31239aa882cf282ec02e6eea86a40f208f7232392f6e'

export async function checkResolveOpsShowcase(arg) {
  const options =
    typeof arg === 'string'
      ? { root: resolve(arg, 'demos/resolveops'), distRoot: resolve(arg) }
      : (arg ?? {})
  const {
    root = resolve('dist/demos/resolveops'),
    distRoot = resolve('dist'),
    publicRoot = resolve('public'),
    receiptPath = 'docs/resolveops-package-import.json',
    generatedPath = 'src/content/generated/resolveops-showcase.json',
  } = options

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
      `ResolveOps generated JSON ${label} must preserve LF without CR bytes`,
    )
  }

  const receipt = JSON.parse(receiptRawBuf.toString('utf8'))
  const generated = JSON.parse(generatedRawBuf.toString('utf8'))
  validateResolveOpsManifestV1(receipt.manifest)

  const manifestSha = sha256Hex(
    Buffer.from(serializeDeterministicJson(receipt.manifest), 'utf8'),
  )
  assert.equal(
    receipt.manifestSha256,
    manifestSha,
    'Receipt manifestSha256 mismatch',
  )
  const expectedReceiptBuf = Buffer.from(
    serializeDeterministicJson(
      buildResolveOpsImportReceipt(receipt.manifest, receipt.manifestSha256),
    ),
    'utf8',
  )
  assert.equal(
    sha256Hex(receiptRawBuf),
    sha256Hex(expectedReceiptBuf),
    'docs/resolveops-package-import.json disagrees with manifest projection',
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
    'Expected only the 6 reviewed ResolveOps files under dist/demos/resolveops',
  )
  const expectedRelFiles = new Set([
    'transcript.html',
    'media/metadata.json',
    'media/overview.css',
    'media/resolveops-avp.mp4',
    'media/poster.jpg',
    'media/walkthrough.vtt',
  ])
  for (const full of bundleFiles) {
    const rel = relative(root, full).replaceAll('\\', '/')
    assert(
      expectedRelFiles.has(rel),
      `Unexpected ResolveOps bundle file: ${rel}`,
    )
  }

  for (const row of receipt.files) {
    const spec = RESOLVEOPS_ROLE_MAPPINGS[row.role]
    assert(spec, `Unknown receipt role ${row.role}`)
    assert.equal(row.targetPath, spec.portfolioPath)
    const relFromDist = spec.publicUrl.slice(1)
    const [pubBytes, distBytes] = await Promise.all([
      readFile(resolve(publicRoot, relFromDist)),
      readFile(resolve(distRoot, relFromDist)),
    ])
    assert.equal(
      pubBytes.length,
      row.bytes,
      `Public byte size mismatch for ${row.role}`,
    )
    assert.equal(
      sha256Hex(pubBytes),
      row.sha256,
      `Public SHA-256 mismatch for ${row.role}`,
    )
    assert.equal(
      distBytes.length,
      row.bytes,
      `Dist byte size mismatch for ${row.role}`,
    )
    assert.equal(
      sha256Hex(distBytes),
      row.sha256,
      `Dist SHA-256 mismatch for ${row.role}`,
    )
  }

  const evRow = receipt.files.find((f) => f.role === 'verification')
  assert(evRow, 'ResolveOps receipt missing verification mapping')
  const canonicalEvBytes = await readFile(
    resolve(distRoot, evRow.portfolioUrl.slice(1)),
  )
  const canonicalEvText = canonicalEvBytes.toString('utf8')
  assert(
    !/(?:github\.com\/slvcn-jsh\/ResolveOps|postgres(?:ql)?:\/\/|[a-z]:[\\/]users[\\/]|bearer\s+[a-z0-9._-]+)/i.test(
      canonicalEvText,
    ),
    'ResolveOps public evidence contains private environment, repo, or credential material',
  )
  const canonicalEv = JSON.parse(canonicalEvText)
  const expectedProjectionBuf = Buffer.from(
    serializeDeterministicJson(
      buildResolveOpsShowcaseProjection(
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
    'src/content/generated/resolveops-showcase.json disagrees with canonical projection',
  )

  // Preserved historical ResolveOps verification evidence must remain byte-for-byte intact.
  const [histPub, histDist] = await Promise.all([
    readFile(resolve(publicRoot, 'evidence/resolveops-verification.json')),
    readFile(resolve(distRoot, 'evidence/resolveops-verification.json')),
  ])
  assert.equal(
    createHash('sha256').update(histPub).digest('hex'),
    HISTORICAL_VERIFICATION_SHA256,
    'Historical public/evidence/resolveops-verification.json hash drifted',
  )
  assert.equal(
    createHash('sha256').update(histDist).digest('hex'),
    HISTORICAL_VERIFICATION_SHA256,
    'Historical dist/evidence/resolveops-verification.json hash drifted',
  )

  const distSidecarBytes = await readFile(resolve(root, 'media/metadata.json'))
  assert(
    !distSidecarBytes.includes(0x0d),
    'ResolveOps dist metadata.json must remain UTF-8 LF',
  )
  const sidecar = JSON.parse(distSidecarBytes.toString('utf8'))
  assert.equal(sidecar.assets.length, 5)
  for (const asset of sidecar.assets) {
    const receiptRow = receipt.files.find((f) => f.portfolioUrl === asset.path)
    assert(receiptRow, `ResolveOps metadata.json unknown asset ${asset.path}`)
    assert.equal(asset.bytes, receiptRow.bytes)
    assert.equal(asset.sha256, receiptRow.sha256)
  }

  const vtt = await readFile(resolve(root, 'media/walkthrough.vtt'), 'utf8')
  assert(vtt.startsWith('WEBVTT'))
  assert.equal((vtt.match(/-->/g) ?? []).length, 17)

  const transcript = await readFile(resolve(root, 'transcript.html'), 'utf8')
  assert(transcript.includes('/demos/resolveops/media/overview.css'))
  assert(transcript.includes('/projects/resolveops#product'))
  assert(!/<script\b/i.test(transcript))

  const demo = receipt.manifest.demo.url
  for (const page of [
    'index.html',
    'projects.html',
    'projects/resolveops.html',
  ]) {
    const html = await readFile(resolve(distRoot, page), 'utf8')
    assert(
      html.includes(`href="${demo}"`),
      `${page}: live ResolveOps link missing`,
    )
    assert(
      !/github\.com\/slvcn-jsh\/ResolveOps/i.test(html),
      `${page}: private ResolveOps repo link leaked`,
    )
  }

  const caseHtml = await readFile(
    resolve(distRoot, 'projects/resolveops.html'),
    'utf8',
  )
  assert(
    caseHtml.includes('Follow a request from report to resolution'),
    'ResolveOps showcase heading missing',
  )
  assert(
    caseHtml.includes(`href="${generated.avp.transcriptHref}"`) &&
      caseHtml.includes(`href="${generated.avp.src}"`) &&
      caseHtml.includes(generated.avp.durationLabel),
    'ResolveOps AVP or transcript links missing from case study HTML',
  )
  assert(
    caseHtml.includes(generated.evidenceSummary.url) &&
      caseHtml.includes('private') &&
      caseHtml.includes('two hours'),
    'ResolveOps case study missing canonical evidence, private source, or visitor-isolation disclosure',
  )

  console.log(
    'PASS: ResolveOps 9-payload parity (package/public/dist), 6-file AVP bundle, 17 WebVTT cues, historical evidence preservation, and private-source/isolation boundaries.',
  )
}
