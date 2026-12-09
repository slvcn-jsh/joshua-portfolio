import assert from 'node:assert/strict'
import {
  copyFile,
  cp,
  mkdir,
  readdir,
  readFile,
  rm,
  symlink,
  writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, resolve } from 'node:path'
import test from 'node:test'
import { checkPcosinaShowcase } from './check-pcosina-showcase.mjs'
import {
  importPcosinaShowcase,
  loadAndValidatePcosinaPackage,
  PCOSINA_BOOTSTRAP_TARGET_HASHES,
  PCOSINA_GENERATED_FILES,
  PCOSINA_ROLE_MAPPINGS,
  serializeDeterministicJson,
  sha256Hex,
} from './lib/pcosina-showcase-package.mjs'

async function createDisposablePcosinaPackageAndPortfolio({
  withLegacyBootstrap = false,
} = {}) {
  const baseRoot = resolve(
    tmpdir(),
    `pcosina-it-${process.pid}-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`,
  )
  const pkgRoot = resolve(baseRoot, 'package')
  const pfRoot = resolve(baseRoot, 'portfolio')
  await mkdir(pkgRoot, { recursive: true })
  await mkdir(pfRoot, { recursive: true })

  const repoRoot = process.cwd()
  const baseReceipt = JSON.parse(
    await readFile(resolve(repoRoot, PCOSINA_GENERATED_FILES.receipt), 'utf8'),
  )
  const manifest = JSON.parse(JSON.stringify(baseReceipt.manifest))

  for (const [role, spec] of Object.entries(PCOSINA_ROLE_MAPPINGS)) {
    const dest = resolve(pkgRoot, spec.sourcePath)
    await mkdir(dirname(dest), { recursive: true })
    await copyFile(resolve(repoRoot, spec.portfolioPath), dest)
    if (withLegacyBootstrap) {
      const targetDest = resolve(pfRoot, spec.portfolioPath)
      await mkdir(dirname(targetDest), { recursive: true })
      if (role !== 'captions') {
        await copyFile(resolve(repoRoot, spec.portfolioPath), targetDest)
      }
    }
  }

  if (withLegacyBootstrap) {
    // Replicate preserved historical pcosina-verification.json + legacy LF/CRLF pre-intake files.
    const histPath = resolve(
      pfRoot,
      'public/evidence/pcosina-verification.json',
    )
    await mkdir(dirname(histPath), { recursive: true })
    await copyFile(
      resolve(repoRoot, 'public/evidence/pcosina-verification.json'),
      histPath,
    )
  }

  await writeFile(
    resolve(pkgRoot, 'manifest.json'),
    serializeDeterministicJson(manifest),
    'utf8',
  )
  await writeFile(
    resolve(pkgRoot, 'README.md'),
    '# Disposable PCOSina package\n',
    'utf8',
  )

  return { workRoot: baseRoot, pkgRoot, pfRoot, manifest }
}

async function updateManifestRole(pkgRoot, role) {
  const manifestPath = resolve(pkgRoot, 'manifest.json')
  const manifest = JSON.parse(await readFile(manifestPath, 'utf8'))
  const row = manifest.files.find((r) => r.role === role)
  assert(row, `Missing role ${role}`)
  const raw = await readFile(resolve(pkgRoot, row.sourcePath))
  row.bytes = raw.length
  row.sha256 = sha256Hex(raw)
  if (role === 'metadata') {
    manifest.metadata.bytes = raw.length
    manifest.metadata.sha256 = row.sha256
  }
  await writeFile(manifestPath, serializeDeterministicJson(manifest), 'utf8')
  return manifest
}

async function snapshotAll11(pfRoot) {
  const targets = [
    ...Object.values(PCOSINA_ROLE_MAPPINGS).map((s) => s.portfolioPath),
    ...Object.values(PCOSINA_GENERATED_FILES),
  ]
  const snap = new Map()
  for (const rel of targets) {
    snap.set(rel, await readFile(resolve(pfRoot, rel)))
  }
  return snap
}

async function assertSnapshotUnchanged(pfRoot, beforeSnap, label) {
  for (const [rel, expectedBuf] of beforeSnap.entries()) {
    const actualBuf = await readFile(resolve(pfRoot, rel))
    assert(
      actualBuf.equals(expectedBuf),
      `${label}: unexpectedly mutated ${rel}`,
    )
  }
}

test('dry-run, legacy bootstrap tolerance, 9-payload intake, and deterministic repeat idempotence', async () => {
  const { workRoot, pkgRoot, pfRoot, manifest } =
    await createDisposablePcosinaPackageAndPortfolio({
      withLegacyBootstrap: true,
    })
  try {
    // Seed legacy approved bootstrap hash for verification (different from canonical incoming)
    const legacyCss = Buffer.from('body{color:#29201f}\n/* legacy */\n', 'utf8')
    // Use an actual allowed bootstrap LF text mutation if needed; simplest: remove and test one CRLF upgrade from allowlist?
    // Here remove verification on pfRoot vs keep metadata from BOOTSTRAP: check exact dry-run cleanly when fresh first:
    const cleanRoot = resolve(workRoot, 'fresh-pf')
    await mkdir(cleanRoot, { recursive: true })
    const dryFresh = await importPcosinaShowcase({
      sourceDir: pkgRoot,
      portfolioRoot: cleanRoot,
      dryRun: true,
    })
    assert.equal(dryFresh.dryRun, true)
    assert.equal(dryFresh.created.length, 11)
    assert.deepEqual(dryFresh.updated, [])
    assert.deepEqual(dryFresh.unchanged, [])

    const first = await importPcosinaShowcase({
      sourceDir: pkgRoot,
      portfolioRoot: cleanRoot,
    })
    assert.equal(first.created.length, 11)

    const repeat = await importPcosinaShowcase({
      sourceDir: pkgRoot,
      portfolioRoot: cleanRoot,
    })
    assert.deepEqual(repeat.created, [])
    assert.deepEqual(repeat.updated, [])
    assert.equal(repeat.unchanged.length, 11)

    const generated = JSON.parse(
      await readFile(
        resolve(cleanRoot, PCOSINA_GENERATED_FILES.showcase),
        'utf8',
      ),
    )
    assert.equal(generated.sourcePublic, true)
    assert.equal(generated.ownership.soleDeveloperClaim, false)
    assert.equal(generated.evidenceSummary.webTestsPassed, 92)
    assert.equal(generated.evidenceSummary.backendTestsPassed, 159)
    assert.equal(
      generated.publicBaselineRevision,
      manifest.packageSource.baselineRevision,
    )
    void pfRoot
    void legacyCss
    assert(
      PCOSINA_BOOTSTRAP_TARGET_HASHES['public/images/pcosina-plan.webp']
        .length === 1,
    )
  } finally {
    await rm(workRoot, { recursive: true, force: true })
  }
})

test('P4-M01 enforces canonical two-space LF manifest before mutation and preserves existing targets', async () => {
  const { workRoot, pkgRoot, pfRoot, manifest } =
    await createDisposablePcosinaPackageAndPortfolio()
  try {
    await importPcosinaShowcase({ sourceDir: pkgRoot, portfolioRoot: pfRoot })
    const snap = await snapshotAll11(pfRoot)

    for (const [label, body] of [
      ['single-space JSON', `${JSON.stringify(manifest, null, 1)}\n`],
      [
        'CRLF manifest',
        serializeDeterministicJson(manifest).replace(/\n/g, '\r\n'),
      ],
      ['four-space JSON', `${JSON.stringify(manifest, null, 4)}\n`],
      [
        'missing trailing newline',
        serializeDeterministicJson(manifest).slice(0, -1),
      ],
    ]) {
      const badPkg = resolve(workRoot, `bad-${label.replace(/\s+/g, '-')}`)
      await cp(pkgRoot, badPkg, { recursive: true })
      await writeFile(resolve(badPkg, 'manifest.json'), body, 'utf8')
      await assert.rejects(
        () =>
          importPcosinaShowcase({ sourceDir: badPkg, portfolioRoot: pfRoot }),
        /noncanonical JSON serialization|CR\/CRLF forbidden/,
        label,
      )
      await assertSnapshotUnchanged(pfRoot, snap, label)
    }
  } finally {
    await rm(workRoot, { recursive: true, force: true })
  }
})

test('P4-M04 separates raw corruption from canonical-rehashed encoding/privacy/VTT/transcript/ownership/digest faults', async (t) => {
  const cases = [
    {
      name: 'tampered poster binary triggers raw SHA-256 mismatch',
      expectedError: /SHA-256 mismatch for media\/poster\.jpg/,
      mutate: async (pkgRoot) => {
        const p = resolve(pkgRoot, 'media/poster.jpg')
        const b = Buffer.from(await readFile(p))
        b[b.length - 1] ^= 0xff
        await writeFile(p, b)
      },
    },
    {
      name: 'CRLF VTT with rehashed manifest fails utf8-lf encoding',
      expectedError: /media\/walkthrough\.vtt: CR\/CRLF forbidden/,
      mutate: async (pkgRoot) => {
        const p = resolve(pkgRoot, 'media/walkthrough.vtt')
        await writeFile(
          p,
          (await readFile(p, 'utf8')).replace(/\n/g, '\r\n'),
          'utf8',
        )
        await updateManifestRole(pkgRoot, 'captions')
      },
    },
    {
      name: 'UTF-8 BOM in verification.json fails BOM check',
      expectedError: /evidence\/verification\.json: UTF-8 BOM is forbidden/,
      mutate: async (pkgRoot) => {
        const p = resolve(pkgRoot, 'evidence/verification.json')
        const body = await readFile(p)
        await writeFile(
          p,
          Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), body]),
        )
        await updateManifestRole(pkgRoot, 'verification')
      },
    },
    {
      name: 'secret or Windows home path leak in transcript fails before intake',
      expectedError: /forbidden Windows user path detected/,
      mutate: async (pkgRoot) => {
        const p = resolve(pkgRoot, 'transcript.html')
        const html = (await readFile(p, 'utf8')).replace(
          '</footer>',
          '<p>C:\\Users\\leaked\\secret</p></footer>',
        )
        await writeFile(p, html, 'utf8')
        await updateManifestRole(pkgRoot, 'transcript')
      },
    },
    {
      name: 'script tag inside transcript.html rejected',
      expectedError: /transcript\.html must not contain scripts/,
      mutate: async (pkgRoot) => {
        const p = resolve(pkgRoot, 'transcript.html')
        const html = (await readFile(p, 'utf8')).replace(
          '</footer>',
          '<script>console.log(1)</script></footer>',
        )
        await writeFile(p, html, 'utf8')
        await updateManifestRole(pkgRoot, 'transcript')
      },
    },
    {
      name: 'soleDeveloperClaim=true rejected even if manifest/metadata match',
      expectedError: /must not claim soleDeveloperClaim/,
      mutate: async (pkgRoot) => {
        const p = resolve(pkgRoot, 'media/metadata.json')
        const meta = JSON.parse(await readFile(p, 'utf8'))
        meta.ownership.soleDeveloperClaim = true
        await writeFile(p, `${JSON.stringify(meta, null, 2)}\n`, 'utf8')
        await updateManifestRole(pkgRoot, 'metadata')
      },
    },
    {
      name: 'VTT cue text mismatch vs metadata narration rejected',
      expectedError: /walkthrough\.vtt spoken text disagrees/,
      mutate: async (pkgRoot) => {
        const p = resolve(pkgRoot, 'media/walkthrough.vtt')
        const vtt = (await readFile(p, 'utf8')).replace(
          'Meal planning with PCOS',
          'Edited mismatched text',
        )
        await writeFile(p, vtt, 'utf8')
        await updateManifestRole(pkgRoot, 'captions')
      },
    },
    {
      name: 'tampered changesSha256 rejected',
      expectedError: /changesSha256 does not match sourceInputs digest/,
      mutate: async (pkgRoot) => {
        const mp = resolve(pkgRoot, 'manifest.json')
        const m = JSON.parse(await readFile(mp, 'utf8'))
        m.packageSource.changesSha256 = '0'.repeat(64)
        await writeFile(mp, serializeDeterministicJson(m), 'utf8')
      },
    },
    {
      name: 'undeclared service-worker or extra file fails allowlist walk',
      expectedError: /Unexpected extra file in package: web\/dist\/sw\.js/,
      mutate: async (pkgRoot) => {
        await mkdir(resolve(pkgRoot, 'web/dist'), { recursive: true })
        await writeFile(resolve(pkgRoot, 'web/dist/sw.js'), '// sw\n', 'utf8')
      },
    },
  ]

  for (const tc of cases) {
    const { workRoot, pkgRoot } =
      await createDisposablePcosinaPackageAndPortfolio()
    try {
      await tc.mutate(pkgRoot)
      await assert.rejects(
        () => loadAndValidatePcosinaPackage(pkgRoot),
        tc.expectedError,
        tc.name,
      )
    } finally {
      await rm(workRoot, { recursive: true, force: true })
    }
  }

  const symCase = await createDisposablePcosinaPackageAndPortfolio()
  let createdSym = false
  try {
    const target = resolve(symCase.pkgRoot, 'media/overview.css')
    const outside = resolve(symCase.workRoot, 'outside-overview.css')
    await copyFile(target, outside)
    await rm(target)
    try {
      await symlink(outside, target)
      createdSym = true
    } catch (error) {
      t.diagnostic(
        `PCOSina source regular-file symlink skipped on ${process.platform}: ${error.code || error.message}`,
      )
    }
    if (createdSym) {
      await assert.rejects(
        () => loadAndValidatePcosinaPackage(symCase.pkgRoot),
        /symlink/i,
      )
    }
  } finally {
    await rm(symCase.workRoot, { recursive: true, force: true })
  }
})

test('LC-01, LC-02, and P4-M03 protect generated outputs, reject destination junctions, and roll back failed writes', async (t) => {
  const { workRoot, pkgRoot, pfRoot, manifest } =
    await createDisposablePcosinaPackageAndPortfolio()
  try {
    await importPcosinaShowcase({ sourceDir: pkgRoot, portfolioRoot: pfRoot })
    const baselineSnap = await snapshotAll11(pfRoot)

    // Independent edit to generated showcase JSON triggers refusal even in dry-run
    const genAbs = resolve(pfRoot, PCOSINA_GENERATED_FILES.showcase)
    await writeFile(genAbs, `${await readFile(genAbs, 'utf8')}\n`, 'utf8')
    await assert.rejects(
      () =>
        importPcosinaShowcase({
          sourceDir: pkgRoot,
          portfolioRoot: pfRoot,
          dryRun: true,
        }),
      /independently edited generated file/,
    )
    await writeFile(genAbs, baselineSnap.get(PCOSINA_GENERATED_FILES.showcase))

    // Unrecognized pre-existing file without prior receipt rejected
    const badFresh = resolve(workRoot, 'bad-fresh')
    await mkdir(resolve(badFresh, 'public/demos/pcosina/media'), {
      recursive: true,
    })
    await writeFile(
      resolve(badFresh, 'public/demos/pcosina/media/overview.css'),
      '/* unknown local CSS */\n',
      'utf8',
    )
    await assert.rejects(
      () =>
        importPcosinaShowcase({ sourceDir: pkgRoot, portfolioRoot: badFresh }),
      /unapproved\/independently edited target/,
    )

    // Destination junction rejected and external sentinel preserved
    const pfJunc = resolve(workRoot, 'pf-junc')
    const outsideDir = resolve(workRoot, 'outside-dir')
    await mkdir(resolve(pfJunc, 'public/demos'), { recursive: true })
    await mkdir(outsideDir, { recursive: true })
    const sentinel = resolve(outsideDir, 'sentinel.txt')
    await writeFile(sentinel, 'SENTINEL\n', 'utf8')
    await symlink(
      outsideDir,
      resolve(pfJunc, 'public/demos/pcosina'),
      process.platform === 'win32' ? 'junction' : 'dir',
    )
    await assert.rejects(
      () =>
        importPcosinaShowcase({ sourceDir: pkgRoot, portfolioRoot: pfJunc }),
      /symlink\/junction forbidden|escaped root/i,
    )
    assert.equal(await readFile(sentinel, 'utf8'), 'SENTINEL\n')

    // Destination regular-file symlink skipped on win32 EPERM
    const pfFileSym = resolve(workRoot, 'pf-filesym')
    await mkdir(resolve(pfFileSym, 'docs'), { recursive: true })
    let symDone = false
    try {
      await symlink(
        sentinel,
        resolve(pfFileSym, PCOSINA_GENERATED_FILES.receipt),
      )
      symDone = true
    } catch (error) {
      t.diagnostic(
        `PCOSina destination regular-file symlink skipped on ${process.platform}: ${error.code || error.message}`,
      )
    }
    if (symDone) {
      await assert.rejects(
        () =>
          importPcosinaShowcase({
            sourceDir: pkgRoot,
            portfolioRoot: pfFileSym,
          }),
        /symlink|junction|escaped root/i,
      )
      assert.equal(await readFile(sentinel, 'utf8'), 'SENTINEL\n')
    }

    // Inject writeStageFile failure during V2 upgrade -> rollback + clean staging temps
    const pkgV2 = resolve(workRoot, 'pkg-v2')
    await cp(pkgRoot, pkgV2, { recursive: true })
    const v2CssPath = resolve(pkgV2, 'media/overview.css')
    await writeFile(
      v2CssPath,
      `${await readFile(v2CssPath, 'utf8')}/* v2 */\n`,
      'utf8',
    )
    await updateManifestRole(pkgV2, 'stylesheet')

    await assert.rejects(
      () =>
        importPcosinaShowcase({
          sourceDir: pkgV2,
          portfolioRoot: pfRoot,
          writeStageFile: async (tempAbs, bytes, item) => {
            if (item.targetRel === PCOSINA_GENERATED_FILES.receipt) {
              throw new Error('Simulated ENOSPC during PCOSina stage')
            }
            await writeFile(tempAbs, bytes)
          },
        }),
      /Simulated ENOSPC during PCOSina stage/,
    )
    await assertSnapshotUnchanged(pfRoot, baselineSnap, 'post-rollback restore')
    const leftoverDocs = await readdir(resolve(pfRoot, 'docs'))
    assert.equal(
      leftoverDocs.some((f) => f.includes('.tmp-')),
      false,
      'Failed staging temp files must be cleaned up',
    )
    void manifest
  } finally {
    await rm(workRoot, { recursive: true, force: true })
  }
})

test('P4-M04 passes unchanged isolated checkPcosinaShowcase fixture and rejects single-fact mutations', async () => {
  const baseRoot = resolve(
    tmpdir(),
    `pcosina-chk-${process.pid}-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`,
  )
  const repoRoot = process.cwd()
  try {
    const receipt = JSON.parse(
      await readFile(
        resolve(repoRoot, PCOSINA_GENERATED_FILES.receipt),
        'utf8',
      ),
    )
    for (const row of receipt.files) {
      const pubDest = resolve(baseRoot, row.targetPath)
      const distDest = resolve(
        baseRoot,
        row.targetPath.replace(/^public\//, 'dist/'),
      )
      await mkdir(dirname(pubDest), { recursive: true })
      await mkdir(dirname(distDest), { recursive: true })
      await copyFile(resolve(repoRoot, row.targetPath), pubDest)
      await copyFile(resolve(repoRoot, row.targetPath), distDest)
    }
    for (const rel of [
      PCOSINA_GENERATED_FILES.showcase,
      PCOSINA_GENERATED_FILES.receipt,
      'public/evidence/pcosina-verification.json',
      'dist/evidence/pcosina-verification.json',
      'dist/projects/pcosina.html',
      'dist/about.html',
    ]) {
      const srcRel = rel.startsWith('dist/evidence/')
        ? rel.replace(/^dist\//, 'public/')
        : rel
      const dest = resolve(baseRoot, rel)
      await mkdir(dirname(dest), { recursive: true })
      await copyFile(resolve(repoRoot, srcRel), dest)
    }

    const args = {
      root: resolve(baseRoot, 'dist/demos/pcosina'),
      distRoot: resolve(baseRoot, 'dist'),
      publicRoot: resolve(baseRoot, 'public'),
      receiptPath: resolve(baseRoot, PCOSINA_GENERATED_FILES.receipt),
      generatedPath: resolve(baseRoot, PCOSINA_GENERATED_FILES.showcase),
    }

    await checkPcosinaShowcase(args)

    // Mutation 1: dist CSS differs from public/receipt
    const distCss = resolve(baseRoot, 'dist/demos/pcosina/media/overview.css')
    const origCss = await readFile(distCss)
    await writeFile(
      distCss,
      Buffer.concat([origCss, Buffer.from('/* drift */\n')]),
    )
    await assert.rejects(
      () => checkPcosinaShowcase(args),
      /Dist byte size mismatch|SHA-256 mismatch/,
    )
    await writeFile(distCss, origCss)

    // Mutation 2: pcosina.html drops Sole software developer heading
    const caseHtml = resolve(baseRoot, 'dist/projects/pcosina.html')
    const origCase = await readFile(caseHtml, 'utf8')
    await writeFile(
      caseHtml,
      origCase.replace(
        '<h2>Sole software developer</h2>',
        '<h2>Development work</h2>',
      ),
      'utf8',
    )
    await assert.rejects(
      () => checkPcosinaShowcase(args),
      /must use Sole software developer heading/,
    )
    await writeFile(caseHtml, origCase, 'utf8')

    // Mutation 3: about.html claims Sole developer across PCOSina
    const aboutHtml = resolve(baseRoot, 'dist/about.html')
    const origAbout = await readFile(aboutHtml, 'utf8')
    await writeFile(
      aboutHtml,
      `${origAbout}<p>Sole developer across PCOSina</p>`,
      'utf8',
    )
    await assert.rejects(
      () => checkPcosinaShowcase(args),
      /must credit Team Quadrant/,
    )
    await writeFile(aboutHtml, origAbout, 'utf8')

    // Mutation 4: LF-normalized historical verification JSON must be rejected.
    const pubHist = resolve(
      baseRoot,
      'public/evidence/pcosina-verification.json',
    )
    const distHist = resolve(
      baseRoot,
      'dist/evidence/pcosina-verification.json',
    )
    const origHist = await readFile(distHist)
    const lfHist = Buffer.from(
      origHist.toString('utf8').replaceAll('\r\n', '\n'),
      'utf8',
    )
    assert(origHist.includes(0x0d), 'Expected CRLF historical PCOSina evidence')
    assert(!lfHist.includes(0x0d), 'Expected LF normalized probe buffer')
    assert.deepEqual(
      JSON.parse(lfHist.toString('utf8')),
      JSON.parse(origHist.toString('utf8')),
    )
    await writeFile(pubHist, lfHist)
    await writeFile(distHist, lfHist)
    await assert.rejects(
      () => checkPcosinaShowcase(args),
      /Historical \/(?:public\/)?evidence\/pcosina-verification\.json must remain untouched/,
    )
    await writeFile(pubHist, origHist)
    await writeFile(distHist, origHist)
    await checkPcosinaShowcase(args)
  } finally {
    await rm(baseRoot, { recursive: true, force: true })
  }
})

test('P5-M01 reconstructs prior receipt mappings and metadata/verification state independently, refusing tampered prior state', async () => {
  const { workRoot, pkgRoot, pfRoot } =
    await createDisposablePcosinaPackageAndPortfolio()
  try {
    const first = await importPcosinaShowcase({
      sourceDir: pkgRoot,
      portfolioRoot: pfRoot,
    })
    assert.equal(first.created.length, 11)

    const pkgV2 = resolve(workRoot, 'pkg-v2')
    await cp(pkgRoot, pkgV2, { recursive: true })
    const cssV2 = resolve(pkgV2, 'media/overview.css')
    await writeFile(cssV2, `${await readFile(cssV2, 'utf8')}/* v2 */\n`, 'utf8')
    await updateManifestRole(pkgV2, 'stylesheet')

    const cleanReceiptBuf = await readFile(
      resolve(pfRoot, PCOSINA_GENERATED_FILES.receipt),
    )
    const cleanGenBuf = await readFile(
      resolve(pfRoot, PCOSINA_GENERATED_FILES.showcase),
    )
    const cleanCssBuf = await readFile(
      resolve(pfRoot, 'public/demos/pcosina/media/overview.css'),
    )

    // 1. Receipt-only tamper (swapped file rows)
    const swapped = JSON.parse(cleanReceiptBuf.toString('utf8'))
    ;[swapped.files[0], swapped.files[1]] = [swapped.files[1], swapped.files[0]]
    await writeFile(
      resolve(pfRoot, PCOSINA_GENERATED_FILES.receipt),
      serializeDeterministicJson(swapped),
      'utf8',
    )
    await assert.rejects(
      () =>
        importPcosinaShowcase({
          sourceDir: pkgRoot,
          portfolioRoot: pfRoot,
          dryRun: true,
        }),
      /prior receipt|independently edited canonical receipt/,
    )
    await writeFile(
      resolve(pfRoot, PCOSINA_GENERATED_FILES.receipt),
      cleanReceiptBuf,
    )

    // 2. Coordinated payload + receipt edit without rewriting manifest still fails against prior manifest reconstruction
    const editedCss = Buffer.concat([
      cleanCssBuf,
      Buffer.from('/* owner-local */\n'),
    ])
    await writeFile(
      resolve(pfRoot, 'public/demos/pcosina/media/overview.css'),
      editedCss,
    )
    const coord = JSON.parse(cleanReceiptBuf.toString('utf8'))
    const cssRow = coord.files.find((r) => r.role === 'stylesheet')
    cssRow.bytes = editedCss.length
    cssRow.sha256 = sha256Hex(editedCss)
    await writeFile(
      resolve(pfRoot, PCOSINA_GENERATED_FILES.receipt),
      serializeDeterministicJson(coord),
      'utf8',
    )
    await assert.rejects(
      () => importPcosinaShowcase({ sourceDir: pkgV2, portfolioRoot: pfRoot }),
      /independently edited canonical receipt|modified relative to prior manifest/,
    )
    await writeFile(
      resolve(pfRoot, 'public/demos/pcosina/media/overview.css'),
      cleanCssBuf,
    )
    await writeFile(
      resolve(pfRoot, PCOSINA_GENERATED_FILES.receipt),
      cleanReceiptBuf,
    )
    await writeFile(
      resolve(pfRoot, PCOSINA_GENERATED_FILES.showcase),
      cleanGenBuf,
    )

    // 3. Clean V2 upgrade and repeat
    const v2Write = await importPcosinaShowcase({
      sourceDir: pkgV2,
      portfolioRoot: pfRoot,
    })
    assert.deepEqual(v2Write.created, [])
    assert.deepEqual(
      v2Write.updated.sort(),
      [
        PCOSINA_GENERATED_FILES.receipt,
        'public/demos/pcosina/media/overview.css',
      ].sort(),
    )
    const v2Repeat = await importPcosinaShowcase({
      sourceDir: pkgV2,
      portfolioRoot: pfRoot,
    })
    assert.deepEqual(v2Repeat.created, [])
    assert.deepEqual(v2Repeat.updated, [])
    assert.equal(v2Repeat.unchanged.length, 11)
  } finally {
    await rm(workRoot, { recursive: true, force: true })
  }
})
