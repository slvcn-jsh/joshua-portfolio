import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { createHash } from 'node:crypto'

export async function checkBarionShowcase(root) {
  const demo = 'https://barion-lemon.vercel.app'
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
    html.includes('href="/demos/barion/transcript.html"') &&
      html.includes('href="/demos/barion/media/barion-avp.mp4"'),
    'Barion AVP links missing',
  )

  const recordText = await readFile(
    resolve(root, 'evidence/barion-verification.json'),
    'utf8',
  )
  assert(
    !/(?:postgres(?:ql)?:\/\/|[a-z]:[\\/]users[\\/]|bearer\s+[a-z0-9._-]+)/i.test(
      recordText,
    ),
    'Barion public evidence contains private environment or credential material',
  )
  const record = JSON.parse(recordText)
  assert.equal(record.demoUrl, demo)
  assert.equal(record.executedOn, '2026-12-06')
  assert.equal(record.result.frontendTestsPassed, 511)
  assert.equal(record.result.backendTestsPassed, 432)
  assert.equal(record.liveHeaders.crossOriginIsolated, true)

  const manifest = JSON.parse(
    await readFile('docs/barion-avp-manifest.json', 'utf8'),
  )
  assert.equal(manifest.assets.length, 5)
  for (const asset of manifest.assets) {
    const bytes = await readFile(resolve(root, asset.path.slice(1)))
    assert.equal(
      createHash('sha256').update(bytes).digest('hex'),
      asset.sha256,
      `Barion AVP asset hash mismatch: ${asset.path}`,
    )
    assert.equal(bytes.length, asset.bytes)
  }

  console.log(
    'PASS: Barion live links, isolated storage boundaries, sanitized verification record, and AVP asset hashes.',
  )
}
