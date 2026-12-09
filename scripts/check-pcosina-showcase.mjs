import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import { relative, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import {
  buildPcosinaImportReceipt,
  buildPcosinaShowcaseProjection,
  PCOSINA_ROLE_MAPPINGS,
  serializeDeterministicJson,
  sha256Hex,
  validatePcosinaManifestV1,
} from './lib/pcosina-showcase-package.mjs'

const HISTORICAL_VERIFICATION_SHA256 =
  '6cf0556196abc9f5804af4b9e32bcf7b0cf6a9143a268df539ea3a89d25c1aee'

export async function checkPcosinaShowcase(arg) {
  const options =
    typeof arg === 'string'
      ? { root: resolve(arg, 'demos/pcosina'), distRoot: resolve(arg) }
      : (arg ?? {})
  const {
    root = resolve('dist/demos/pcosina'),
    distRoot = resolve('dist'),
    publicRoot = resolve('public'),
    receiptPath = 'docs/pcosina-package-import.json',
    generatedPath = 'src/content/generated/pcosina-showcase.json',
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
      `PCOSina generated JSON ${label} must preserve LF without CR bytes`,
    )
  }

  const receipt = JSON.parse(receiptRawBuf.toString('utf8'))
  const generated = JSON.parse(generatedRawBuf.toString('utf8'))
  validatePcosinaManifestV1(receipt.manifest)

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
      buildPcosinaImportReceipt(receipt.manifest, receipt.manifestSha256),
    ),
    'utf8',
  )
  assert.equal(
    sha256Hex(receiptRawBuf),
    sha256Hex(expectedReceiptBuf),
    'docs/pcosina-package-import.json disagrees with manifest projection',
  )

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
    6,
    'Expected only the 6 reviewed PCOSina files under dist/demos/pcosina',
  )
  const expectedRelFiles = new Set([
    'transcript.html',
    'media/metadata.json',
    'media/overview.css',
    'media/pcosina-avp.mp4',
    'media/poster.jpg',
    'media/walkthrough.vtt',
  ])
  for (const full of files) {
    const rel = relative(root, full).replaceAll('\\', '/')
    assert(expectedRelFiles.has(rel), `Unexpected PCOSina bundle file: ${rel}`)
  }

  for (const row of receipt.files) {
    const spec = PCOSINA_ROLE_MAPPINGS[row.role]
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
    if (row.encoding === 'utf8-lf') {
      assert(!pubBytes.includes(0x0d), `${row.targetPath} must remain LF`)
    }
  }

  for (const relHist of ['evidence/pcosina-verification.json']) {
    const [histPub, histDist] = await Promise.all([
      readFile(resolve(publicRoot, relHist)),
      readFile(resolve(distRoot, relHist)),
    ])
    assert.equal(
      sha256Hex(histPub),
      HISTORICAL_VERIFICATION_SHA256,
      'Historical /public/evidence/pcosina-verification.json must remain untouched',
    )
    assert.equal(
      sha256Hex(histDist),
      HISTORICAL_VERIFICATION_SHA256,
      'Historical /evidence/pcosina-verification.json must remain untouched',
    )
  }

  const metadata = JSON.parse(
    (await readFile(resolve(root, 'media/metadata.json'))).toString('utf8'),
  )
  const verification = JSON.parse(
    (
      await readFile(
        resolve(distRoot, 'evidence/pcosina-preview-verification.json'),
      )
    ).toString('utf8'),
  )
  const expectedGenerated = buildPcosinaShowcaseProjection(
    receipt.manifest,
    metadata,
    verification,
  )
  assert.deepEqual(
    generated,
    expectedGenerated,
    'src/content/generated/pcosina-showcase.json disagrees with canonical metadata/verification',
  )

  const vtt = await readFile(resolve(root, 'media/walkthrough.vtt'), 'utf8')
  assert.equal((vtt.match(/-->/g) ?? []).length, 44, 'Expected 44 WebVTT cues')

  const transcript = await readFile(resolve(root, 'transcript.html'), 'utf8')
  assert(
    !/<script\b/i.test(transcript),
    'transcript.html must contain no scripts',
  )
  assert.equal(
    (transcript.match(/<li>/g) ?? []).length,
    41,
    'Expected 41 narration utterances in PCOSina transcript',
  )
  assert(
    transcript.includes('Quadrant'),
    'PCOSina transcript missing Quadrant attribution',
  )
  assert(
    /independent human listening/i.test(transcript),
    'PCOSina transcript missing listening review caveat',
  )

  const pcosinaCase = await readFile(
    resolve(distRoot, 'projects/pcosina.html'),
    'utf8',
  )
  assert(
    pcosinaCase.includes('/demos/pcosina/media/walkthrough.vtt'),
    'PCOSina case study missing VTT captions path',
  )
  assert(
    pcosinaCase.includes('Read the narration transcript'),
    'PCOSina case study missing narration transcript link label',
  )
  assert(
    pcosinaCase.includes('width="1920"') &&
      pcosinaCase.includes('height="1080"'),
    'PCOSina case study video missing 1920x1080 intrinsic dimensions',
  )
  assert(
    pcosinaCase.includes('/evidence/pcosina-preview-verification.json'),
    'PCOSina case study missing preview verification evidence URL',
  )
  assert(
    pcosinaCase.includes('<h2>Sole software developer</h2>') &&
      !pcosinaCase.includes('await owner confirmation'),
    'PCOSina case study must use Sole software developer heading without obsolete awaiting-confirmation text',
  )
  assert(
    pcosinaCase.includes('Team Quadrant'),
    'PCOSina case study missing Team Quadrant attribution',
  )
  assert(
    pcosinaCase.includes(`${generated.evidenceSummary.webTestsPassed} web`) &&
      pcosinaCase.includes(
        `${generated.evidenceSummary.backendTestsPassed} backend`,
      ),
    'PCOSina case study test summary disagrees with canonical verification counts',
  )

  const aboutHtml = await readFile(resolve(distRoot, 'about.html'), 'utf8')
  assert(
    aboutHtml.includes('Team Quadrant') &&
      aboutHtml.includes('Sole software developer') &&
      !/Sole developer across PCOSina/i.test(aboutHtml) &&
      !/await owner confirmation/i.test(aboutHtml),
    'About page must credit Team Quadrant and Sole software developer cleanly without obsolete awaiting-confirmation text',
  )

  console.log(
    `PASS: PCOSina 9-payload canonical intake (${files.length} demo files, 44 VTT cues, 41 transcript utterances, Team Quadrant attribution, preserved historical evidence).`,
  )
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href
) {
  await checkPcosinaShowcase(resolve(process.argv[2] || 'dist'))
}
