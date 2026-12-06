import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile, readdir } from 'node:fs/promises'
import { resolve } from 'node:path'

export async function checkFreshKeepShowcase() {
  const root = resolve('dist/demos/freshkeep')
  const manifest = JSON.parse(
    await readFile('docs/freshkeep-showcase-manifest.json', 'utf8'),
  )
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
  const caseStudy = await readFile('dist/projects/freshkeep.html', 'utf8')
  assert.equal((caseStudy.match(/<iframe\b/g) || []).length, 1)
  assert.equal((caseStudy.match(/<video\b/g) || []).length, 1)
  assert(caseStudy.includes('/demos/freshkeep/demo.html'))
  assert(caseStudy.includes('not a continuous interaction recording'))
  console.log(
    'PASS: 14 reviewed FreshKeep assets, hashes, dependencies and single embedded demo/video.',
  )
}
