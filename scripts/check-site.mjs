import { readFile, readdir, stat } from 'node:fs/promises'
import { resolve, relative, extname } from 'node:path'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { checkFocusLoopShowcase } from './check-focusloop-showcase.mjs'
import { checkPcosinaShowcase } from './check-pcosina-showcase.mjs'
import { checkProcuraShowcase } from './check-procura-showcase.mjs'
import { checkResolveOpsShowcase } from './check-resolveops-showcase.mjs'
import { checkFreshKeepShowcase } from './check-freshkeep-showcase.mjs'
import { checkBarionShowcase } from './check-barion-showcase.mjs'
import {
  validateProductionRecognition,
  validateStructuredRecognition,
} from './lib/recognition-gate.mjs'
import { spawnSync } from 'node:child_process'

const root = resolve('dist')
async function walk(dir) {
  const result = []
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const file = resolve(dir, entry.name)
    if (entry.isDirectory()) result.push(...(await walk(file)))
    else result.push(file)
  }
  return result
}
const files = await walk(root)
// Imported demo documents each have a complete metadata/link/hash contract.
// Keep the original checks on all portfolio routes and unexpected HTML.
const demoRoot = resolve(root, 'demos/focusloop')
const demoPages = [
  resolve(demoRoot, 'index.html'),
  resolve(demoRoot, 'demo.html'),
  resolve(demoRoot, 'media/transcript.html'),
  ...['index.html', 'demo.html', 'transcript.html'].map((name) =>
    resolve(root, 'demos/freshkeep', name),
  ),
  resolve(root, 'demos/pcosina/transcript.html'),
  resolve(root, 'demos/resolveops/transcript.html'),
  resolve(root, 'demos/procura/transcript.html'),
  resolve(root, 'demos/barion/transcript.html'),
]
const htmlFiles = files.filter(
  (f) => f.endsWith('.html') && !demoPages.includes(f),
)
await checkFocusLoopShowcase(root)
await checkPcosinaShowcase(root)
await checkProcuraShowcase(root)
await checkResolveOpsShowcase(root)
await checkFreshKeepShowcase()
await checkBarionShowcase(root)
const androidShowcases = spawnSync(
  process.execPath,
  ['node_modules/tsx/dist/cli.mjs', 'scripts/check-android-showcases.ts', root],
  { encoding: 'utf8', env: process.env },
)
assert.equal(
  androidShowcases.status,
  0,
  androidShowcases.stderr || androidShowcases.stdout,
)
process.stdout.write(androidShowcases.stdout)
const contractCheck = spawnSync(
  process.execPath,
  ['node_modules/tsx/dist/cli.mjs', 'scripts/check-showcase-contract.ts', root],
  { encoding: 'utf8', env: process.env },
)
assert.equal(
  contractCheck.status,
  0,
  contractCheck.stderr || contractCheck.stdout,
)
process.stdout.write(contractCheck.stdout)
const titles = new Set()
let checked = 0
for (const file of htmlFiles) {
  const html = await readFile(file, 'utf8')
  const page = relative(root, file)
  assert.equal(
    (html.match(/<h1(?:\s|>)/g) ?? []).length,
    1,
    `${page}: expected one h1`,
  )
  assert.match(html, /<html lang="en">/, `${page}: missing language`)
  assert.match(
    html,
    /<meta name="description" content="[^"]+"/,
    `${page}: missing description`,
  )
  assert.match(html, /<main id="main"/, `${page}: missing main landmark`)
  assert(!html.includes('<!--app-html-->'), `${page}: not prerendered`)
  const bootstrap = html.indexOf('<script src="/theme-init.js"></script>')
  assert(
    bootstrap > 0 && bootstrap < html.indexOf('</head>'),
    `${page}: pre-paint theme bootstrap missing`,
  )
  const title = html.match(/<title>(.*?)<\/title>/)?.[1]
  assert(title && !titles.has(title), `${page}: missing or repeated title`)
  titles.add(title)
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1])
  assert.equal(ids.length, new Set(ids).size, `${page}: duplicate IDs`)
  for (const image of html.matchAll(/<img\b[^>]*>/g)) {
    assert.match(image[0], /\balt="[^"]*"/, `${page}: missing image alt`)
    assert.match(image[0], /\bwidth="\d+"/, `${page}: missing image width`)
    assert.match(image[0], /\bheight="\d+"/, `${page}: missing image height`)
    const srcset = image[0].match(/\bsrcSet="([^"]+)"/i)?.[1]
    for (const candidate of srcset?.split(',') ?? []) {
      const source = candidate.trim().split(/\s+/)[0]
      assert(
        source.startsWith('/') &&
          files.includes(resolve(root, source.slice(1))),
        `${page}: broken responsive source ${source}`,
      )
    }
  }
  for (const match of html.matchAll(/(?:href|src)="([^"]*)"/g)) {
    const href = match[1]
    assert(href && href !== '#', `${page}: empty link`)
    assert(!/^javascript:/i.test(href), `${page}: unsafe link`)
    if (href.startsWith('#')) {
      assert(ids.includes(href.slice(1)), `${page}: missing fragment ${href}`)
      continue
    }
    if (/^(https?:|mailto:|data:)/.test(href)) continue
    assert(
      href.startsWith('/'),
      `${page}: expected root-relative asset/link: ${href}`,
    )
    const [pathname, fragment] = href.split('#')
    const target =
      pathname === '/'
        ? 'index.html'
        : extname(pathname)
          ? pathname.slice(1)
          : `${pathname.slice(1)}.html`
    const full = resolve(root, target)
    assert(files.includes(full), `${page}: broken internal link ${href}`)
    if (fragment)
      assert(
        (await readFile(full, 'utf8')).includes(`id="${fragment}"`),
        `${page}: broken target fragment ${href}`,
      )
    checked++
  }
}
assert.equal(htmlFiles.length, 15, 'Expected fourteen pages and a 404 page')
const teasersManifest = JSON.parse(
  await readFile('docs/showcase-teasers-manifest.json', 'utf8'),
)
assert.equal(
  teasersManifest.teasers.length,
  6,
  'Expected 6 showcase teasers in manifest',
)
for (const teaser of teasersManifest.teasers) {
  assert.equal(
    teaser.encoding.audioRemoved,
    true,
    `${teaser.slug}: audio must be removed`,
  )
  assert(
    teaser.video.bytes <= 500 * 1024,
    `${teaser.slug}: teaser exceeds 500 KB budget`,
  )
  for (const entry of [teaser.video, ...teaser.posters]) {
    const bytes = await readFile(resolve(root, entry.path.slice(1)))
    assert.equal(
      createHash('sha256').update(bytes).digest('hex'),
      entry.sha256,
      `Teaser provenance: ${entry.path}`,
    )
    assert.equal(bytes.length, entry.bytes, `Teaser size: ${entry.path}`)
  }
}
const previews = JSON.parse(
  await readFile('docs/preview-asset-manifest.json', 'utf8'),
)
for (const asset of previews.assets) {
  for (const entry of [
    { path: asset.source, sha256: asset.sourceSha256 },
    ...asset.variants,
  ]) {
    const bytes = await readFile(resolve(root, entry.path.slice(1)))
    assert.equal(
      createHash('sha256').update(bytes).digest('hex'),
      entry.sha256,
      `Preview provenance: ${entry.path}`,
    )
    if (entry.bytes) assert.equal(bytes.length, entry.bytes)
  }
}
assert(
  !files.includes(resolve(root, 'images/resume-preview.webp')),
  'The former readable resume image must not be shipped',
)
for (const retired of [
  'videos/barion-review.webm',
  'images/barion-current-review.webp',
  'images/barion-home.webp',
  'images/barion-review.webp',
  'images/projects/resolveops-queue.webp',
  'images/previews/resolveops-queue-480.webp',
  'images/previews/resolveops-queue-960.webp',
  'images/projects/procura-approval.webp',
  'images/projects/procura-mobile.webp',
  'images/previews/procura-approval-480.webp',
  'images/previews/procura-approval-960.webp',
  'images/previews/procura-mobile-390.webp',
]) {
  assert(
    !files.includes(resolve(root, retired)),
    `Retired obsolete Barion asset must not be shipped: ${retired}`,
  )
}
const expansionMedia = JSON.parse(
  await readFile('docs/project-expansion-media.json', 'utf8'),
)
for (const asset of expansionMedia.assets) {
  const bytes = await readFile(resolve(root, asset.path.slice(1)))
  assert.equal(
    createHash('sha256').update(bytes).digest('hex'),
    asset.sha256,
    `Reviewed media integrity: ${asset.path}`,
  )
}
for (const file of htmlFiles) {
  const html = await readFile(file, 'utf8')
  assert(
    !/github\.com\/slvcn-jsh\/(?:ResolveOps|procura|freshkeep)/i.test(html),
    'Private source URL must not be published',
  )
}
const brandManifest = JSON.parse(
  await readFile('docs/brand-asset-manifest.json', 'utf8'),
)
for (const certificate of brandManifest.certificates) {
  const original = await readFile(
    resolve(root, `certificates/${certificate.name}.pdf`),
  )
  assert.equal(original.subarray(0, 5).toString(), '%PDF-')
  assert.equal(
    createHash('sha256').update(original).digest('hex'),
    certificate.sha256,
    'Certificate original must remain unchanged',
  )
}
const mediaManifest = JSON.parse(
  await readFile('docs/media-manifest.json', 'utf8'),
)
const pdf = await readFile(resolve(root, 'Joshua-Salvacion-Resume.pdf'))
assert.equal(
  pdf.subarray(0, 5).toString(),
  '%PDF-',
  'Resume must be a real PDF',
)
assert.equal(
  createHash('sha256').update(pdf).digest('hex'),
  mediaManifest.resume.sha256,
  'Approved resume PDF SHA-256 must match docs/media-manifest.json',
)
assert.equal(
  pdf.length,
  mediaManifest.resume.bytes,
  'Approved resume PDF byte count must match docs/media-manifest.json',
)
for (const preview of mediaManifest.resume.previews) {
  const previewBytes = await readFile(resolve(root, preview.path.slice(1)))
  assert.equal(
    createHash('sha256').update(previewBytes).digest('hex'),
    preview.sha256,
    `Resume preview integrity: ${preview.path}`,
  )
  assert.equal(
    previewBytes.length,
    preview.bytes,
    `Resume preview byte size: ${preview.path}`,
  )
}
const captureManifest = JSON.parse(
  await readFile('docs/barion-capture-manifest.json', 'utf8'),
)
for (const asset of captureManifest.assets) {
  const data = await readFile(resolve(root, asset.path.slice(1)))
  assert.equal(
    createHash('sha256').update(data).digest('hex'),
    asset.sha256,
    `Capture integrity: ${asset.path}`,
  )
}
for (const file of files) {
  assert(
    !/\.(?:env|db|sqlite|map|csv|py|kt|docx)$/i.test(file),
    `Unexpected public file: ${relative(root, file)}`,
  )
  assert(
    !relative(root, file).includes('node_modules'),
    'Dependencies must not be copied to dist',
  )
}
const csExpoManifest = JSON.parse(
  await readFile('docs/cs-expo-media-manifest.json', 'utf8'),
)
assert.equal(csExpoManifest.assets.length, 3, 'Expected 3 CS Expo asset groups')
for (const group of csExpoManifest.assets) {
  assert.equal(group.exifRemoved, true, `${group.id}: EXIF must be removed`)
  for (const entry of group.derivatives) {
    assert.equal(entry.exifRemoved, true, `${entry.path}: EXIF must be removed`)
    const bytes = await readFile(resolve(root, entry.path.slice(1)))
    assert.equal(
      createHash('sha256').update(bytes).digest('hex'),
      entry.sha256,
      `CS Expo media provenance: ${entry.path}`,
    )
    assert.equal(bytes.length, entry.bytes, `CS Expo media size: ${entry.path}`)
  }
}
assert.equal(
  csExpoManifest.certificateInspection?.status,
  'owner-authorized-corrected-certificate',
  'CS Expo certificate status must reflect owner authorization',
)
assert.equal(
  csExpoManifest.certificateInspection?.ownerAuthorized,
  true,
  'CS Expo certificate must record explicit owner authorization',
)
for (const f of files) {
  assert(
    !/quadrant\s*3rd\s*place|certificate of achievement/i.test(
      relative(root, f),
    ),
    `Raw unoptimized source certificate must not be shipped in dist: ${relative(root, f)}`,
  )
}
const certsHtml = await readFile(resolve(root, 'certifications.html'), 'utf8')
assert(
  !/\b(?:cs\s*expo|neostalgia|best\s+poster)\b/i.test(certsHtml),
  'Competitive CS Expo award must stay out of Certifications',
)
const positiveFixtures = [
  {
    name: 'Legitimate 960w responsive srcset',
    source: 'fixture-positive-960w.html',
    text: '<img src="/images/captures/barion-dashboard-960.webp" srcset="/images/captures/barion-dashboard-960.webp 960w, /images/captures/barion-dashboard-1440.webp 1440w" alt="Barion" />',
  },
  {
    name: 'Unrelated technical prose outside recognition scope',
    source: 'fixture-positive-engineering.html',
    text: '<section aria-label="Engineering">Alerts from 96 participants were processed in a synthetic benchmark. Top 5% latency placeholder.</section>',
  },
  {
    name: 'Approved FEU Design Thinking and CS Expo 2026 recognition entries',
    source: 'fixture-positive-feu.html',
    text: '<section aria-label="Selected recognition">FEU Tech Design Thinking Summit and ITAM Design Jam — Champion · March 22, 2025. Best Poster — 3rd Place, FEU Tech CS Expo 2026: NEOSTALGIA (90+ capstone projects, 20+ industry panelists).</section>',
  },
]
for (const fixture of positiveFixtures) {
  const result = validateProductionRecognition([fixture])
  assert.equal(
    result.length,
    0,
    `Positive recognition fixture failed (${fixture.name}): ${JSON.stringify(result)}`,
  )
}

const negativeFixtures = [
  {
    name: 'Unsubstantiated 363 participants claim',
    source: 'fixture-negative-363-participants.html',
    text: '<section aria-label="Selected recognition">Best Poster — 3rd Place with 363 participants</section>',
    expectedCode: 'UNSUPPORTED_COMPETITION_DENOMINATOR',
  },
  {
    name: 'Unsupported competition denominator',
    source: 'fixture-negative-denominator.html',
    text: '<section aria-label="Selected recognition">Champion among 96 teams</section>',
    expectedCode: 'UNSUPPORTED_COMPETITION_DENOMINATOR',
  },
  {
    name: 'Unsupported percentile followed by prose and closing tags',
    source: 'fixture-negative-percentile.html',
    text: '<section aria-label="Selected recognition">Top 5% in the competition. <span>Top 2.5%</span></section>',
    expectedCode: 'UNSUPPORTED_COMPETITION_PERCENTILE',
  },
  {
    name: 'Unapproved poster/recognition placeholder',
    source: 'fixture-negative-placeholder.html',
    text: '<section aria-label="Selected recognition">Research poster placeholder</section>',
    expectedCode: 'UNAPPROVED_RECOGNITION_PLACEHOLDER',
  },
]
for (const fixture of negativeFixtures) {
  const result = validateProductionRecognition([fixture])
  assert(
    result.some((v) => v.code === fixture.expectedCode),
    `Negative recognition fixture failed (${fixture.name}, expected ${fixture.expectedCode}): ${JSON.stringify(result)}`,
  )
}

const structuredLeakCheck = validateStructuredRecognition(
  [
    {
      id: 'pending-demo',
      title: 'Unpublished Expo Finalist',
      published: false,
    },
  ],
  [
    {
      source: 'index.html',
      text: '<main><p>Unpublished Expo Finalist</p></main>',
    },
  ],
)
assert(
  structuredLeakCheck.some((v) => v.code === 'UNPUBLISHED_RECOGNITION_LEAKED'),
  'Structured published:false leak fixture did not trigger',
)
const structuredHiddenCheck = validateStructuredRecognition(
  [
    {
      id: 'pending-demo',
      title: 'Unpublished Expo Finalist',
      published: false,
    },
  ],
  [
    {
      source: 'index.html',
      text: '<main><p>Approved Portfolio Content</p></main>',
    },
  ],
)
assert.equal(
  structuredHiddenCheck.length,
  0,
  'Structured unpublished entry flagged despite absence from rendered HTML',
)

const builtJsFiles = files.filter(
  (f) => f.endsWith('.js') && relative(root, f).startsWith('assets'),
)
const builtRecognitionSurfaces = await Promise.all(
  [...htmlFiles, ...builtJsFiles].map(async (file) => ({
    source: relative(root, file),
    text: await readFile(file, 'utf8'),
  })),
)
const recognitionViolations = validateProductionRecognition(
  builtRecognitionSurfaces,
)
assert.equal(
  recognitionViolations.length,
  0,
  `CS Expo publication gate violation in built output: ${JSON.stringify(recognitionViolations)}`,
)
const ledgerCheck = spawnSync(
  process.execPath,
  [
    'node_modules/tsx/dist/cli.mjs',
    'scripts/check-recognition-ledger.ts',
    root,
  ],
  { encoding: 'utf8', env: process.env },
)
assert.equal(ledgerCheck.status, 0, ledgerCheck.stderr || ledgerCheck.stdout)
process.stdout.write(ledgerCheck.stdout)
const homeHtml = await readFile(resolve(root, 'index.html'), 'utf8')
for (const slug of [
  'pcosina',
  'barion',
  'procura',
  'focusloop',
  'freshkeep',
  'resolveops',
]) {
  assert(
    homeHtml.includes(`id="showcase-${slug}"`),
    `Home showcase missing static entry: ${slug}`,
  )
}
assert(
  !homeHtml.includes('data-rotating'),
  'Retired carousel rotation attribute must not appear on Home',
)
const total = (await Promise.all(files.map((f) => stat(f)))).reduce(
  (n, s) => n + s.size,
  0,
)
console.log(
  `PASS: ${htmlFiles.length} pages, ${checked} local references, headings, metadata, image attributes, PDF signature, CS Expo publication gate (with 960w fixture) and public-file allowlist. ${(total / 1024).toFixed(0)} KB total output.`,
)
