import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import {
  copyFile,
  cp,
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  rm,
  symlink,
  writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, resolve } from 'node:path'
import test from 'node:test'
import { promisify } from 'node:util'
import {
  buildFreshKeepCompatManifest,
  buildFreshKeepLightweightProjection,
  FRESHKEEP_ROLE_MAPPINGS,
  importFreshKeepShowcase,
  loadAndValidateFreshKeepPackage,
  serializeDeterministicJson,
  sha256Hex,
} from './lib/freshkeep-showcase-package.mjs'
import { checkFreshKeepShowcase } from './check-freshkeep-showcase.mjs'

const execFileAsync = promisify(execFile)

const CHAPTER_IDS = [
  'overview',
  'inventory',
  'entry',
  'batches',
  'quantities',
  'dates',
  'history',
  'next',
]

async function createDisposableFreshKeepPackageAndPortfolio({
  crlfCaptions = false,
  crlfCompat = false,
} = {}) {
  const workRoot = await mkdtemp(resolve(tmpdir(), 'freshkeep-importer-test-'))
  const pkgRoot = resolve(workRoot, 'package')
  const pfRoot = resolve(workRoot, 'portfolio')

  await mkdir(pkgRoot, { recursive: true })
  await mkdir(pfRoot, { recursive: true })

  const repoRoot = process.cwd()

  // Seed binaries and stylesheets/modules verbatim from existing portfolio copies.
  for (const [role, spec] of Object.entries(FRESHKEEP_ROLE_MAPPINGS)) {
    if (role === 'verification') continue
    const dest = resolve(pkgRoot, spec.sourcePath)
    await mkdir(dirname(dest), { recursive: true })
    if (spec.encoding === 'binary') {
      await copyFile(resolve(repoRoot, spec.portfolioPath), dest)
      continue
    }
    let text = (
      await readFile(resolve(repoRoot, spec.portfolioPath), 'utf8')
    ).replace(/\r\n/g, '\n')
    if (spec.transform === 'freshkeep-html-mount-v1') {
      text = text.replaceAll('"/demos/freshkeep/', '"')
    }
    await writeFile(dest, Buffer.from(text, 'utf8'))
  }

  // Ensure showcase.json matches canonical embedHeight: 800 & optional CRLF fault test.
  const compatObj = JSON.parse(
    await readFile(resolve(pkgRoot, 'showcase.json'), 'utf8'),
  )
  compatObj.demo.embedHeight = 800
  let compatStr = serializeDeterministicJson(compatObj)
  if (crlfCompat) compatStr = compatStr.replace(/\n/g, '\r\n')
  await writeFile(
    resolve(pkgRoot, 'showcase.json'),
    Buffer.from(compatStr, 'utf8'),
  )

  if (crlfCaptions) {
    const vttText = (
      await readFile(resolve(pkgRoot, 'media/walkthrough.vtt'), 'utf8')
    ).replace(/\n/g, '\r\n')
    await writeFile(
      resolve(pkgRoot, 'media/walkthrough.vtt'),
      Buffer.from(vttText, 'utf8'),
    )
  }

  // Ensure media/metadata.json matches videoSha256 and LF.
  const mediaMetaPath = resolve(pkgRoot, 'media/metadata.json')
  const mediaMeta = JSON.parse(await readFile(mediaMetaPath, 'utf8'))
  mediaMeta.videoSha256 = sha256Hex(
    await readFile(resolve(pkgRoot, 'media/freshkeep-walkthrough.mp4')),
  )
  await writeFile(mediaMetaPath, serializeDeterministicJson(mediaMeta), 'utf8')

  // Build sanitized verification JSON.
  const evidence = {
    schemaVersion: 1,
    projectSlug: 'freshkeep',
    kind: 'historical-native-verification',
    executedOn: '2026-11-18',
    testedRevision: null,
    source: {
      path: 'docs/verification/mvp-results.json',
      bytes: 5157,
      sha256:
        'cfb0db2f0fd8cbdddc597594d5b912d9df5e9097423d952ff55c3710d04b7617',
    },
    sourceAttribution: {
      inspectedBaseline: '4677d1da414b8207a48ca219a2029ba5051e1184',
      contentCompatibleAncestor: '42a14cc330b304160a5db8c29f705a0a319a2f23',
      note: 'Disposable test historical native verification export.',
    },
    unit: {
      passed: true,
      testsPassed: 4,
      tests: ['rule1', 'rule2', 'rule3', 'rule4'],
    },
    instrumentation: {
      passed: true,
      testsPassed: 16,
      tests: ['ui1', 'ui2'],
      durationSeconds: 18,
    },
    build: { passed: true, command: ':app:assembleDebug' },
    lint: { passed: true },
    limitations: ['Historical native record, not a new browser test.'],
    sanitization: {
      policy: 'freshkeep-historical-native-export-v1',
      omitted: ['device'],
      note: 'Sanitized fixture export.',
    },
  }
  const evPath = resolve(pkgRoot, 'evidence/verification.json')
  await mkdir(dirname(evPath), { recursive: true })
  await writeFile(evPath, serializeDeterministicJson(evidence), 'utf8')

  const fileRows = []
  for (const [role, spec] of Object.entries(FRESHKEEP_ROLE_MAPPINGS)) {
    const bytes = await readFile(resolve(pkgRoot, spec.sourcePath))
    fileRows.push({
      role,
      sourcePath: spec.sourcePath,
      portfolioPath: spec.publicUrl,
      bytes: bytes.length,
      sha256: sha256Hex(bytes),
      encoding: spec.encoding,
      transform: spec.transform,
    })
  }
  fileRows.sort((a, b) => a.sourcePath.localeCompare(b.sourcePath))

  const manifest = {
    schemaVersion: 1,
    projectSlug: 'freshkeep',
    sourcePublic: false,
    packageSource: {
      baselineRevision: '4677d1da414b8207a48ca219a2029ba5051e1184',
      workingTree: 'modified',
      sourceInputs: [
        'scripts/package_showcase.py',
        'scripts/showcase_manifest.py',
      ],
      changesSha256: 'a'.repeat(64),
    },
    android: {
      version: '0.1.0',
      sourceCommit: '4677d1da414b8207a48ca219a2029ba5051e1184',
    },
    preview: {
      showcaseVersion: compatObj.showcaseVersion,
      updated: compatObj.updated,
    },
    revisions: {
      testedRevision: null,
      testedDate: '2026-11-18',
      mediaRevision: '4677d1da414b8207a48ca219a2029ba5051e1184',
      mediaDate: '2026-12-05',
      observedDeployedRevision: null,
      observedDeployedAt: null,
      deploymentStatusNote:
        'Bundled same-origin portfolio prototype; native Android unpublished.',
      attributionNote:
        'Historical native machine test record dated November 18, 2026; synthetic captures assembled Dec 5.',
    },
    demo: {
      kind: 'embedded-preview',
      previewType: 'browser-prototype',
      embedUrl: '/demos/freshkeep/demo.html',
      fullViewUrl: '/demos/freshkeep/demo.html',
      embedTitle:
        'FreshKeep interactive browser prototype with temporary sample inventory',
      persistence: 'memory-only',
      resetSupported: true,
      embedHeight: 800,
      resetNote: 'Reset restores fictional samples.',
      persistenceLabel: 'Temporary browser state only; Room stays on Android.',
    },
    avp: {
      status: 'approved',
      src: '/demos/freshkeep/media/freshkeep-walkthrough.mp4',
      poster: '/demos/freshkeep/media/poster.jpg',
      durationSeconds: 72,
      width: 1280,
      height: 720,
      provenanceKind: 'native-screen-state-sequence',
      narrationKind: 'silent-onscreen-text',
      generatedAt: '2026-12-05T15:26:15+00:00',
      capturedAt: null,
      captions: {
        mode: 'webvtt',
        vttSrc: '/demos/freshkeep/media/walkthrough.vtt',
        transcriptHref: '/demos/freshkeep/transcript.html',
        isVerbatimTranscript: true,
      },
      chapters: mediaMeta.chapters,
      caveat: mediaMeta.description,
    },
    screenshots: [
      {
        role: 'inventory',
        file: 'captures/freshkeep-inventory.webp',
        width: 720,
        height: 1600,
        captureMethod: 'synthetic-native-capture',
        capturedAt: null,
        source: 'docs/screenshots/S04-inventory.png',
        sourceSha256: null,
        reviewedSourceSha256: mediaMeta.chapters.find(
          (c) => c.id === 'inventory',
        ).sourceSha256,
        sourceBaseRevision: null,
        sourceWorkingTree: null,
        contentCompatibleAncestor: '42a14cc330b304160a5db8c29f705a0a319a2f23',
        origin: 'retained-portfolio-webp',
        attributionNote: 'Synthetic native inventory capture.',
      },
      {
        role: 'batches',
        file: 'captures/freshkeep-batches.webp',
        width: 720,
        height: 1600,
        captureMethod: 'synthetic-native-capture',
        capturedAt: null,
        source: 'docs/screenshots/S12-multiple-batches.png',
        sourceSha256: null,
        reviewedSourceSha256: mediaMeta.chapters.find((c) => c.id === 'batches')
          .sourceSha256,
        sourceBaseRevision: null,
        sourceWorkingTree: null,
        contentCompatibleAncestor: '42a14cc330b304160a5db8c29f705a0a319a2f23',
        origin: 'retained-portfolio-webp',
        attributionNote: 'Synthetic native batches capture.',
      },
    ],
    evidence: {
      file: 'evidence/verification.json',
      kind: 'historical-native-verification',
      contentEncoding: 'utf8-lf',
      source: evidence.source,
      summary: {
        executedOn: '2026-11-18',
        testedRevision: null,
        jvmTestsPassed: 4,
        deviceTestsPassed: 16,
      },
    },
    files: fileRows,
    migration: {
      kind: 'scoped-lf-export-v1',
      textFiles: [
        'transcript.html',
        'showcase.json',
        'media/walkthrough.vtt',
        'media/metadata.json',
      ].map((name) => {
        const row = fileRows.find((f) => f.sourcePath === name)
        return {
          sourcePath: name,
          sourceBytes: row.bytes,
          sourceSha256: row.sha256,
          sourceCrlfPairs: 0,
          exportBytes: row.bytes,
          exportSha256: row.sha256,
          reason: 'Disposable LF export fixture',
        }
      }),
      semanticChanges: [
        {
          sourcePath: 'showcase.json',
          field: 'demo.embedHeight',
          from: 850,
          to: 800,
          reason: 'Approved canonical embed baseline',
        },
      ],
    },
  }

  await writeFile(
    resolve(pkgRoot, 'manifest.json'),
    serializeDeterministicJson(manifest),
    'utf8',
  )
  await writeFile(
    resolve(pkgRoot, 'README.md'),
    '# Disposable FreshKeep\n',
    'utf8',
  )

  return { workRoot, pkgRoot, pfRoot, manifest }
}

async function updateFreshKeepManifestRole(pkgRoot, role) {
  const mPath = resolve(pkgRoot, 'manifest.json')
  const m = JSON.parse(await readFile(mPath, 'utf8'))
  const spec = FRESHKEEP_ROLE_MAPPINGS[role]
  const bytes = await readFile(resolve(pkgRoot, spec.sourcePath))
  const row = m.files.find((item) => item.role === role)
  row.bytes = bytes.length
  row.sha256 = sha256Hex(bytes)
  const tf = m.migration.textFiles.find((t) => t.sourcePath === spec.sourcePath)
  if (tf) {
    tf.exportBytes = bytes.length
    tf.exportSha256 = row.sha256
  }
  await writeFile(mPath, serializeDeterministicJson(m), 'utf8')
}

test('dry-run, dual-hash HTML mount, 17-payload intake, and deterministic second-run idempotence', async () => {
  const { workRoot, pkgRoot, pfRoot } =
    await createDisposableFreshKeepPackageAndPortfolio()
  try {
    const dry = await importFreshKeepShowcase({
      sourceDir: pkgRoot,
      portfolioRoot: pfRoot,
      dryRun: true,
    })
    assert.equal(dry.dryRun, true)
    assert.equal(dry.created.length, 20)
    assert.deepEqual(await readdir(pfRoot), [])

    const first = await importFreshKeepShowcase({
      sourceDir: pkgRoot,
      portfolioRoot: pfRoot,
      dryRun: false,
    })
    assert.equal(first.created.length, 20)
    assert.equal(first.updated.length, 0)

    const receipt = JSON.parse(
      await readFile(
        resolve(pfRoot, 'docs/freshkeep-package-import.json'),
        'utf8',
      ),
    )
    assert.equal(receipt.sourcePublic, false)
    assert.equal(receipt.files.length, 17)
    for (const row of receipt.files) {
      if (row.transform === 'freshkeep-html-mount-v1') {
        assert.notEqual(
          row.sourceSha256,
          row.sha256,
          `${row.sourcePath}: mounted HTML hash must differ from raw source hash`,
        )
      } else {
        assert.equal(row.sourceSha256, row.sha256)
      }
    }

    const compat = JSON.parse(
      await readFile(
        resolve(pfRoot, 'docs/freshkeep-showcase-manifest.json'),
        'utf8',
      ),
    )
    assert.equal(
      'importedAt' in compat,
      false,
      'Receipt must not include wall-clock importedAt',
    )

    const second = await importFreshKeepShowcase({
      sourceDir: pkgRoot,
      portfolioRoot: pfRoot,
      dryRun: false,
    })
    assert.deepEqual(second.created, [])
    assert.deepEqual(second.updated, [])
    assert.equal(second.unchanged.length, 20)
  } finally {
    await rm(workRoot, { recursive: true, force: true })
  }
})

test('P4-M01 enforces canonical two-space LF manifest before mutation and preserves existing targets', async () => {
  const { workRoot, pkgRoot, pfRoot, manifest } =
    await createDisposableFreshKeepPackageAndPortfolio()
  try {
    await importFreshKeepShowcase({ sourceDir: pkgRoot, portfolioRoot: pfRoot })
    const pkgFourSpace = resolve(workRoot, 'pkg-four-space')
    await cp(pkgRoot, pkgFourSpace, { recursive: true })
    await writeFile(
      resolve(pkgFourSpace, 'manifest.json'),
      `${JSON.stringify(manifest, null, 4)}\n`,
      'utf8',
    )

    const pfEmpty = resolve(workRoot, 'pf-empty')
    await mkdir(pfEmpty, { recursive: true })
    await assert.rejects(
      () =>
        importFreshKeepShowcase({
          sourceDir: pkgFourSpace,
          portfolioRoot: pfEmpty,
        }),
      /manifest\.json: noncanonical JSON serialization/,
    )
    assert.deepEqual(await readdir(pfEmpty), [])

    const preReceipt = await readFile(
      resolve(pfRoot, 'docs/freshkeep-package-import.json'),
    )
    await assert.rejects(
      () =>
        importFreshKeepShowcase({
          sourceDir: pkgFourSpace,
          portfolioRoot: pfRoot,
          dryRun: true,
        }),
      /manifest\.json: noncanonical JSON serialization/,
    )
    await assert.rejects(
      () =>
        execFileAsync(
          process.execPath,
          [
            resolve(process.cwd(), 'scripts/import-freshkeep-showcase.mjs'),
            '--source',
            pkgFourSpace,
            '--dry-run',
          ],
          { cwd: pfRoot },
        ),
      /noncanonical JSON serialization/i,
    )
    assert.deepEqual(
      await readFile(resolve(pfRoot, 'docs/freshkeep-package-import.json')),
      preReceipt,
    )
  } finally {
    await rm(workRoot, { recursive: true, force: true })
  }
})

test('P4-M04 separates raw corruption from canonical-rehashed encoding/privacy/dependency/evidence faults', async (t) => {
  const cases = [
    {
      name: 'tampered poster binary triggers raw SHA-256 mismatch',
      expectedError: /SHA-256 mismatch for media\/poster\.jpg/,
      mutate: async (pkgRoot) => {
        const p = resolve(pkgRoot, 'media/poster.jpg')
        const b = await readFile(p)
        b[b.length - 1] ^= 0xff
        await writeFile(p, b)
      },
    },
    {
      name: 'CRLF walkthrough.vtt canonically rehashed reaches utf8-lf guard',
      expectedError:
        /media\/walkthrough\.vtt: CR\/CRLF forbidden under utf8-lf encoding/,
      mutate: async (pkgRoot) => {
        const p = resolve(pkgRoot, 'media/walkthrough.vtt')
        const crlf = (await readFile(p, 'utf8')).replace(/\n/g, '\r\n')
        await writeFile(p, Buffer.from(crlf, 'utf8'))
        await updateFreshKeepManifestRole(pkgRoot, 'captions')
      },
    },
    {
      name: 'extra forbidden standalone vercel.json in package refused',
      expectedError: /Unexpected extra file in package: vercel\.json/,
      mutate: async (pkgRoot) => {
        await writeFile(resolve(pkgRoot, 'vercel.json'), '{}\n', 'utf8')
      },
    },
    {
      name: 'forbidden private repositoryUrl in manifest rejected',
      expectedError:
        /private repositoryUrl is forbidden|unexpected or missing fields/i,
      mutate: async (pkgRoot) => {
        const mPath = resolve(pkgRoot, 'manifest.json')
        const m = JSON.parse(await readFile(mPath, 'utf8'))
        m.repositoryUrl = 'https://github.com/slvcn-jsh/freshkeep'
        await writeFile(mPath, serializeDeterministicJson(m), 'utf8')
      },
    },
    {
      name: 'remote URL reference inside demo.html refused',
      expectedError: /Remote dependency forbidden in demo\.html/,
      mutate: async (pkgRoot) => {
        const dPath = resolve(pkgRoot, 'demo.html')
        const d = await readFile(dPath, 'utf8')
        await writeFile(
          dPath,
          d.replace('href="demo.css"', 'href="https://evil.example/demo.css"'),
          'utf8',
        )
        await updateFreshKeepManifestRole(pkgRoot, 'demo')
      },
    },
    {
      name: 'evidence jvmTestsPassed mismatch refused by semantic guard',
      expectedError: /evidence\/verification\.json jvmTestsPassed mismatch/,
      mutate: async (pkgRoot) => {
        const evPath = resolve(pkgRoot, 'evidence/verification.json')
        const ev = JSON.parse(await readFile(evPath, 'utf8'))
        ev.unit.testsPassed = 99
        await writeFile(evPath, serializeDeterministicJson(ev), 'utf8')
        await updateFreshKeepManifestRole(pkgRoot, 'verification')
      },
    },
  ]

  for (const c of cases) {
    const { workRoot, pkgRoot, pfRoot } =
      await createDisposableFreshKeepPackageAndPortfolio()
    try {
      await c.mutate(pkgRoot)
      await assert.rejects(
        () =>
          importFreshKeepShowcase({
            sourceDir: pkgRoot,
            portfolioRoot: pfRoot,
          }),
        c.expectedError,
        c.name,
      )
      assert.deepEqual(await readdir(pfRoot), [])
    } finally {
      await rm(workRoot, { recursive: true, force: true })
    }
  }

  // CRLF showcase.json compat file also reaches utf8-lf guard.
  const crlfCompatCase = await createDisposableFreshKeepPackageAndPortfolio({
    crlfCompat: true,
  })
  try {
    await assert.rejects(
      () =>
        importFreshKeepShowcase({
          sourceDir: crlfCompatCase.pkgRoot,
          portfolioRoot: crlfCompatCase.pfRoot,
        }),
      /showcase\.json: CR\/CRLF forbidden under utf8-lf encoding/,
    )
  } finally {
    await rm(crlfCompatCase.workRoot, { recursive: true, force: true })
  }

  // Regular source-file symlink check (explicitly report EPERM skip on non-elevated Windows).
  const symCase = await createDisposableFreshKeepPackageAndPortfolio()
  try {
    const extFile = resolve(symCase.workRoot, 'ext.txt')
    await writeFile(extFile, 'ext\n', 'utf8')
    let created = false
    try {
      await symlink(extFile, resolve(symCase.pkgRoot, 'source-link.txt'))
      created = true
    } catch (error) {
      t.diagnostic(
        `FreshKeep source regular-file symlink skipped on ${process.platform}: ${error.code || error.message}`,
      )
      created = false
    }
    if (created) {
      await assert.rejects(
        () => loadAndValidateFreshKeepPackage(symCase.pkgRoot),
        /Package must not contain symlinks: source-link\.txt/,
      )
    }
  } finally {
    await rm(symCase.workRoot, { recursive: true, force: true })
  }
})

test('LC-01, LC-02, and P4-M03 protect generated outputs, reject destination junctions, and clean failed partial stage writes', async (t) => {
  const { workRoot, pkgRoot, pfRoot, manifest } =
    await createDisposableFreshKeepPackageAndPortfolio()
  const extDir = await mkdtemp(resolve(tmpdir(), 'fk-sentinel-'))
  const sentinelPath = resolve(extDir, 'sentinel.txt')
  await writeFile(sentinelPath, 'SENTINEL\n', 'utf8')

  try {
    // 1. Initial intake & LC-01 generated-output independent-edit protections.
    await importFreshKeepShowcase({ sourceDir: pkgRoot, portfolioRoot: pfRoot })
    for (const rel of [
      'src/content/generated/freshkeep-showcase.json',
      'docs/freshkeep-showcase-manifest.json',
      'docs/freshkeep-package-import.json',
    ]) {
      const p = resolve(pfRoot, rel)
      const orig = await readFile(p)
      const parsed = JSON.parse(orig.toString('utf8'))
      if (rel === 'docs/freshkeep-package-import.json') {
        parsed.manifest.demo.resetNote = 'tampered note'
      } else {
        parsed.manualEdit = true
      }
      await writeFile(p, serializeDeterministicJson(parsed), 'utf8')
      await assert.rejects(
        () =>
          importFreshKeepShowcase({
            sourceDir: pkgRoot,
            portfolioRoot: pfRoot,
          }),
        /independently edited|modified prior receipt|manifestSha256 mismatch/i,
      )
      await writeFile(p, orig)
    }

    // 2. LC-02 directory junction containment protects external sentinel.
    for (const [parentRel, childRel] of [
      ['public/demos', 'public/demos/freshkeep'],
      ['src/content', 'src/content/generated'],
      ['.', 'docs'],
    ]) {
      const pfLinked = await mkdtemp(resolve(workRoot, 'fk-junction-'))
      await mkdir(resolve(pfLinked, parentRel), { recursive: true })
      await symlink(
        extDir,
        resolve(pfLinked, childRel),
        process.platform === 'win32' ? 'junction' : 'dir',
      )
      await assert.rejects(
        () =>
          importFreshKeepShowcase({
            sourceDir: pkgRoot,
            portfolioRoot: pfLinked,
          }),
        /symlink|junction|escaped root/i,
      )
      assert.equal(await readFile(sentinelPath, 'utf8'), 'SENTINEL\n')
    }

    const pfFileLink = await mkdtemp(resolve(workRoot, 'fk-filelink-'))
    await mkdir(resolve(pfFileLink, 'docs'), { recursive: true })
    let fileSym = false
    try {
      await symlink(
        sentinelPath,
        resolve(pfFileLink, 'docs/freshkeep-package-import.json'),
      )
      fileSym = true
    } catch (error) {
      t.diagnostic(
        `FreshKeep destination regular-file symlink skipped on ${process.platform}: ${error.code || error.message}`,
      )
    }
    if (fileSym) {
      await assert.rejects(
        () =>
          importFreshKeepShowcase({
            sourceDir: pkgRoot,
            portfolioRoot: pfFileLink,
          }),
        /symlink|junction|escaped root/i,
      )
      assert.equal(await readFile(sentinelPath, 'utf8'), 'SENTINEL\n')
    }

    // 3. P4-M03 partial staging write cleanup & rollback + distinct testedRevision vs mediaRevision V2 update.
    const pkgV2 = resolve(workRoot, 'pkg-v2')
    await cp(pkgRoot, pkgV2, { recursive: true })
    const mV2 = JSON.parse(JSON.stringify(manifest))
    mV2.revisions.testedRevision = '1111111111111111111111111111111111111111'
    mV2.evidence.summary.testedRevision = mV2.revisions.testedRevision
    mV2.revisions.mediaRevision = '2222222222222222222222222222222222222222'
    mV2.revisions.mediaDate = '2026-12-08'
    await writeFile(
      resolve(pkgV2, 'manifest.json'),
      serializeDeterministicJson(mV2),
      'utf8',
    )
    const evV2 = JSON.parse(
      await readFile(resolve(pkgV2, 'evidence/verification.json'), 'utf8'),
    )
    evV2.testedRevision = mV2.revisions.testedRevision
    await writeFile(
      resolve(pkgV2, 'evidence/verification.json'),
      serializeDeterministicJson(evV2),
      'utf8',
    )
    await updateFreshKeepManifestRole(pkgV2, 'verification')

    const v1EvBytes = await readFile(
      resolve(pfRoot, 'public/evidence/freshkeep-verification.json'),
    )
    const v1ProjBytes = await readFile(
      resolve(pfRoot, 'src/content/generated/freshkeep-showcase.json'),
    )
    let partialStage = null
    await assert.rejects(
      () =>
        importFreshKeepShowcase({
          sourceDir: pkgV2,
          portfolioRoot: pfRoot,
          writeStageFile: async (tempAbs, bytes, item) => {
            if (
              item.targetRel === 'src/content/generated/freshkeep-showcase.json'
            ) {
              await writeFile(tempAbs, Buffer.from('{"partial":', 'utf8'))
              partialStage = tempAbs
              throw new Error('Simulated ENOSPC during FreshKeep stage')
            }
            await writeFile(tempAbs, bytes)
          },
        }),
      /Simulated ENOSPC during FreshKeep stage/,
    )
    assert(partialStage)
    await assert.rejects(() => readFile(partialStage), /ENOENT/)
    assert.deepEqual(
      await readFile(
        resolve(pfRoot, 'public/evidence/freshkeep-verification.json'),
      ),
      v1EvBytes,
    )
    assert.deepEqual(
      await readFile(
        resolve(pfRoot, 'src/content/generated/freshkeep-showcase.json'),
      ),
      v1ProjBytes,
    )

    // Legitimate V2 update succeeds & separates testedRevision vs mediaRevision.
    const v2Run = await importFreshKeepShowcase({
      sourceDir: pkgV2,
      portfolioRoot: pfRoot,
    })
    assert.deepEqual(v2Run.created, [])
    assert(
      v2Run.updated.includes('src/content/generated/freshkeep-showcase.json'),
    )
    const projV2 = buildFreshKeepLightweightProjection(
      mV2,
      'b'.repeat(64),
      JSON.parse(
        await readFile(
          resolve(pfRoot, 'docs/freshkeep-package-import.json'),
          'utf8',
        ),
      ).files,
      evV2,
    )
    const compatV2 = buildFreshKeepCompatManifest(
      mV2,
      projV2
        ? JSON.parse(
            await readFile(
              resolve(pfRoot, 'docs/freshkeep-package-import.json'),
              'utf8',
            ),
          ).files
        : [],
    )
    assert.notEqual(
      projV2.revisions.testedRevision,
      projV2.revisions.mediaRevision,
    )
    assert.equal(compatV2.assets.length, 14)

    const v2Repeat = await importFreshKeepShowcase({
      sourceDir: pkgV2,
      portfolioRoot: pfRoot,
    })
    assert.deepEqual(v2Repeat.created, [])
    assert.deepEqual(v2Repeat.updated, [])
    assert.equal(v2Repeat.unchanged.length, 20)
  } finally {
    await rm(workRoot, { recursive: true, force: true })
    await rm(extDir, { recursive: true, force: true })
  }
})

test('P4-M04 passes unchanged isolated checkFreshKeepShowcase fixture and asserts single-fact disagreements', async () => {
  const { workRoot, pkgRoot, pfRoot, manifest } =
    await createDisposableFreshKeepPackageAndPortfolio()
  try {
    await importFreshKeepShowcase({ sourceDir: pkgRoot, portfolioRoot: pfRoot })
    const fakeDist = resolve(workRoot, 'dist')
    await cp(resolve(pfRoot, 'public'), fakeDist, { recursive: true })
    await mkdir(resolve(fakeDist, 'projects'), { recursive: true })

    const htmlPath = resolve(fakeDist, 'projects/freshkeep.html')
    const validHtml = [
      `<iframe src="/demos/freshkeep/demo.html" height="${manifest.demo.embedHeight}"></iframe>`,
      `<video src="/demos/freshkeep/media/freshkeep-walkthrough.mp4"></video>`,
      `<a href="/evidence/freshkeep-verification.json">Verification record</a>`,
      `<p>Silent screen-state walkthrough, not a continuous interaction recording.</p>`,
    ].join('\n')
    await writeFile(htmlPath, validHtml, 'utf8')

    const opts = {
      root: resolve(fakeDist, 'demos/freshkeep'),
      distRoot: fakeDist,
      publicRoot: resolve(pfRoot, 'public'),
      compatManifestPath: resolve(
        pfRoot,
        'docs/freshkeep-showcase-manifest.json',
      ),
      receiptPath: resolve(pfRoot, 'docs/freshkeep-package-import.json'),
      generatedPath: resolve(
        pfRoot,
        'src/content/generated/freshkeep-showcase.json',
      ),
    }

    // 1. Complete unchanged fixture passes cleanly.
    await checkFreshKeepShowcase(opts)

    // 2. Single-fact mutations trigger exact expected diagnostics.
    const genOrig = await readFile(opts.generatedPath)
    const genBad = JSON.parse(genOrig.toString('utf8'))
    genBad.demo.embedHeight = 850
    await writeFile(
      opts.generatedPath,
      serializeDeterministicJson(genBad),
      'utf8',
    )
    await assert.rejects(
      () => checkFreshKeepShowcase(opts),
      /embedHeight disagrees with import receipt/,
    )
    await writeFile(opts.generatedPath, genOrig)

    await writeFile(
      htmlPath,
      validHtml + '\n<a href="https://github.com/slvcn-jsh/freshkeep">leak</a>',
      'utf8',
    )
    await assert.rejects(
      () => checkFreshKeepShowcase(opts),
      /must never expose a private repository link/,
    )
    await writeFile(
      htmlPath,
      validHtml.replace(
        '/evidence/freshkeep-verification.json',
        '/evidence/other.json',
      ),
      'utf8',
    )
    await assert.rejects(
      () => checkFreshKeepShowcase(opts),
      /must link canonical sanitized verification record/,
    )
    await writeFile(htmlPath, validHtml, 'utf8')

    const crlfGen = Buffer.from(genOrig.toString('utf8').replace(/\n/g, '\r\n'))
    await writeFile(opts.generatedPath, crlfGen)
    await assert.rejects(
      () => checkFreshKeepShowcase(opts),
      /must preserve LF without CR bytes/,
    )
    await writeFile(opts.generatedPath, genOrig)

    assert.equal(CHAPTER_IDS.length, 8)
    await checkFreshKeepShowcase(opts)
  } finally {
    await rm(workRoot, { recursive: true, force: true })
  }
})

const ALL_20_DESTINATIONS = [
  ...Object.values(FRESHKEEP_ROLE_MAPPINGS).map((s) => s.portfolioPath),
  'src/content/generated/freshkeep-showcase.json',
  'docs/freshkeep-showcase-manifest.json',
  'docs/freshkeep-package-import.json',
]

async function snapshotAll20(pfRoot) {
  const snap = new Map()
  for (const rel of ALL_20_DESTINATIONS) {
    snap.set(rel, await readFile(resolve(pfRoot, rel)))
  }
  return snap
}

async function assertSnapshotUnchanged(pfRoot, snap, contextLabel) {
  for (const [rel, expectedBuf] of snap.entries()) {
    const actualBuf = await readFile(resolve(pfRoot, rel))
    assert(
      actualBuf.equals(expectedBuf),
      `${contextLabel}: unexpected byte modification at ${rel}`,
    )
  }
}

test('P5-M01 reconstructs prior receipt mappings and mounted HTML identities independently, refusing receipt-only and coordinated edits before writes', async () => {
  const { workRoot, pkgRoot, pfRoot } =
    await createDisposableFreshKeepPackageAndPortfolio()
  try {
    // 1. Clean first/repeat intake on V1 baseline.
    const first = await importFreshKeepShowcase({
      sourceDir: pkgRoot,
      portfolioRoot: pfRoot,
    })
    assert.equal(first.created.length, 20)
    const repeat = await importFreshKeepShowcase({
      sourceDir: pkgRoot,
      portfolioRoot: pfRoot,
    })
    assert.deepEqual(repeat.created, [])
    assert.deepEqual(repeat.updated, [])
    assert.equal(repeat.unchanged.length, 20)

    // Prepare valid V2 package upgrading all 3 HTML documents while keeping unmounted portability.
    const pkgV2 = resolve(workRoot, 'pkg-v2-html')
    await cp(pkgRoot, pkgV2, { recursive: true })
    for (const role of ['page', 'demo', 'transcript']) {
      const htmlPath = resolve(pkgV2, FRESHKEEP_ROLE_MAPPINGS[role].sourcePath)
      const htmlText = await readFile(htmlPath, 'utf8')
      await writeFile(htmlPath, `${htmlText}<!-- v2-html-update -->\n`, 'utf8')
      await updateFreshKeepManifestRole(pkgV2, role)
    }

    // Reject source HTML that is already pre-mounted before transformation.
    const pkgPremount = resolve(workRoot, 'pkg-premount')
    await cp(pkgRoot, pkgPremount, { recursive: true })
    const prePath = resolve(pkgPremount, 'index.html')
    await writeFile(
      prePath,
      (await readFile(prePath, 'utf8')).replace(
        'href="showcase.css"',
        'href="/demos/freshkeep/showcase.css"',
      ),
      'utf8',
    )
    await updateFreshKeepManifestRole(pkgPremount, 'page')
    await assert.rejects(
      () => loadAndValidateFreshKeepPackage(pkgPremount),
      /must be portable\/unmounted before freshkeep-html-mount-v1/,
    )

    const cleanReceiptBuf = await readFile(
      resolve(pfRoot, 'docs/freshkeep-package-import.json'),
    )
    const cleanCompatBuf = await readFile(
      resolve(pfRoot, 'docs/freshkeep-showcase-manifest.json'),
    )

    async function assertRefusedDryAndWrite(srcDir, expectedErrRe, label) {
      const beforeSnap = await snapshotAll20(pfRoot)
      await assert.rejects(
        () =>
          importFreshKeepShowcase({
            sourceDir: srcDir,
            portfolioRoot: pfRoot,
            dryRun: true,
          }),
        expectedErrRe,
        `${label} (dryRun)`,
      )
      await assertSnapshotUnchanged(pfRoot, beforeSnap, `${label} (dryRun)`)

      await assert.rejects(
        () =>
          importFreshKeepShowcase({
            sourceDir: srcDir,
            portfolioRoot: pfRoot,
            dryRun: false,
          }),
        expectedErrRe,
        `${label} (write)`,
      )
      await assertSnapshotUnchanged(pfRoot, beforeSnap, `${label} (write)`)
    }

    // 2. Receipt-only & coordinated HTML+receipt mutations across all three HTML roles.
    for (const role of ['page', 'demo', 'transcript']) {
      const spec = FRESHKEEP_ROLE_MAPPINGS[role]
      const targetAbs = resolve(pfRoot, spec.portfolioPath)
      const cleanHtmlBuf = await readFile(targetAbs)

      // 2a. Receipt-only sha256 mutation ('f'.repeat(64)).
      const badShaReceipt = JSON.parse(cleanReceiptBuf.toString('utf8'))
      badShaReceipt.files.find((r) => r.role === role).sha256 = 'f'.repeat(64)
      await writeFile(
        resolve(pfRoot, 'docs/freshkeep-package-import.json'),
        serializeDeterministicJson(badShaReceipt),
        'utf8',
      )
      await assertRefusedDryAndWrite(
        pkgRoot,
        /disagree with verified prior mount|sha256/i,
        `${role} receipt-only sha256`,
      )

      // 2b. Receipt-only bytes (+7) mutation.
      const badBytesReceipt = JSON.parse(cleanReceiptBuf.toString('utf8'))
      badBytesReceipt.files.find((r) => r.role === role).bytes += 7
      await writeFile(
        resolve(pfRoot, 'docs/freshkeep-package-import.json'),
        serializeDeterministicJson(badBytesReceipt),
        'utf8',
      )
      await assertRefusedDryAndWrite(
        pkgRoot,
        /disagree with verified prior mount|bytes/i,
        `${role} receipt-only bytes`,
      )

      // 2c. Receipt-only mapping mutations: targetPath, portfolioUrl, transform, and row order.
      for (const [field, badValue] of [
        ['targetPath', 'public/demos/freshkeep/other.html'],
        ['portfolioUrl', '/demos/freshkeep/other.html'],
        ['transform', 'none'],
      ]) {
        const badMapReceipt = JSON.parse(cleanReceiptBuf.toString('utf8'))
        badMapReceipt.files.find((r) => r.role === role)[field] = badValue
        await writeFile(
          resolve(pfRoot, 'docs/freshkeep-package-import.json'),
          serializeDeterministicJson(badMapReceipt),
          'utf8',
        )
        await assertRefusedDryAndWrite(
          pkgRoot,
          new RegExp(`prior receipt ${role} ${field} mismatch`),
          `${role} receipt-only ${field}`,
        )
      }

      if (role === 'page') {
        const swappedReceipt = JSON.parse(cleanReceiptBuf.toString('utf8'))
        const idxA = swappedReceipt.files.findIndex((r) => r.role === 'page')
        const idxB = swappedReceipt.files.findIndex((r) => r.role === 'demo')
        ;[swappedReceipt.files[idxA], swappedReceipt.files[idxB]] = [
          swappedReceipt.files[idxB],
          swappedReceipt.files[idxA],
        ]
        await writeFile(
          resolve(pfRoot, 'docs/freshkeep-package-import.json'),
          serializeDeterministicJson(swappedReceipt),
          'utf8',
        )
        await assertRefusedDryAndWrite(
          pkgRoot,
          /prior receipt row \d+ role mismatch/,
          'swapped receipt row order',
        )
      }

      // 2d. Coordinated HTML + receipt (+ compat manifest) edit tested against BOTH V1 and changed V2 packages.
      const ownerEditedHtml = Buffer.concat([
        cleanHtmlBuf,
        Buffer.from('<!-- owner-local-edit -->\n', 'utf8'),
      ])
      await writeFile(targetAbs, ownerEditedHtml)
      const coordReceipt = JSON.parse(cleanReceiptBuf.toString('utf8'))
      const coordRow = coordReceipt.files.find((r) => r.role === role)
      coordRow.bytes = ownerEditedHtml.length
      coordRow.sha256 = sha256Hex(ownerEditedHtml)
      await writeFile(
        resolve(pfRoot, 'docs/freshkeep-package-import.json'),
        serializeDeterministicJson(coordReceipt),
        'utf8',
      )
      const coordCompat = JSON.parse(cleanCompatBuf.toString('utf8'))
      const coordAsset = coordCompat.assets.find(
        (a) => a.name === spec.sourcePath,
      )
      coordAsset.bytes = ownerEditedHtml.length
      coordAsset.sha256 = sha256Hex(ownerEditedHtml)
      await writeFile(
        resolve(pfRoot, 'docs/freshkeep-showcase-manifest.json'),
        serializeDeterministicJson(coordCompat),
        'utf8',
      )

      await assertRefusedDryAndWrite(
        pkgRoot,
        /mounted HTML does not derive from prior manifest source/,
        `${role} coordinated edit against V1`,
      )
      await assertRefusedDryAndWrite(
        pkgV2,
        /mounted HTML does not derive from prior manifest source/,
        `${role} coordinated edit against changed V2`,
      )
      assert(
        (await readFile(targetAbs, 'utf8')).includes(
          '<!-- owner-local-edit -->',
        ),
        `${role} owner-local edit must survive refusal`,
      )

      // 2e. Prefix-strip coordinated edit on page: stripping /demos/freshkeep/ leaves candidate source == manifest source,
      // which must still fail mount round-trip validation rather than authorizing overwrite.
      if (role === 'page') {
        const strippedBuf = Buffer.from(
          cleanHtmlBuf
            .toString('utf8')
            .replace(
              'href="/demos/freshkeep/showcase.css"',
              'href="showcase.css"',
            ),
          'utf8',
        )
        await writeFile(targetAbs, strippedBuf)
        const stripReceipt = JSON.parse(cleanReceiptBuf.toString('utf8'))
        const stripRow = stripReceipt.files.find((r) => r.role === 'page')
        stripRow.bytes = strippedBuf.length
        stripRow.sha256 = sha256Hex(strippedBuf)
        await writeFile(
          resolve(pfRoot, 'docs/freshkeep-package-import.json'),
          serializeDeterministicJson(stripReceipt),
          'utf8',
        )
        await assertRefusedDryAndWrite(
          pkgRoot,
          /mounted HTML failed freshkeep-html-mount-v1 round-trip/,
          'page strip coordinated edit',
        )
      }

      // Restore clean V1 state for next role iteration.
      await writeFile(targetAbs, cleanHtmlBuf)
      await writeFile(
        resolve(pfRoot, 'docs/freshkeep-package-import.json'),
        cleanReceiptBuf,
      )
      await writeFile(
        resolve(pfRoot, 'docs/freshkeep-showcase-manifest.json'),
        cleanCompatBuf,
      )
    }

    // 3. Valid changed-package V1 -> V2 HTML upgrade still succeeds with accurate dual hashes and repeat idempotence.
    const v2DryRun = await importFreshKeepShowcase({
      sourceDir: pkgV2,
      portfolioRoot: pfRoot,
      dryRun: true,
    })
    assert.deepEqual(v2DryRun.created, [])
    assert.deepEqual(
      v2DryRun.updated.sort(),
      [
        'docs/freshkeep-package-import.json',
        'docs/freshkeep-showcase-manifest.json',
        'public/demos/freshkeep/demo.html',
        'public/demos/freshkeep/index.html',
        'public/demos/freshkeep/transcript.html',
        'src/content/generated/freshkeep-showcase.json',
      ].sort(),
    )
    assert.equal(v2DryRun.unchanged.length, 14)

    const v2Write = await importFreshKeepShowcase({
      sourceDir: pkgV2,
      portfolioRoot: pfRoot,
    })
    assert.deepEqual(v2Write.created, [])
    assert.deepEqual([...v2Write.updated].sort(), [...v2DryRun.updated].sort())
    const v2Receipt = JSON.parse(
      await readFile(
        resolve(pfRoot, 'docs/freshkeep-package-import.json'),
        'utf8',
      ),
    )
    for (const role of ['page', 'demo', 'transcript']) {
      const row = v2Receipt.files.find((f) => f.role === role)
      assert.notEqual(row.sha256, row.sourceSha256)
      assert(
        (await readFile(resolve(pfRoot, row.targetPath), 'utf8')).includes(
          '<!-- v2-html-update -->',
        ),
      )
    }

    const v2Repeat = await importFreshKeepShowcase({
      sourceDir: pkgV2,
      portfolioRoot: pfRoot,
    })
    assert.deepEqual(v2Repeat.created, [])
    assert.deepEqual(v2Repeat.updated, [])
    assert.equal(v2Repeat.unchanged.length, 20)
  } finally {
    await rm(workRoot, { recursive: true, force: true })
  }
})
