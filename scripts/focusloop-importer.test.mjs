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
  buildFocusLoopLightweightProjection,
  FOCUSLOOP_GENERATED_FILES,
  FOCUSLOOP_ROLE_MAPPINGS,
  importFocusLoopShowcase,
  loadAndValidateFocusLoopPackage,
  serializeDeterministicJson,
  sha256Hex,
} from './lib/focusloop-showcase-package.mjs'
import { unmountFocusLoopHtml } from './mount-focusloop.mjs'
import { checkFocusLoopShowcase } from './check-focusloop-showcase.mjs'

const execFileAsync = promisify(execFile)

async function createDisposableFocusLoopPackageAndPortfolio({
  crlfCaptions = false,
  crlfBuildInfo = false,
} = {}) {
  const workRoot = await mkdtemp(resolve(tmpdir(), 'focusloop-importer-test-'))
  const pkgRoot = resolve(workRoot, 'package')
  const pfRoot = resolve(workRoot, 'portfolio')

  await mkdir(pkgRoot, { recursive: true })
  await mkdir(pfRoot, { recursive: true })

  const repoRoot = process.cwd()
  const baseReceipt = JSON.parse(
    await readFile(
      resolve(repoRoot, 'docs/focusloop-package-import.json'),
      'utf8',
    ),
  )
  const manifest = JSON.parse(JSON.stringify(baseReceipt.manifest))

  for (const [role, spec] of Object.entries(FOCUSLOOP_ROLE_MAPPINGS)) {
    const dest = resolve(pkgRoot, spec.sourcePath)
    await mkdir(dirname(dest), { recursive: true })
    if (spec.encoding === 'binary') {
      await copyFile(resolve(repoRoot, spec.portfolioPath), dest)
      continue
    }
    let text = (
      await readFile(resolve(repoRoot, spec.portfolioPath), 'utf8')
    ).replace(/\r\n/g, '\n')
    if (spec.transform === 'focusloop-html-mount-v1') {
      text = unmountFocusLoopHtml(text, spec.sourcePath)
    }
    if (crlfCaptions && role === 'captions') {
      text = text.replace(/\n/g, '\r\n')
    }
    if (crlfBuildInfo && role === 'metadata') {
      text = text.replace(/\n/g, '\r\n')
    }
    await writeFile(dest, Buffer.from(text, 'utf8'))
  }

  for (const row of manifest.files) {
    const raw = await readFile(resolve(pkgRoot, row.sourcePath))
    row.bytes = raw.length
    row.sha256 = sha256Hex(raw)
  }

  await writeFile(
    resolve(pkgRoot, 'manifest.json'),
    serializeDeterministicJson(manifest),
    'utf8',
  )
  await writeFile(
    resolve(pkgRoot, 'README.md'),
    '# Disposable FocusLoop package\n',
    'utf8',
  )

  return { workRoot, pkgRoot, pfRoot, manifest }
}

async function updateFocusLoopManifestRole(pkgRoot, role) {
  const manifestPath = resolve(pkgRoot, 'manifest.json')
  const manifest = JSON.parse(await readFile(manifestPath, 'utf8'))
  const row = manifest.files.find((r) => r.role === role)
  assert(row, `Missing role ${role}`)
  const raw = await readFile(resolve(pkgRoot, row.sourcePath))
  row.bytes = raw.length
  row.sha256 = sha256Hex(raw)
  for (const td of manifest.migration?.textDerivatives ?? []) {
    if (td.sourcePath === row.sourcePath) {
      td.output.bytes = raw.length
      td.output.sha256 = row.sha256
    }
  }
  await writeFile(manifestPath, serializeDeterministicJson(manifest), 'utf8')
  return manifest
}

async function snapshotAll25(pfRoot) {
  const targets = [
    ...Object.values(FOCUSLOOP_ROLE_MAPPINGS).map((s) => s.portfolioPath),
    ...Object.values(FOCUSLOOP_GENERATED_FILES),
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
    assert(actualBuf.equals(expectedBuf), `${label}: ${rel} was modified`)
  }
}

test('dry-run, directory-aware HTML mount, 21-payload intake, and deterministic second-run idempotence', async () => {
  const { workRoot, pkgRoot, pfRoot } =
    await createDisposableFocusLoopPackageAndPortfolio()
  try {
    const dry = await importFocusLoopShowcase({
      sourceDir: pkgRoot,
      portfolioRoot: pfRoot,
      dryRun: true,
    })
    assert.equal(dry.dryRun, true)
    assert.equal(dry.created.length, 25)
    assert.deepEqual(await readdir(pfRoot), [])

    const first = await importFocusLoopShowcase({
      sourceDir: pkgRoot,
      portfolioRoot: pfRoot,
      dryRun: false,
    })
    assert.equal(first.created.length, 25)
    assert.equal(first.updated.length, 0)

    const receipt = JSON.parse(
      await readFile(
        resolve(pfRoot, 'docs/focusloop-package-import.json'),
        'utf8',
      ),
    )
    assert.equal(receipt.sourcePublic, true)
    assert.equal(
      receipt.repositoryUrl,
      'https://github.com/slvcn-jsh/FocusLoop',
    )
    assert.equal(receipt.files.length, 21)
    for (const row of receipt.files) {
      if (row.transform === 'focusloop-html-mount-v1') {
        assert.notEqual(
          row.sourceSha256,
          row.sha256,
          `${row.sourcePath}: mounted HTML hash must differ from raw source hash`,
        )
      } else {
        assert.equal(row.sourceSha256, row.sha256)
      }
    }

    const mountedTranscript = await readFile(
      resolve(pfRoot, 'public/demos/focusloop/media/transcript.html'),
      'utf8',
    )
    assert(
      mountedTranscript.includes('href="/demos/focusloop/styles.css"'),
      'transcript.html must mount ../styles.css to /demos/focusloop/styles.css',
    )
    assert(
      mountedTranscript.includes(
        'href="/demos/focusloop/index.html#walkthrough"',
      ),
      'transcript.html must mount ../index.html#walkthrough',
    )
    assert(
      mountedTranscript.includes(
        'href="/demos/focusloop/media/walkthrough.vtt"',
      ),
      'transcript.html must mount walkthrough.vtt under media/',
    )

    const compat = JSON.parse(
      await readFile(
        resolve(pfRoot, 'docs/focusloop-showcase-manifest.json'),
        'utf8',
      ),
    )
    assert.equal(
      'imported' in compat,
      false,
      'Compat manifest must not include wall-clock imported timestamp',
    )
    assert.equal(compat.assets.length, 18)

    const second = await importFocusLoopShowcase({
      sourceDir: pkgRoot,
      portfolioRoot: pfRoot,
      dryRun: false,
    })
    assert.deepEqual(second.created, [])
    assert.deepEqual(second.updated, [])
    assert.equal(second.unchanged.length, 25)
  } finally {
    await rm(workRoot, { recursive: true, force: true })
  }
})

test('P4-M01 enforces canonical two-space LF manifest before mutation and preserves existing targets', async () => {
  const { workRoot, pkgRoot, pfRoot, manifest } =
    await createDisposableFocusLoopPackageAndPortfolio()
  try {
    await importFocusLoopShowcase({ sourceDir: pkgRoot, portfolioRoot: pfRoot })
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
        importFocusLoopShowcase({
          sourceDir: pkgFourSpace,
          portfolioRoot: pfEmpty,
        }),
      /manifest\.json: noncanonical JSON serialization/,
    )
    assert.deepEqual(await readdir(pfEmpty), [])

    const preReceipt = await readFile(
      resolve(pfRoot, 'docs/focusloop-package-import.json'),
    )
    await assert.rejects(
      () =>
        importFocusLoopShowcase({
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
            resolve(process.cwd(), 'scripts/import-focusloop-showcase.mjs'),
            '--source',
            pkgFourSpace,
            '--dry-run',
          ],
          { cwd: pfRoot },
        ),
      /noncanonical JSON serialization/i,
    )
    assert.deepEqual(
      await readFile(resolve(pfRoot, 'docs/focusloop-package-import.json')),
      preReceipt,
    )
  } finally {
    await rm(workRoot, { recursive: true, force: true })
  }
})

test('P4-M04 separates raw corruption from canonical-rehashed encoding/privacy/dependency/transcript/evidence faults', async (t) => {
  const cases = [
    {
      name: 'tampered poster binary triggers raw SHA-256 mismatch',
      expectedError: /SHA-256 mismatch for media\/walkthrough-poster\.jpg/,
      mutate: async (pkgRoot) => {
        const p = resolve(pkgRoot, 'media/walkthrough-poster.jpg')
        const b = await readFile(p)
        const mutated = Buffer.from(b)
        mutated[mutated.length - 1] ^= 0xff
        await writeFile(p, mutated)
      },
    },
    {
      name: 'CRLF captions with updated outer manifest fail utf8-lf check',
      expectedError:
        /media\/walkthrough\.vtt: CR\/CRLF forbidden under utf8-lf encoding/,
      mutate: async (pkgRoot) => {
        const p = resolve(pkgRoot, 'media/walkthrough.vtt')
        await writeFile(
          p,
          (await readFile(p, 'utf8')).replace(/\n/g, '\r\n'),
          'utf8',
        )
        await updateFocusLoopManifestRole(pkgRoot, 'captions')
      },
    },
    {
      name: 'UTF-8 BOM in verification JSON with updated manifest fails BOM check',
      expectedError:
        /evidence\/focusloop-verification\.json: UTF-8 BOM is forbidden/,
      mutate: async (pkgRoot) => {
        const p = resolve(pkgRoot, 'evidence/focusloop-verification.json')
        const body = await readFile(p)
        await writeFile(
          p,
          Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), body]),
        )
        await updateFocusLoopManifestRole(pkgRoot, 'verification')
      },
    },
    {
      name: 'private sister repo link inside text payload fails privacy check',
      expectedError: /private sister repository URL forbidden/,
      mutate: async (pkgRoot) => {
        const p = resolve(pkgRoot, 'media/transcript.md')
        const body = await readFile(p, 'utf8')
        await writeFile(
          p,
          `${body}\nhttps://github.com/slvcn-jsh/freshkeep\n`,
          'utf8',
        )
        await updateFocusLoopManifestRole(pkgRoot, 'transcript-markdown')
      },
    },
    {
      name: 'remote CDN script in demo.html fails bundle dependency isolation check',
      expectedError: /Remote dependency forbidden in demo\.html/,
      mutate: async (pkgRoot) => {
        const p = resolve(pkgRoot, 'demo.html')
        const body = await readFile(p, 'utf8')
        await writeFile(
          p,
          body.replace('src="app.mjs"', 'src="https://cdn.example/app.mjs"'),
          'utf8',
        )
        await updateFocusLoopManifestRole(pkgRoot, 'demo')
      },
    },
    {
      name: 'truncated transcript.html fails verbatim narration parity',
      expectedError: /missing verbatim chapter narration for closing/,
      mutate: async (pkgRoot) => {
        const p = resolve(pkgRoot, 'media/transcript.html')
        const body = await readFile(p, 'utf8')
        await writeFile(
          p,
          body.replace('Explore the interactive browser demo', 'Explore demo'),
          'utf8',
        )
        await updateFocusLoopManifestRole(pkgRoot, 'transcript')
      },
    },
    {
      name: 'inflated JVM count in verification JSON fails historical count invariant',
      expectedError: /evidence jvm\.passed must remain historical 36/,
      mutate: async (pkgRoot) => {
        const p = resolve(pkgRoot, 'evidence/focusloop-verification.json')
        const ev = JSON.parse(await readFile(p, 'utf8'))
        ev.historicalNative.jvm.passed = 53
        await writeFile(p, serializeDeterministicJson(ev), 'utf8')
        await updateFocusLoopManifestRole(pkgRoot, 'verification')
      },
    },
    {
      name: 'undeclared extra file inside package fails allowlist walk',
      expectedError: /Unexpected extra file in package: extra\.txt/,
      mutate: async (pkgRoot) => {
        await writeFile(resolve(pkgRoot, 'extra.txt'), 'stray\n', 'utf8')
      },
    },
  ]

  for (const tc of cases) {
    const { workRoot, pkgRoot } =
      await createDisposableFocusLoopPackageAndPortfolio()
    try {
      await tc.mutate(pkgRoot)
      await assert.rejects(
        () => loadAndValidateFocusLoopPackage(pkgRoot),
        tc.expectedError,
        tc.name,
      )
    } finally {
      await rm(workRoot, { recursive: true, force: true })
    }
  }

  const symCase = await createDisposableFocusLoopPackageAndPortfolio()
  let createdSym = false
  try {
    const target = resolve(symCase.pkgRoot, 'app.mjs')
    const backup = await readFile(target)
    const outside = resolve(symCase.workRoot, 'outside-app.mjs')
    await writeFile(outside, backup)
    await rm(target)
    try {
      await symlink(outside, target)
      createdSym = true
    } catch (error) {
      t.diagnostic(
        `FocusLoop source regular-file symlink skipped on ${process.platform}: ${error.code || error.message}`,
      )
    }
    if (createdSym) {
      await assert.rejects(
        () => loadAndValidateFocusLoopPackage(symCase.pkgRoot),
        /symlink/i,
      )
    }
  } finally {
    await rm(symCase.workRoot, { recursive: true, force: true })
  }
})

test('LC-01, LC-02, and P4-M03 protect all 4 generated outputs, reject destination junctions, and clean failed partial stage writes', async (t) => {
  const { workRoot, pkgRoot, pfRoot, manifest } =
    await createDisposableFocusLoopPackageAndPortfolio()
  const extDir = await mkdtemp(resolve(tmpdir(), 'fl-sentinel-'))
  const sentinelPath = resolve(extDir, 'sentinel.txt')
  await writeFile(sentinelPath, 'SENTINEL\n', 'utf8')

  try {
    await importFocusLoopShowcase({ sourceDir: pkgRoot, portfolioRoot: pfRoot })
    for (const rel of [
      'src/content/generated/focusloop-showcase.json',
      'src/content/focusloop-milestone.json',
      'docs/focusloop-showcase-manifest.json',
      'docs/focusloop-package-import.json',
    ]) {
      const p = resolve(pfRoot, rel)
      const orig = await readFile(p)
      const parsed = JSON.parse(orig.toString('utf8'))
      if (rel === 'docs/focusloop-package-import.json') {
        parsed.manifest.demo.resetNote = 'tampered note'
      } else {
        parsed.manualEdit = true
      }
      await writeFile(p, serializeDeterministicJson(parsed), 'utf8')
      await assert.rejects(
        () =>
          importFocusLoopShowcase({
            sourceDir: pkgRoot,
            portfolioRoot: pfRoot,
          }),
        /independently edited|modified prior receipt|manifestSha256 mismatch/i,
      )
      await writeFile(p, orig)
    }

    for (const [parentRel, childRel] of [
      ['public/demos', 'public/demos/focusloop'],
      ['src/content', 'src/content/generated'],
      ['.', 'docs'],
    ]) {
      const pfLinked = await mkdtemp(resolve(workRoot, 'fl-junction-'))
      await mkdir(resolve(pfLinked, parentRel), { recursive: true })
      await symlink(
        extDir,
        resolve(pfLinked, childRel),
        process.platform === 'win32' ? 'junction' : 'dir',
      )
      await assert.rejects(
        () =>
          importFocusLoopShowcase({
            sourceDir: pkgRoot,
            portfolioRoot: pfLinked,
          }),
        /symlink|junction|escaped root/i,
      )
      assert.equal(await readFile(sentinelPath, 'utf8'), 'SENTINEL\n')
    }

    const pfFileLink = await mkdtemp(resolve(workRoot, 'fl-filelink-'))
    await mkdir(resolve(pfFileLink, 'docs'), { recursive: true })
    let fileSym = false
    try {
      await symlink(
        sentinelPath,
        resolve(pfFileLink, 'docs/focusloop-package-import.json'),
      )
      fileSym = true
    } catch (error) {
      t.diagnostic(
        `FocusLoop destination regular-file symlink skipped on ${process.platform}: ${error.code || error.message}`,
      )
    }
    if (fileSym) {
      await assert.rejects(
        () =>
          importFocusLoopShowcase({
            sourceDir: pkgRoot,
            portfolioRoot: pfFileLink,
          }),
        /symlink|junction|escaped root/i,
      )
      assert.equal(await readFile(sentinelPath, 'utf8'), 'SENTINEL\n')
    }

    const pkgV2 = resolve(workRoot, 'pkg-v2')
    await cp(pkgRoot, pkgV2, { recursive: true })
    const mV2 = JSON.parse(JSON.stringify(manifest))
    mV2.revisions.testedRevision = '1111111111111111111111111111111111111111'
    mV2.evidence.testedRevision = mV2.revisions.testedRevision
    mV2.revisions.mediaRevision = '2222222222222222222222222222222222222222'
    mV2.revisions.mediaDate = '2026-12-08'
    mV2.android.sourceCommit = mV2.revisions.mediaRevision
    await writeFile(
      resolve(pkgV2, 'manifest.json'),
      serializeDeterministicJson(mV2),
      'utf8',
    )
    const evV2 = JSON.parse(
      await readFile(
        resolve(pkgV2, 'evidence/focusloop-verification.json'),
        'utf8',
      ),
    )
    evV2.historicalNative.testedRevision = mV2.revisions.testedRevision
    evV2.historicalNative.documentationRevision = mV2.revisions.mediaRevision
    await writeFile(
      resolve(pkgV2, 'evidence/focusloop-verification.json'),
      serializeDeterministicJson(evV2),
      'utf8',
    )
    await updateFocusLoopManifestRole(pkgV2, 'verification')

    const msV2 = JSON.parse(
      await readFile(resolve(pkgV2, 'milestone.json'), 'utf8'),
    )
    msV2.sourceCommit = mV2.revisions.mediaRevision
    await writeFile(
      resolve(pkgV2, 'milestone.json'),
      serializeDeterministicJson(msV2),
      'utf8',
    )
    await updateFocusLoopManifestRole(pkgV2, 'compatibility')

    const biV2 = JSON.parse(
      await readFile(resolve(pkgV2, 'media/build-info.json'), 'utf8'),
    )
    biV2.sourceCommit = mV2.revisions.mediaRevision
    await writeFile(
      resolve(pkgV2, 'media/build-info.json'),
      serializeDeterministicJson(biV2),
      'utf8',
    )
    await updateFocusLoopManifestRole(pkgV2, 'metadata')

    const v1EvBytes = await readFile(
      resolve(pfRoot, 'public/evidence/focusloop-verification.json'),
    )
    const v1ProjBytes = await readFile(
      resolve(pfRoot, 'src/content/generated/focusloop-showcase.json'),
    )
    let partialStage = null
    await assert.rejects(
      () =>
        importFocusLoopShowcase({
          sourceDir: pkgV2,
          portfolioRoot: pfRoot,
          writeStageFile: async (tempAbs, bytes, item) => {
            if (
              item.targetRel === 'src/content/generated/focusloop-showcase.json'
            ) {
              await writeFile(tempAbs, Buffer.from('{"partial":', 'utf8'))
              partialStage = tempAbs
              throw new Error('Simulated ENOSPC during FocusLoop stage')
            }
            await writeFile(tempAbs, bytes)
          },
        }),
      /Simulated ENOSPC during FocusLoop stage/,
    )
    assert(partialStage)
    await assert.rejects(() => readFile(partialStage), /ENOENT/)
    assert.deepEqual(
      await readFile(
        resolve(pfRoot, 'public/evidence/focusloop-verification.json'),
      ),
      v1EvBytes,
    )
    assert.deepEqual(
      await readFile(
        resolve(pfRoot, 'src/content/generated/focusloop-showcase.json'),
      ),
      v1ProjBytes,
    )

    const v2Run = await importFocusLoopShowcase({
      sourceDir: pkgV2,
      portfolioRoot: pfRoot,
    })
    assert.deepEqual(v2Run.created, [])
    assert(
      v2Run.updated.includes('src/content/generated/focusloop-showcase.json'),
    )
    const projV2 = buildFocusLoopLightweightProjection(
      mV2,
      JSON.parse(
        await readFile(
          resolve(pfRoot, 'docs/focusloop-package-import.json'),
          'utf8',
        ),
      ).files,
      evV2,
    )
    assert.notEqual(
      projV2.revisions.testedRevision,
      projV2.revisions.mediaRevision,
    )

    const v2Repeat = await importFocusLoopShowcase({
      sourceDir: pkgV2,
      portfolioRoot: pfRoot,
    })
    assert.deepEqual(v2Repeat.created, [])
    assert.deepEqual(v2Repeat.updated, [])
    assert.equal(v2Repeat.unchanged.length, 25)
  } finally {
    await rm(workRoot, { recursive: true, force: true })
    await rm(extDir, { recursive: true, force: true })
  }
})

test('P4-M04 passes unchanged isolated checkFocusLoopShowcase fixture and asserts single-fact disagreements', async () => {
  const { workRoot, pkgRoot, pfRoot, manifest } =
    await createDisposableFocusLoopPackageAndPortfolio()
  try {
    await importFocusLoopShowcase({ sourceDir: pkgRoot, portfolioRoot: pfRoot })
    const fakeDist = resolve(workRoot, 'dist')
    await cp(resolve(pfRoot, 'public'), fakeDist, { recursive: true })
    await mkdir(resolve(fakeDist, 'projects'), { recursive: true })

    const htmlPath = resolve(fakeDist, 'projects/focusloop.html')
    const validHtml = [
      `<a href="https://github.com/slvcn-jsh/FocusLoop">View source</a>`,
      `<iframe src="/demos/focusloop/demo.html" height="${manifest.demo.embedHeight}"></iframe>`,
      `<video src="/demos/focusloop/media/walkthrough.mp4"></video>`,
      `<a href="/demos/focusloop/media/transcript.html">Read the verbatim transcript</a>`,
      `<a href="/evidence/focusloop-verification.json">Verification record</a>`,
    ].join('\n')
    await writeFile(htmlPath, validHtml, 'utf8')

    const opts = {
      root: resolve(fakeDist, 'demos/focusloop'),
      distRoot: fakeDist,
      publicRoot: resolve(pfRoot, 'public'),
      compatManifestPath: resolve(
        pfRoot,
        'docs/focusloop-showcase-manifest.json',
      ),
      receiptPath: resolve(pfRoot, 'docs/focusloop-package-import.json'),
      generatedPath: resolve(
        pfRoot,
        'src/content/generated/focusloop-showcase.json',
      ),
      milestonePath: resolve(pfRoot, 'src/content/focusloop-milestone.json'),
    }

    await checkFocusLoopShowcase(opts)

    const genOrig = await readFile(opts.generatedPath)
    const genBad = JSON.parse(genOrig.toString('utf8'))
    genBad.demo.embedHeight = 800
    await writeFile(
      opts.generatedPath,
      serializeDeterministicJson(genBad),
      'utf8',
    )
    await assert.rejects(
      () => checkFocusLoopShowcase(opts),
      /embedHeight disagrees with import receipt/,
    )
    await writeFile(opts.generatedPath, genOrig)

    await writeFile(
      htmlPath,
      validHtml + '\n<a href="https://github.com/slvcn-jsh/freshkeep">leak</a>',
      'utf8',
    )
    await assert.rejects(
      () => checkFocusLoopShowcase(opts),
      /must never expose a private sister repository link/,
    )
    await writeFile(
      htmlPath,
      validHtml.replace(
        '<a href="https://github.com/slvcn-jsh/FocusLoop">View source</a>\n',
        '',
      ),
      'utf8',
    )
    await assert.rejects(
      () => checkFocusLoopShowcase(opts),
      /must link the public repository URL/,
    )
    await writeFile(
      htmlPath,
      validHtml.replace(
        '/demos/focusloop/media/transcript.html',
        '/demos/focusloop/other.html',
      ),
      'utf8',
    )
    await assert.rejects(
      () => checkFocusLoopShowcase(opts),
      /must link verbatim HTML transcript/,
    )
    await writeFile(
      htmlPath,
      validHtml.replace(
        '/evidence/focusloop-verification.json',
        '/evidence/other.json',
      ),
      'utf8',
    )
    await assert.rejects(
      () => checkFocusLoopShowcase(opts),
      /must link canonical sanitized verification record/,
    )
    await writeFile(htmlPath, validHtml, 'utf8')

    const crlfGen = Buffer.from(genOrig.toString('utf8').replace(/\n/g, '\r\n'))
    await writeFile(opts.generatedPath, crlfGen)
    await assert.rejects(
      () => checkFocusLoopShowcase(opts),
      /must preserve LF without CR bytes/,
    )
    await writeFile(opts.generatedPath, genOrig)
    await checkFocusLoopShowcase(opts)
  } finally {
    await rm(workRoot, { recursive: true, force: true })
  }
})

test('P5-M01 reconstructs prior receipt mappings and mounted HTML identities independently across page, demo, and transcript', async () => {
  const { workRoot, pkgRoot, pfRoot } =
    await createDisposableFocusLoopPackageAndPortfolio()
  try {
    const first = await importFocusLoopShowcase({
      sourceDir: pkgRoot,
      portfolioRoot: pfRoot,
    })
    assert.equal(first.created.length, 25)
    const repeat = await importFocusLoopShowcase({
      sourceDir: pkgRoot,
      portfolioRoot: pfRoot,
    })
    assert.deepEqual(repeat.created, [])
    assert.deepEqual(repeat.updated, [])
    assert.equal(repeat.unchanged.length, 25)

    const pkgV2 = resolve(workRoot, 'pkg-v2-html')
    await cp(pkgRoot, pkgV2, { recursive: true })
    for (const role of ['page', 'demo', 'transcript']) {
      const htmlPath = resolve(pkgV2, FOCUSLOOP_ROLE_MAPPINGS[role].sourcePath)
      const htmlText = await readFile(htmlPath, 'utf8')
      await writeFile(htmlPath, `${htmlText}<!-- v2-html-update -->\n`, 'utf8')
      await updateFocusLoopManifestRole(pkgV2, role)
    }

    const pkgPremount = resolve(workRoot, 'pkg-premount')
    await cp(pkgRoot, pkgPremount, { recursive: true })
    const prePath = resolve(pkgPremount, 'media/transcript.html')
    await writeFile(
      prePath,
      (await readFile(prePath, 'utf8')).replace(
        'href="../styles.css"',
        'href="/demos/focusloop/styles.css"',
      ),
      'utf8',
    )
    await updateFocusLoopManifestRole(pkgPremount, 'transcript')
    await assert.rejects(
      () => loadAndValidateFocusLoopPackage(pkgPremount),
      /must be portable\/unmounted before focusloop-html-mount-v1/,
    )

    const cleanReceiptBuf = await readFile(
      resolve(pfRoot, 'docs/focusloop-package-import.json'),
    )
    const cleanCompatBuf = await readFile(
      resolve(pfRoot, 'docs/focusloop-showcase-manifest.json'),
    )

    async function assertRefusedDryAndWrite(srcDir, expectedErrRe, label) {
      const beforeSnap = await snapshotAll25(pfRoot)
      await assert.rejects(
        () =>
          importFocusLoopShowcase({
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
          importFocusLoopShowcase({
            sourceDir: srcDir,
            portfolioRoot: pfRoot,
            dryRun: false,
          }),
        expectedErrRe,
        `${label} (write)`,
      )
      await assertSnapshotUnchanged(pfRoot, beforeSnap, `${label} (write)`)
    }

    for (const role of ['page', 'demo', 'transcript']) {
      const spec = FOCUSLOOP_ROLE_MAPPINGS[role]
      const targetAbs = resolve(pfRoot, spec.portfolioPath)
      const cleanHtmlBuf = await readFile(targetAbs)

      const badShaReceipt = JSON.parse(cleanReceiptBuf.toString('utf8'))
      badShaReceipt.files.find((r) => r.role === role).sha256 = 'f'.repeat(64)
      await writeFile(
        resolve(pfRoot, 'docs/focusloop-package-import.json'),
        serializeDeterministicJson(badShaReceipt),
        'utf8',
      )
      await assertRefusedDryAndWrite(
        pkgRoot,
        /disagree with verified prior mount|sha256/i,
        `${role} receipt-only sha256`,
      )

      const badBytesReceipt = JSON.parse(cleanReceiptBuf.toString('utf8'))
      badBytesReceipt.files.find((r) => r.role === role).bytes += 7
      await writeFile(
        resolve(pfRoot, 'docs/focusloop-package-import.json'),
        serializeDeterministicJson(badBytesReceipt),
        'utf8',
      )
      await assertRefusedDryAndWrite(
        pkgRoot,
        /disagree with verified prior mount|bytes/i,
        `${role} receipt-only bytes`,
      )

      for (const [field, badValue] of [
        ['targetPath', 'public/demos/focusloop/other.html'],
        ['portfolioUrl', '/demos/focusloop/other.html'],
        ['transform', 'none'],
      ]) {
        const badMapReceipt = JSON.parse(cleanReceiptBuf.toString('utf8'))
        badMapReceipt.files.find((r) => r.role === role)[field] = badValue
        await writeFile(
          resolve(pfRoot, 'docs/focusloop-package-import.json'),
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
        const idxB = swappedReceipt.files.findIndex(
          (r) => r.role === 'transcript',
        )
        ;[swappedReceipt.files[idxA], swappedReceipt.files[idxB]] = [
          swappedReceipt.files[idxB],
          swappedReceipt.files[idxA],
        ]
        await writeFile(
          resolve(pfRoot, 'docs/focusloop-package-import.json'),
          serializeDeterministicJson(swappedReceipt),
          'utf8',
        )
        await assertRefusedDryAndWrite(
          pkgRoot,
          /prior receipt row \d+ role mismatch/,
          'swapped receipt row order',
        )
      }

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
        resolve(pfRoot, 'docs/focusloop-package-import.json'),
        serializeDeterministicJson(coordReceipt),
        'utf8',
      )
      const coordCompat = JSON.parse(cleanCompatBuf.toString('utf8'))
      const coordAsset = coordCompat.assets.find(
        (a) => a.path === spec.publicUrl,
      )
      coordAsset.bytes = ownerEditedHtml.length
      coordAsset.sha256 = sha256Hex(ownerEditedHtml)
      await writeFile(
        resolve(pfRoot, 'docs/focusloop-showcase-manifest.json'),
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

      if (role === 'transcript') {
        const strippedBuf = Buffer.from(
          cleanHtmlBuf
            .toString('utf8')
            .replace(
              'href="/demos/focusloop/styles.css"',
              'href="../styles.css"',
            ),
          'utf8',
        )
        await writeFile(targetAbs, strippedBuf)
        const stripReceipt = JSON.parse(cleanReceiptBuf.toString('utf8'))
        const stripRow = stripReceipt.files.find((r) => r.role === 'transcript')
        stripRow.bytes = strippedBuf.length
        stripRow.sha256 = sha256Hex(strippedBuf)
        await writeFile(
          resolve(pfRoot, 'docs/focusloop-package-import.json'),
          serializeDeterministicJson(stripReceipt),
          'utf8',
        )
        await assertRefusedDryAndWrite(
          pkgRoot,
          /mounted HTML failed focusloop-html-mount-v1 round-trip/,
          'transcript strip coordinated edit',
        )
      }

      await writeFile(targetAbs, cleanHtmlBuf)
      await writeFile(
        resolve(pfRoot, 'docs/focusloop-package-import.json'),
        cleanReceiptBuf,
      )
      await writeFile(
        resolve(pfRoot, 'docs/focusloop-showcase-manifest.json'),
        cleanCompatBuf,
      )
    }

    const v2DryRun = await importFocusLoopShowcase({
      sourceDir: pkgV2,
      portfolioRoot: pfRoot,
      dryRun: true,
    })
    assert.deepEqual(v2DryRun.created, [])
    assert.deepEqual(
      v2DryRun.updated.sort(),
      [
        'docs/focusloop-package-import.json',
        'docs/focusloop-showcase-manifest.json',
        'public/demos/focusloop/demo.html',
        'public/demos/focusloop/index.html',
        'public/demos/focusloop/media/transcript.html',
      ].sort(),
    )
    assert.equal(v2DryRun.unchanged.length, 20)

    const v2Write = await importFocusLoopShowcase({
      sourceDir: pkgV2,
      portfolioRoot: pfRoot,
    })
    assert.deepEqual(v2Write.created, [])
    assert.deepEqual([...v2Write.updated].sort(), [...v2DryRun.updated].sort())
    const v2Receipt = JSON.parse(
      await readFile(
        resolve(pfRoot, 'docs/focusloop-package-import.json'),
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

    const v2Repeat = await importFocusLoopShowcase({
      sourceDir: pkgV2,
      portfolioRoot: pfRoot,
    })
    assert.deepEqual(v2Repeat.created, [])
    assert.deepEqual(v2Repeat.updated, [])
    assert.equal(v2Repeat.unchanged.length, 25)
  } finally {
    await rm(workRoot, { recursive: true, force: true })
  }
})
