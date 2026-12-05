// Import only the approved static resources, preserving independently edited copies.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile, writeFile, mkdir, access } from 'node:fs/promises'
import { resolve, dirname } from 'node:path'
import { mountFreshKeepHtml } from './mount-freshkeep.mjs'

const sourceArg = process.argv.indexOf('--source')
assert(
  sourceArg >= 0 && process.argv[sourceArg + 1],
  'Supply --source <FreshKeep showcase directory>',
)
const source = resolve(process.argv[sourceArg + 1])
const names = [
  'index.html',
  'demo.html',
  'transcript.html',
  'demo.css',
  'showcase.css',
  'demo.mjs',
  'model.mjs',
  'release.mjs',
  'showcase.mjs',
  'showcase.json',
  'media/freshkeep-walkthrough.mp4',
  'media/poster.jpg',
  'media/walkthrough.vtt',
  'media/metadata.json',
]
const manifestPath = resolve('docs/freshkeep-showcase-manifest.json')
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex')
let previous
try {
  previous = JSON.parse(await readFile(manifestPath, 'utf8'))
} catch (error) {
  if (error.code !== 'ENOENT') throw error
}
const assets = []
for (const name of names) {
  const original = await readFile(resolve(source, name))
  const bytes = name.endsWith('.html')
    ? Buffer.from(mountFreshKeepHtml(original.toString()))
    : original
  const target = resolve('public/demos/freshkeep', name)
  try {
    await access(target)
    const existing = hash(await readFile(target))
    const expected = previous?.assets.find(
      (asset) => asset.name === name,
    )?.sha256
    assert(
      existing === expected || existing === hash(bytes),
      `Refusing to overwrite independent changes: ${name}`,
    )
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
  }
  assets.push({
    name,
    sha256: hash(bytes),
    sourceSha256: hash(original),
    bytes: bytes.length,
    content: bytes,
  })
}
const metadata = JSON.parse(
  assets.find((asset) => asset.name === 'showcase.json').content.toString(),
)
const media = JSON.parse(
  assets
    .find((asset) => asset.name === 'media/metadata.json')
    .content.toString(),
)
assert.equal(metadata.walkthrough.durationSeconds, media.durationSeconds)
assert.equal(metadata.walkthrough.sourceCommit, media.nativeSourceCommit)
for (const asset of assets) {
  const target = resolve('public/demos/freshkeep', asset.name)
  await mkdir(dirname(target), { recursive: true })
  await writeFile(target, asset.content)
}
await writeFile(
  manifestPath,
  JSON.stringify(
    {
      importedAt: new Date().toISOString(),
      showcaseVersion: metadata.showcaseVersion,
      assets: assets.map(({ name, sha256, sourceSha256, bytes }) => ({
        name,
        sha256,
        sourceSha256,
        bytes,
      })),
    },
    null,
    2,
  ) + '\n',
)
console.log(
  `Imported ${assets.length} public FreshKeep resources; no native source or standalone deployment settings copied.`,
)
