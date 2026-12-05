import { readFile, writeFile, mkdir, access } from 'node:fs/promises'
import { resolve, dirname } from 'node:path'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import { mountFocusLoopHtml } from './mount-focusloop.mjs'

const sourceFlag = process.argv.indexOf('--source')
assert(
  sourceFlag >= 0 && process.argv[sourceFlag + 1],
  'Pass --source <reviewed FocusLoop showcase directory>',
)
const source = resolve(process.argv[sourceFlag + 1])
const destination = resolve('public/demos/focusloop')
const manifestPath = 'docs/focusloop-showcase-manifest.json'
const files = [
  'index.html',
  'demo.html',
  'app.mjs',
  'session.mjs',
  'site.mjs',
  'styles.css',
  'milestone.json',
  'assets/loop.svg',
  'assets/native-home.webp',
  'assets/native-active.webp',
  'assets/native-expanded.webp',
  'assets/provenance.json',
  'media/walkthrough.mp4',
  'media/walkthrough.vtt',
  'media/walkthrough-poster.jpg',
  'media/transcript.md',
  'media/build-info.json',
]
const hash = (data) => createHash('sha256').update(data).digest('hex')
const milestone = JSON.parse(
  await readFile(resolve(source, 'milestone.json'), 'utf8'),
)
const video = JSON.parse(
  await readFile(resolve(source, 'media/build-info.json'), 'utf8'),
)
assert.match(milestone.sourceCommit, /^[a-f0-9]{40}$/)
assert.equal(
  video.sourceCommit,
  milestone.sourceCommit,
  'Rebuild video for selected source snapshot',
)
assert.equal(video.nativeVersion, milestone.nativeVersion)
assert.equal(video.updated, milestone.updated)
// Verify managed files before refreshing. Never overwrite independent portfolio edits.
let previous = null
try {
  previous = JSON.parse(await readFile(manifestPath, 'utf8'))
} catch (error) {
  if (error.code !== 'ENOENT') throw error
}
if (previous) {
  for (const asset of previous.assets) {
    assert.equal(
      hash(await readFile(resolve('public', asset.path.slice(1)))),
      asset.sha256,
      `Locally edited managed asset: ${asset.path}`,
    )
  }
} else {
  let exists = false
  try {
    await access(destination)
    exists = true
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
  }
  assert(
    !exists,
    'Destination exists without managed provenance; review it before importing',
  )
}
const assets = []
const prepared = new Map()
// Read all inputs before copying, so missing source assets fail before any mutation.
for (const file of files) {
  const original = await readFile(resolve(source, file))
  const isText = /\.(?:html|mjs|css|json|svg|md|vtt)$/.test(file)
  const normalized = isText
    ? Buffer.from(original.toString('utf8').replaceAll('\r\n', '\n'))
    : original
  const data = file.endsWith('.html')
    ? Buffer.from(mountFocusLoopHtml(normalized.toString('utf8')))
    : normalized
  prepared.set(file, data)
  assets.push({
    path: `/demos/focusloop/${file}`,
    bytes: data.length,
    sha256: hash(data),
    sourceSha256: hash(original),
  })
}
for (const file of files) {
  const target = resolve(destination, file)
  await mkdir(dirname(target), { recursive: true })
  await writeFile(target, prepared.get(file))
}
await writeFile(
  'src/content/focusloop-milestone.json',
  JSON.stringify(milestone, null, 2) + '\n',
)
await writeFile(
  manifestPath,
  JSON.stringify(
    {
      imported: new Date().toISOString(),
      milestone,
      disclosure:
        'Separate browser simulation; native video uses independent synthetic test captures and local synthetic narration.',
      assets,
    },
    null,
    2,
  ) + '\n',
)
console.log(
  `Imported ${assets.length} reviewed runtime files. Native reference ${milestone.nativeVersion} / ${milestone.sourceCommit.slice(0, 7)}. No publication performed.`,
)
