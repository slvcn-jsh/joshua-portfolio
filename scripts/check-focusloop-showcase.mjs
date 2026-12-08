import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile, readdir } from 'node:fs/promises'
import { dirname, relative, resolve } from 'node:path'
import {
  serializeDeterministicJson,
  sha256Hex,
} from './lib/focusloop-showcase-package.mjs'

export async function checkFocusLoopShowcase(arg) {
  const options =
    typeof arg === 'string'
      ? { root: resolve(arg, 'demos/focusloop'), distRoot: resolve(arg) }
      : (arg ?? {})
  const {
    root = resolve('dist/demos/focusloop'),
    distRoot = resolve('dist'),
    publicRoot = resolve('public'),
    compatManifestPath = 'docs/focusloop-showcase-manifest.json',
    receiptPath = 'docs/focusloop-package-import.json',
    generatedPath = 'src/content/generated/focusloop-showcase.json',
    milestonePath = 'src/content/focusloop-milestone.json',
  } = options

  const receiptRawBuf = await readFile(receiptPath)
  const compatRawBuf = await readFile(compatManifestPath)
  const generatedRawBuf = await readFile(generatedPath)
  const milestoneRawBuf = await readFile(milestonePath)
  for (const [label, buf] of [
    ['receipt', receiptRawBuf],
    ['compatManifest', compatRawBuf],
    ['generatedProjection', generatedRawBuf],
    ['runtimeMilestone', milestoneRawBuf],
  ]) {
    assert(
      !buf.includes(0x0d),
      `FocusLoop generated JSON ${label} must preserve LF without CR bytes`,
    )
  }

  const manifest = JSON.parse(compatRawBuf.toString('utf8'))
  const allowed = new Set(manifest.assets.map((asset) => asset.path))
  const files = []
  async function walk(directory) {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const full = resolve(directory, entry.name)
      if (entry.isDirectory()) await walk(full)
      else files.push(full)
    }
  }
  await walk(root)
  assert.equal(
    files.length,
    18,
    'Expected only the 18 reviewed FocusLoop runtime bundle files',
  )
  for (const file of files) {
    const rel = `/demos/focusloop/${relative(root, file).replaceAll('\\', '/')}`
    assert(allowed.has(rel), `Unreviewed public demo asset: ${file}`)
  }
  for (const asset of manifest.assets) {
    const rel = asset.path.replace(/^\/demos\/focusloop\//, '')
    const data = await readFile(resolve(root, rel))
    assert.equal(data.length, asset.bytes, asset.path)
    assert.equal(
      createHash('sha256').update(data).digest('hex'),
      asset.sha256,
      `Demo provenance: ${asset.path}`,
    )
  }

  for (const filename of ['index.html', 'demo.html', 'media/transcript.html']) {
    const file = resolve(root, filename)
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
        ? path.startsWith('/demos/focusloop/')
          ? resolve(root, path.slice('/demos/focusloop/'.length))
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

  for (const file of files.filter((f) => f.endsWith('.mjs'))) {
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
    await readFile(resolve(root, 'milestone.json'), 'utf8'),
  )
  const video = JSON.parse(
    await readFile(resolve(root, 'media/build-info.json'), 'utf8'),
  )
  assert.deepEqual(milestone, manifest.milestone)
  assert.deepEqual(
    JSON.parse(milestoneRawBuf.toString('utf8')),
    milestone,
    'Runtime milestone must match reviewed import',
  )
  assert.equal(video.sourceCommit, milestone.sourceCommit)
  assert.equal(video.nativeVersion, milestone.nativeVersion)
  assert.equal(video.updated, milestone.updated)

  const receipt = JSON.parse(receiptRawBuf.toString('utf8'))
  assert.equal(
    receipt.files?.length,
    21,
    'FocusLoop import receipt must record 21 payloads',
  )
  const generated = JSON.parse(generatedRawBuf.toString('utf8'))
  const pkgManifest = receipt.manifest
  assert.equal(
    receipt.manifestSha256,
    sha256Hex(Buffer.from(serializeDeterministicJson(pkgManifest), 'utf8')),
    'FocusLoop import receipt manifestSha256 self-check failed',
  )
  assert.equal(
    manifest.manifestSha256,
    receipt.manifestSha256,
    'FocusLoop compat manifestSha256 disagrees with import receipt',
  )
  assert.equal(
    generated.sourcePublic,
    true,
    'Generated focusloop-showcase.json must remain sourcePublic: true',
  )
  assert.equal(
    generated.repositoryUrl,
    pkgManifest.repositoryUrl,
    'Generated focusloop-showcase.json repositoryUrl disagrees with import receipt',
  )
  assert.equal(
    generated.demo?.embedHeight,
    pkgManifest.demo.embedHeight,
    'Generated focusloop-showcase.json embedHeight disagrees with import receipt',
  )
  assert.equal(
    generated.avp?.durationSeconds,
    pkgManifest.avp.durationSeconds,
    'Generated focusloop-showcase.json AVP durationSeconds disagrees with import receipt',
  )
  assert.equal(
    generated.avp?.transcriptHref,
    pkgManifest.avp.captions.transcriptHref,
    'Generated focusloop-showcase.json transcriptHref disagrees with import receipt',
  )
  assert.equal(
    generated.revisions?.testedRevision,
    pkgManifest.revisions.testedRevision,
    'Generated focusloop-showcase.json testedRevision disagrees with import receipt',
  )
  assert.equal(
    generated.revisions?.mediaRevision,
    pkgManifest.revisions.mediaRevision,
    'Generated focusloop-showcase.json mediaRevision disagrees with import receipt',
  )
  assert.equal(
    generated.evidenceSummary?.executedOn,
    pkgManifest.evidence.executedOn,
    'Generated focusloop-showcase.json evidenceSummary.executedOn disagrees with import receipt',
  )

  for (const file of receipt.files) {
    if (file.transform === 'focusloop-html-mount-v1') {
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
  assert(evFile, 'FocusLoop receipt missing verification mapping')
  const evBuf = await readFile(resolve(distRoot, evFile.portfolioUrl.slice(1)))
  assert(!evBuf.includes(0x0d), 'FocusLoop verification JSON must be LF')
  const evJson = JSON.parse(evBuf.toString('utf8'))
  assert.equal(
    evJson.historicalNative?.executedOn,
    generated.evidenceSummary.executedOn,
    'FocusLoop verification JSON executedOn disagrees with generated projection',
  )
  assert.equal(
    evJson.historicalNative?.testedRevision,
    generated.evidenceSummary.testedRevision,
    'FocusLoop verification JSON testedRevision disagrees with generated projection',
  )
  assert.equal(
    evJson.historicalNative?.jvm?.passed,
    generated.evidenceSummary.jvmTestsPassed,
    'FocusLoop verification JSON jvmTestsPassed disagrees with generated projection',
  )
  assert.equal(
    evJson.historicalNative?.instrumentation?.passed,
    generated.evidenceSummary.deviceTestsPassed,
    'FocusLoop verification JSON deviceTestsPassed disagrees with generated projection',
  )

  const caseStudy = await readFile(
    resolve(distRoot, 'projects/focusloop.html'),
    'utf8',
  )
  assert(
    caseStudy.includes('href="https://github.com/slvcn-jsh/FocusLoop"'),
    'FocusLoop case study must link the public repository URL',
  )
  assert(
    !/github\.com\/slvcn-jsh\/(?:freshkeep|resolveops|procura)/i.test(
      caseStudy,
    ),
    'FocusLoop case study must never expose a private sister repository link',
  )
  assert(
    caseStudy.includes('/demos/focusloop/media/transcript.html'),
    'FocusLoop case study must link verbatim HTML transcript',
  )
  assert(
    caseStudy.includes('/evidence/focusloop-verification.json'),
    'FocusLoop case study must link canonical sanitized verification record',
  )
  assert(
    caseStudy.includes(`height="${pkgManifest.demo.embedHeight}"`),
    `FocusLoop case study iframe height must match canonical ${pkgManifest.demo.embedHeight}`,
  )

  console.log(
    `PASS: FocusLoop bundle (18 demo files), 21-payload canonical receipt (source/mounted/public/dist parity), LF JSONs, verbatim transcript, verification link, and native milestone ${milestone.nativeVersion}.`,
  )
}
