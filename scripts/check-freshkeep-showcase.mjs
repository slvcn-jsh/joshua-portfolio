import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile, readdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import {
  serializeDeterministicJson,
  sha256Hex,
} from './lib/freshkeep-showcase-package.mjs'

export async function checkFreshKeepShowcase({
  root = resolve('dist/demos/freshkeep'),
  distRoot = resolve('dist'),
  publicRoot = resolve('public'),
  compatManifestPath = 'docs/freshkeep-showcase-manifest.json',
  receiptPath = 'docs/freshkeep-package-import.json',
  generatedPath = 'src/content/generated/freshkeep-showcase.json',
} = {}) {
  const manifest = JSON.parse(await readFile(compatManifestPath, 'utf8'))
  const expected = new Set(manifest.assets.map((asset) => asset.name))
  assert.equal(
    expected.size,
    14,
    'Only the reviewed FreshKeep static bundle is public',
  )
  async function walk(directory, prefix = '') {
    const files = []
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const name = prefix + entry.name
      if (entry.isDirectory())
        files.push(...(await walk(resolve(directory, entry.name), `${name}/`)))
      else files.push(name)
    }
    return files
  }
  assert.deepEqual(
    new Set(await walk(root)),
    expected,
    'FreshKeep output file allowlist',
  )
  for (const asset of manifest.assets) {
    const bytes = await readFile(resolve(root, asset.name))
    assert.equal(
      createHash('sha256').update(bytes).digest('hex'),
      asset.sha256,
      asset.name,
    )
    assert.equal(bytes.length, asset.bytes, asset.name)
    if (!/\.(?:html|mjs)$/.test(asset.name)) continue
    const text = bytes.toString()
    const links = asset.name.endsWith('.html')
      ? [...text.matchAll(/(?:href|src|poster)="([^"]+)"/g)].map(
          (match) => match[1],
        )
      : [...text.matchAll(/\bfrom\s+['"]([^'"]+)['"]/g)].map(
          (match) => match[1],
        )
    for (const link of links) {
      const target = new URL(link, `https://bundle.example/${asset.name}`)
      assert.equal(
        target.origin,
        'https://bundle.example',
        'No remote runtime dependency',
      )
      const name =
        target.pathname.replace(/^\/demos\/freshkeep\//, '/').slice(1) ||
        'index.html'
      assert(expected.has(name), `Broken FreshKeep dependency: ${link}`)
    }
  }
  const preview = JSON.parse(
    await readFile(resolve(root, 'showcase.json'), 'utf8'),
  )
  const media = JSON.parse(
    await readFile(resolve(root, 'media/metadata.json'), 'utf8'),
  )
  assert.equal(preview.walkthrough.durationSeconds, media.durationSeconds)
  assert.equal(preview.walkthrough.sourceCommit, media.nativeSourceCommit)
  const video = await readFile(resolve(root, preview.links.video))
  assert.equal(
    createHash('sha256').update(video).digest('hex'),
    media.videoSha256,
  )
  const caseStudy = await readFile(
    resolve(distRoot, 'projects/freshkeep.html'),
    'utf8',
  )
  assert.equal((caseStudy.match(/<iframe\b/g) || []).length, 1)
  assert.equal((caseStudy.match(/<video\b/g) || []).length, 1)
  assert(caseStudy.includes('/demos/freshkeep/demo.html'))
  assert(caseStudy.includes('not a continuous interaction recording'))

  const receiptRawBuf = await readFile(receiptPath)
  const compatRawBuf = await readFile(compatManifestPath)
  const generatedRawBuf = await readFile(generatedPath)
  for (const [label, buf] of [
    ['receipt', receiptRawBuf],
    ['compatManifest', compatRawBuf],
    ['generatedProjection', generatedRawBuf],
  ]) {
    assert(
      !buf.includes(0x0d),
      `FreshKeep generated JSON ${label} must preserve LF without CR bytes`,
    )
  }

  const receipt = JSON.parse(receiptRawBuf.toString('utf8'))
  assert.equal(
    receipt.files?.length,
    17,
    'FreshKeep import receipt must record 17 payloads',
  )
  const generated = JSON.parse(generatedRawBuf.toString('utf8'))
  const pkgManifest = receipt.manifest
  assert.equal(
    receipt.manifestSha256,
    sha256Hex(Buffer.from(serializeDeterministicJson(pkgManifest), 'utf8')),
    'FreshKeep import receipt manifestSha256 self-check failed',
  )
  assert.equal(
    generated.manifestSha256,
    receipt.manifestSha256,
    'Generated freshkeep-showcase.json manifestSha256 disagrees with import receipt',
  )
  assert.equal(
    generated.sourcePublic,
    false,
    'Generated freshkeep-showcase.json must remain sourcePublic: false',
  )
  assert.equal(
    generated.demo?.embedHeight,
    pkgManifest.demo.embedHeight,
    'Generated freshkeep-showcase.json embedHeight disagrees with import receipt',
  )
  assert.equal(
    generated.avp?.durationSeconds,
    pkgManifest.avp.durationSeconds,
    'Generated freshkeep-showcase.json AVP durationSeconds disagrees with import receipt',
  )
  assert.equal(
    generated.revisions?.mediaRevision,
    pkgManifest.revisions.mediaRevision,
    'Generated freshkeep-showcase.json mediaRevision disagrees with import receipt',
  )
  assert.equal(
    generated.evidenceSummary?.executedOn,
    pkgManifest.evidence.summary.executedOn,
    'Generated freshkeep-showcase.json evidenceSummary.executedOn disagrees with import receipt',
  )
  assert.equal(
    manifest.showcaseVersion,
    pkgManifest.preview.showcaseVersion,
    'FreshKeep compat manifest showcaseVersion disagrees with canonical receipt',
  )
  assert.equal(
    preview.demo?.embedHeight,
    pkgManifest.demo.embedHeight,
    'FreshKeep showcase.json embedHeight disagrees with canonical receipt',
  )

  for (const file of receipt.files) {
    if (file.transform === 'freshkeep-html-mount-v1') {
      assert.notEqual(
        file.sha256,
        file.sourceSha256,
        `Mounted HTML ${file.sourcePath} must record distinct mounted vs source hashes`,
      )
    } else {
      assert.equal(
        file.transform,
        'none',
        `Unexpected transform on ${file.sourcePath}`,
      )
      assert.equal(
        file.sha256,
        file.sourceSha256,
        `Untransformed payload ${file.sourcePath} must preserve raw sourceSha256`,
      )
    }
    const rel = file.portfolioUrl.slice(1)
    const [pubBytes, distBytes] = await Promise.all([
      readFile(resolve(publicRoot, rel)),
      readFile(resolve(distRoot, rel)),
    ])
    assert.equal(
      sha256Hex(pubBytes),
      file.sha256,
      `Receipt public mismatch: ${file.targetPath}`,
    )
    assert.equal(
      sha256Hex(distBytes),
      file.sha256,
      `Receipt dist mismatch: ${file.portfolioUrl}`,
    )
    assert.equal(distBytes.length, file.bytes)
  }

  const evFile = receipt.files.find((f) => f.role === 'verification')
  assert(evFile, 'FreshKeep receipt missing verification mapping')
  const evBuf = await readFile(resolve(distRoot, evFile.portfolioUrl.slice(1)))
  assert(!evBuf.includes(0x0d), 'FreshKeep verification JSON must be LF')
  const evJson = JSON.parse(evBuf.toString('utf8'))
  assert.equal(
    evJson.executedOn,
    generated.evidenceSummary.executedOn,
    'FreshKeep verification JSON executedOn disagrees with generated projection',
  )
  assert.equal(
    evJson.unit?.testsPassed,
    generated.evidenceSummary.jvmTestsPassed,
    'FreshKeep verification JSON jvmTestsPassed disagrees with generated projection',
  )
  assert.equal(
    evJson.instrumentation?.testsPassed,
    generated.evidenceSummary.deviceTestsPassed,
    'FreshKeep verification JSON deviceTestsPassed disagrees with generated projection',
  )
  assert(
    !/github\.com\/slvcn-jsh\/freshkeep/i.test(caseStudy),
    'FreshKeep case study must never expose a private repository link',
  )
  assert(
    caseStudy.includes('/evidence/freshkeep-verification.json'),
    'FreshKeep case study must link canonical sanitized verification record',
  )
  assert(
    caseStudy.includes(`height="${pkgManifest.demo.embedHeight}"`),
    `FreshKeep case study iframe height must match canonical ${pkgManifest.demo.embedHeight}`,
  )

  console.log(
    'PASS: 14 reviewed FreshKeep bundle assets, 17-payload canonical receipt (source/mounted/public/dist parity), LF JSONs and case-study attribution.',
  )
}
