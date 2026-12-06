import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { createHash } from 'node:crypto'
import sharp from 'sharp'

export async function checkProcuraShowcase(root) {
  const demo = 'https://procura-mauve.vercel.app'
  for (const page of ['index.html', 'projects.html', 'projects/procura.html']) {
    const html = await readFile(resolve(root, page), 'utf8')
    assert(
      html.includes(`href="${demo}"`),
      `${page}: live Procura link missing`,
    )
  }
  const html = await readFile(resolve(root, 'projects/procura.html'), 'utf8')
  assert(
    html.includes('Try the procurement workflow'),
    'Procura visitor guidance missing',
  )
  assert(
    !html.includes('Receiving and inventory are outside this persisted path'),
    'Obsolete Procura scope remains',
  )
  const recordText = await readFile(
    resolve(root, 'evidence/procura-verification.json'),
    'utf8',
  )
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
  const manifest = JSON.parse(
    await readFile('docs/procura-media-manifest.json', 'utf8'),
  )
  assert.equal(manifest.assets.length, 2)
  for (const asset of manifest.assets) {
    assert(/^\/images\/projects\/procura-[a-z-]+\.webp$/.test(asset.path))
    const bytes = await readFile(resolve(root, asset.path.slice(1)))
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
  console.log(
    'PASS: Procura live links, dated sanitized evidence and two reviewed capture hashes/dimensions.',
  )
}
