import { readFile, readdir } from 'node:fs/promises'
import { resolve, dirname, relative } from 'node:path'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'

export async function checkFocusLoopShowcase(root) {
  const manifest = JSON.parse(
    await readFile('docs/focusloop-showcase-manifest.json', 'utf8'),
  )
  const allowed = new Set(manifest.assets.map((asset) => asset.path))
  const bundle = resolve(root, 'demos/focusloop')
  const files = []
  async function walk(directory) {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const full = resolve(directory, entry.name)
      if (entry.isDirectory()) await walk(full)
      else files.push(full)
    }
  }
  await walk(bundle)
  assert.equal(
    files.length,
    17,
    'Expected only the reviewed FocusLoop runtime bundle',
  )
  for (const file of files)
    assert(
      allowed.has(`/${relative(root, file).replaceAll('\\', '/')}`),
      `Unreviewed public demo asset: ${file}`,
    )
  for (const asset of manifest.assets) {
    const data = await readFile(resolve(root, asset.path.slice(1)))
    assert.equal(data.length, asset.bytes, asset.path)
    assert.equal(
      createHash('sha256').update(data).digest('hex'),
      asset.sha256,
      `Demo provenance: ${asset.path}`,
    )
  }
  for (const filename of ['index.html', 'demo.html']) {
    const file = resolve(bundle, filename)
    const html = await readFile(file, 'utf8')
    assert.equal((html.match(/<h1(?:\s|>)/g) ?? []).length, 1, filename)
    assert.match(html, /<html lang="en">/)
    assert.match(html, /<meta\s+name="description"\s+content="[^"]+"/)
    assert.match(html, /<main(?:\s|>)/)
    const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1])
    assert.equal(ids.length, new Set(ids).size, `${filename}: duplicate ids`)
    for (const image of html.matchAll(/<img\b[^>]*>/g)) {
      for (const attribute of ['alt', 'width', 'height'])
        assert.match(image[0], new RegExp(`\\b${attribute}="[^"]*"`))
    }
    for (const match of html.matchAll(/(?:href|src|poster)="([^"]+)"/g)) {
      const link = match[1]
      assert(
        !/^(https?:|data:|javascript:|\/\/)/i.test(link),
        `Unexpected external demo link: ${link}`,
      )
      const [path, fragment] = link.split('#')
      const target = path
        ? path.startsWith('/')
          ? resolve(root, path.slice(1))
          : resolve(dirname(file), path)
        : file
      assert(files.includes(target), `${filename}: unreviewed link ${link}`)
      if (fragment)
        assert(
          (await readFile(target, 'utf8')).includes(`id="${fragment}"`),
          `Missing demo fragment ${link}`,
        )
    }
  }
  for (const file of files.filter((file) => file.endsWith('.mjs'))) {
    const source = await readFile(file, 'utf8')
    for (const match of source.matchAll(
      /(?:from\s+|import\s*)['"]([^'"]+)['"]/g,
    )) {
      assert(
        files.includes(resolve(dirname(file), match[1])),
        `Unbundled module: ${match[1]}`,
      )
    }
  }
  const milestone = JSON.parse(
    await readFile(resolve(bundle, 'milestone.json'), 'utf8'),
  )
  const video = JSON.parse(
    await readFile(resolve(bundle, 'media/build-info.json'), 'utf8'),
  )
  assert.deepEqual(milestone, manifest.milestone)
  assert.deepEqual(
    JSON.parse(await readFile('src/content/focusloop-milestone.json', 'utf8')),
    milestone,
    'Runtime milestone must match reviewed import',
  )
  assert.equal(video.sourceCommit, milestone.sourceCommit)
  assert.equal(video.nativeVersion, milestone.nativeVersion)
  assert.equal(video.updated, milestone.updated)
  console.log(
    `PASS: FocusLoop bundle, 17 asset hashes, links, metadata and native milestone ${milestone.nativeVersion}.`,
  )
}
