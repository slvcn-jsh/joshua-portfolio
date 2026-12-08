import assert from 'node:assert/strict'
import {
  access,
  copyFile,
  cp,
  mkdir,
  mkdtemp,
  readFile,
  rm,
  symlink,
  writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, resolve } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import {
  importProcuraShowcase,
  loadAndValidateProcuraPackage,
  PROCURA_ROLE_MAPPINGS,
  serializeDeterministicJson,
  sha256Hex,
} from './lib/procura-showcase-package.mjs'
import { checkProcuraShowcase } from './check-procura-showcase.mjs'

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const DEFAULT_PACKAGE_DIR = resolve(
  REPO_ROOT,
  '..',
  '..',
  'Procura',
  'JUSWA',
  'showcase',
)

async function resolvePackageDir() {
  const override = process.env.PROCURA_SHOWCASE_PACKAGE_DIR?.trim()
  const pkgDir = override ? resolve(override) : DEFAULT_PACKAGE_DIR
  try {
    await access(resolve(pkgDir, 'manifest.json'))
    return pkgDir
  } catch {
    throw new Error(
      `Procura canonical showcase package not found at "${pkgDir}". ` +
        `Set PROCURA_SHOWCASE_PACKAGE_DIR (for example /work/repos/procura/showcase on Linux) ` +
        `or place the package at ../../Procura/JUSWA/showcase relative to portfolio-v2.`,
    )
  }
}

async function updateManifestEntryCanonically(pkgRoot, role) {
  const mPath = resolve(pkgRoot, 'manifest.json')
  const manifest = JSON.parse(await readFile(mPath, 'utf8'))
  const spec = PROCURA_ROLE_MAPPINGS[role]
  const roleBytes = await readFile(resolve(pkgRoot, spec.sourcePath))
  const row = manifest.files.find((item) => item.role === role)
  row.bytes = roleBytes.length
  row.sha256 = sha256Hex(roleBytes)

  if (
    ['avp', 'poster', 'captions', 'stylesheet', 'transcript'].includes(role)
  ) {
    const sPath = resolve(pkgRoot, 'media/metadata.json')
    const sidecar = JSON.parse(await readFile(sPath, 'utf8'))
    const asset = sidecar.assets.find((item) => item.path === spec.publicUrl)
    if (asset) {
      asset.bytes = roleBytes.length
      asset.sha256 = row.sha256
    }
    const sidecarBuf = Buffer.from(serializeDeterministicJson(sidecar), 'utf8')
    await writeFile(sPath, sidecarBuf)
    const metaRow = manifest.files.find((item) => item.role === 'metadata')
    metaRow.bytes = sidecarBuf.length
    metaRow.sha256 = sha256Hex(sidecarBuf)
  }

  await writeFile(mPath, serializeDeterministicJson(manifest), 'utf8')
}

async function createDisposablePackageAndPortfolio({
  seedDec6Captures = true,
} = {}) {
  const sourcePkgDir = await resolvePackageDir()
  const workRoot = await mkdtemp(resolve(tmpdir(), 'procura-importer-test-'))
  const pkgRoot = resolve(workRoot, 'package')
  const pfRoot = resolve(workRoot, 'portfolio')
  await cp(sourcePkgDir, pkgRoot, { recursive: true })
  await mkdir(pfRoot, { recursive: true })

  if (seedDec6Captures) {
    for (const role of ['screenshot-workspace', 'screenshot-mobile']) {
      const spec = PROCURA_ROLE_MAPPINGS[role]
      const dest = resolve(pfRoot, spec.portfolioPath)
      await mkdir(dirname(dest), { recursive: true })
      await copyFile(resolve(pkgRoot, spec.sourcePath), dest)
    }
  }

  return { workRoot, pkgRoot, pfRoot }
}

test('dry-run, bootstrap Dec 6 capture preservation, and strict idempotence on repeat', async () => {
  const { workRoot, pkgRoot, pfRoot } =
    await createDisposablePackageAndPortfolio({ seedDec6Captures: true })
  try {
    const dry = await importProcuraShowcase({
      sourceDir: pkgRoot,
      portfolioRoot: pfRoot,
      dryRun: true,
    })
    assert.equal(dry.dryRun, true)
    assert.equal(dry.unchanged.length, 2)
    assert.equal(dry.created.length, 9)
    assert.equal(dry.updated.length, 0)
    await assert.rejects(() =>
      readFile(resolve(pfRoot, 'docs/procura-package-import.json')),
    )

    const first = await importProcuraShowcase({
      sourceDir: pkgRoot,
      portfolioRoot: pfRoot,
      dryRun: false,
    })
    assert.equal(first.unchanged.length, 2)
    assert.equal(first.created.length, 9)
    assert.equal(first.updated.length, 0)

    const second = await importProcuraShowcase({
      sourceDir: pkgRoot,
      portfolioRoot: pfRoot,
      dryRun: false,
    })
    assert.deepEqual(second.created, [])
    assert.deepEqual(second.updated, [])
    assert.equal(second.unchanged.length, 11)
  } finally {
    await rm(workRoot, { recursive: true, force: true })
  }
})

test('rejects P4-M01 noncanonical manifest, raw corruption, CRLF in LF text, replaced Dec 6 capture, shared-DB/commit tampering, leak hygiene, and source symlink', async (t) => {
  const scenarios = [
    {
      name: 'noncanonical JSON key formatting (P4-M01)',
      expectedError: /noncanonical JSON serialization/,
      mutate: async (pkgRoot) => {
        const mPath = resolve(pkgRoot, 'manifest.json')
        const m = JSON.parse(await readFile(mPath, 'utf8'))
        await writeFile(mPath, `${JSON.stringify(m, null, 4)}\n`, 'utf8')
      },
    },
    {
      name: 'flipped binary byte in AVP poster',
      expectedError: /SHA-256 mismatch for media\/poster\.jpg/,
      mutate: async (pkgRoot) => {
        const p = resolve(pkgRoot, 'media/poster.jpg')
        const buf = await readFile(p)
        buf[buf.length - 1] ^= 0xff
        await writeFile(p, buf)
      },
    },
    {
      name: 'CRLF in rehashed walkthrough.vtt',
      expectedError: /CR\/CRLF forbidden under utf8-lf encoding/,
      mutate: async (pkgRoot) => {
        const vttPath = resolve(pkgRoot, 'media/walkthrough.vtt')
        const crlf = (await readFile(vttPath, 'utf8')).replace(/\n/g, '\r\n')
        await writeFile(vttPath, crlf, 'utf8')
        await updateManifestEntryCanonically(pkgRoot, 'captions')
      },
    },
    {
      name: 'unexpected extra file',
      expectedError: /Unexpected extra file in package: scratch\.tmp/,
      mutate: async (pkgRoot) => {
        await writeFile(resolve(pkgRoot, 'scratch.tmp'), 'extra', 'utf8')
      },
    },
    {
      name: 'path traversal in manifest.files',
      expectedError: /invalid segment in \.\.\/secret\.txt/,
      mutate: async (pkgRoot) => {
        const mPath = resolve(pkgRoot, 'manifest.json')
        const m = JSON.parse(await readFile(mPath, 'utf8'))
        m.files[0].sourcePath = '../secret.txt'
        await writeFile(mPath, serializeDeterministicJson(m), 'utf8')
      },
    },
    {
      name: 'replaced Dec 6 workspace screenshot even when restamped',
      expectedError: /Preserved Dec 6 procura-workspace\.webp SHA-256 mismatch/,
      mutate: async (pkgRoot) => {
        const p = resolve(pkgRoot, 'captures/procura-workspace.webp')
        const buf = await readFile(p)
        buf[buf.length - 1] ^= 0x01
        await writeFile(p, buf)
        await updateManifestEntryCanonically(pkgRoot, 'screenshot-workspace')
      },
    },
    {
      name: 'tampered sharedFictionalDatabase / resetSupported claim',
      expectedError: /demo\.resetSupported must be false/,
      mutate: async (pkgRoot) => {
        const mPath = resolve(pkgRoot, 'manifest.json')
        const m = JSON.parse(await readFile(mPath, 'utf8'))
        m.demo.resetSupported = true
        await writeFile(mPath, serializeDeterministicJson(m), 'utf8')
      },
    },
    {
      name: 'tampered publishedSourceCommitVerified claim',
      expectedError: /publishedSourceCommitVerified must be false/,
      mutate: async (pkgRoot) => {
        const mPath = resolve(pkgRoot, 'manifest.json')
        const m = JSON.parse(await readFile(mPath, 'utf8'))
        m.packageSource.publishedSourceCommitVerified = true
        await writeFile(mPath, serializeDeterministicJson(m), 'utf8')
      },
    },
    {
      name: 'private repository or session leak in verification.json',
      expectedError:
        /forbidden private source, environment, session, IP, or credential/,
      mutate: async (pkgRoot) => {
        const evPath = resolve(pkgRoot, 'evidence/verification.json')
        const ev = JSON.parse(await readFile(evPath, 'utf8'))
        ev.note = 'procura_session=leaked'
        await writeFile(evPath, serializeDeterministicJson(ev), 'utf8')
        await updateManifestEntryCanonically(pkgRoot, 'verification')
      },
    },
    {
      name: 'verification.json packagingBaseline mismatch',
      expectedError: /verification\.json packagingBaseline mismatch/,
      mutate: async (pkgRoot) => {
        const evPath = resolve(pkgRoot, 'evidence/verification.json')
        const ev = JSON.parse(await readFile(evPath, 'utf8'))
        ev.packagingBaseline = 'ffffffffffffffffffffffffffffffffffffffff'
        await writeFile(evPath, serializeDeterministicJson(ev), 'utf8')
        await updateManifestEntryCanonically(pkgRoot, 'verification')
      },
    },
  ]

  for (const scenario of scenarios) {
    const { workRoot, pkgRoot, pfRoot } =
      await createDisposablePackageAndPortfolio()
    try {
      await scenario.mutate(pkgRoot)
      await assert.rejects(
        () =>
          importProcuraShowcase({
            sourceDir: pkgRoot,
            portfolioRoot: pfRoot,
          }),
        scenario.expectedError,
        scenario.name,
      )
      await assert.rejects(() =>
        readFile(resolve(pfRoot, 'docs/procura-package-import.json')),
      )
    } finally {
      await rm(workRoot, { recursive: true, force: true })
    }
  }

  const symCase = await createDisposablePackageAndPortfolio()
  try {
    const outsideFile = resolve(symCase.workRoot, 'outside.txt')
    await writeFile(outsideFile, 'outside\n', 'utf8')
    let symlinkCreated = false
    try {
      await symlink(outsideFile, resolve(symCase.pkgRoot, 'escape-link.txt'))
      symlinkCreated = true
    } catch (error) {
      t.diagnostic(
        `Source regular-file symlink check skipped on ${process.platform}: ${error.code || error.message}`,
      )
    }
    if (symlinkCreated) {
      await assert.rejects(
        () => loadAndValidateProcuraPackage(symCase.pkgRoot),
        /Package must not contain symlinks: escape-link\.txt/,
      )
    }
  } finally {
    await rm(symCase.workRoot, { recursive: true, force: true })
  }
})

test('refuses unapproved pre-existing target, blocks destination symlink, and rolls back cleanly on mid-write failure', async (t) => {
  const { workRoot, pkgRoot, pfRoot } =
    await createDisposablePackageAndPortfolio()
  try {
    const existingTarget = resolve(
      pfRoot,
      'public/demos/procura/transcript.html',
    )
    await mkdir(dirname(existingTarget), { recursive: true })
    await writeFile(existingTarget, '<h1>Independent</h1>\n', 'utf8')
    await assert.rejects(
      () =>
        importProcuraShowcase({
          sourceDir: pkgRoot,
          portfolioRoot: pfRoot,
        }),
      /unapproved\/independently edited target/i,
    )
    await rm(existingTarget)

    await assert.rejects(() =>
      importProcuraShowcase({
        sourceDir: pkgRoot,
        portfolioRoot: pfRoot,
        injectWriteFailureAt: 'src/content/generated/procura-showcase.json',
      }),
    )
    await assert.rejects(() =>
      readFile(resolve(pfRoot, 'public/demos/procura/transcript.html')),
    )
    await assert.rejects(() =>
      readFile(resolve(pfRoot, 'docs/procura-package-import.json')),
    )

    const outsideTarget = resolve(workRoot, 'outside-target.html')
    await writeFile(outsideTarget, 'outside\n', 'utf8')
    let destLinkCreated = false
    try {
      await symlink(outsideTarget, existingTarget)
      destLinkCreated = true
    } catch (error) {
      t.diagnostic(
        `Destination regular-file symlink check skipped on ${process.platform}: ${error.code || error.message}`,
      )
    }
    if (destLinkCreated) {
      await assert.rejects(
        () =>
          importProcuraShowcase({
            sourceDir: pkgRoot,
            portfolioRoot: pfRoot,
          }),
        /destination symlink\/junction forbidden/,
      )
      await rm(existingTarget)
    }
  } finally {
    await rm(workRoot, { recursive: true, force: true })
  }
})

test('P5-M01 independent prior-state reconstruction, hostile prior receipt refusal, V2 update rollback & idempotence', async () => {
  const { workRoot, pkgRoot, pfRoot } =
    await createDisposablePackageAndPortfolio()
  try {
    const first = await importProcuraShowcase({
      sourceDir: pkgRoot,
      portfolioRoot: pfRoot,
    })
    assert.equal(first.created.length, 9)

    for (const rel of [
      'src/content/generated/procura-showcase.json',
      'docs/procura-package-import.json',
    ]) {
      const targetPath = resolve(pfRoot, rel)
      const orig = await readFile(targetPath)
      const parsed = JSON.parse(orig.toString('utf8'))
      if (rel === 'docs/procura-package-import.json') {
        parsed.manifest.demo.resetNote = 'tampered note'
      } else {
        parsed.manualNote = 'independent edit'
      }
      const tampered = Buffer.from(serializeDeterministicJson(parsed), 'utf8')
      await writeFile(targetPath, tampered)
      await assert.rejects(
        () =>
          importProcuraShowcase({
            sourceDir: pkgRoot,
            portfolioRoot: pfRoot,
            dryRun: true,
          }),
        /independently edited|modified prior receipt|manifestSha256 mismatch/i,
      )
      await assert.rejects(
        () =>
          importProcuraShowcase({
            sourceDir: pkgRoot,
            portfolioRoot: pfRoot,
            dryRun: false,
          }),
        /independently edited|modified prior receipt|manifestSha256 mismatch/i,
      )
      assert.deepEqual(await readFile(targetPath), tampered)
      await writeFile(targetPath, orig)
    }

    // Legitimate V2 update (metadata/avp date bump).
    const pkgV2 = resolve(workRoot, 'package-v2')
    await cp(pkgRoot, pkgV2, { recursive: true })
    const sidecarPath = resolve(pkgV2, 'media/metadata.json')
    const sidecar = JSON.parse(await readFile(sidecarPath, 'utf8'))
    sidecar.generatedAt = '2026-12-09T00:00:00+00:00'
    const sidecarBuf = Buffer.from(serializeDeterministicJson(sidecar), 'utf8')
    await writeFile(sidecarPath, sidecarBuf)

    const mPath = resolve(pkgV2, 'manifest.json')
    const mV2 = JSON.parse(await readFile(mPath, 'utf8'))
    mV2.revisions.mediaDate = '2026-12-09'
    const metaRow = mV2.files.find((r) => r.role === 'metadata')
    metaRow.bytes = sidecarBuf.length
    metaRow.sha256 = sha256Hex(sidecarBuf)
    await writeFile(mPath, serializeDeterministicJson(mV2), 'utf8')

    const v1Sidecar = await readFile(
      resolve(pfRoot, 'public/demos/procura/media/metadata.json'),
    )
    const v1Proj = await readFile(
      resolve(pfRoot, 'src/content/generated/procura-showcase.json'),
    )
    await assert.rejects(() =>
      importProcuraShowcase({
        sourceDir: pkgV2,
        portfolioRoot: pfRoot,
        injectWriteFailureAt: 'docs/procura-package-import.json',
      }),
    )
    assert.deepEqual(
      await readFile(
        resolve(pfRoot, 'public/demos/procura/media/metadata.json'),
      ),
      v1Sidecar,
    )
    assert.deepEqual(
      await readFile(
        resolve(pfRoot, 'src/content/generated/procura-showcase.json'),
      ),
      v1Proj,
    )

    const v2Run = await importProcuraShowcase({
      sourceDir: pkgV2,
      portfolioRoot: pfRoot,
    })
    assert.deepEqual(v2Run.updated, [
      'public/demos/procura/media/metadata.json',
      'src/content/generated/procura-showcase.json',
      'docs/procura-package-import.json',
    ])

    const v2Repeat = await importProcuraShowcase({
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

test('checkProcuraShowcase mutation checks catch dist drift, tampered historical evidence, and tampered transcript', async () => {
  const { workRoot, pkgRoot, pfRoot } =
    await createDisposablePackageAndPortfolio()
  try {
    await importProcuraShowcase({
      sourceDir: pkgRoot,
      portfolioRoot: pfRoot,
    })
    const distRoot = resolve(workRoot, 'dist')
    await cp(resolve(pfRoot, 'public'), distRoot, { recursive: true })
    await mkdir(resolve(distRoot, 'projects'), { recursive: true })
    await writeFile(
      resolve(distRoot, 'index.html'),
      '<a href="https://procura-mauve.vercel.app">Demo</a>\n',
    )
    await writeFile(
      resolve(distRoot, 'projects.html'),
      '<a href="https://procura-mauve.vercel.app">Demo</a>\n',
    )
    await writeFile(
      resolve(distRoot, 'projects/procura.html'),
      '<a href="https://procura-mauve.vercel.app">Demo</a><h3>Try the procurement workflow</h3><a href="/demos/procura/transcript.html">Transcript</a><a href="/demos/procura/media/procura-avp.mp4">72 seconds</a><a href="/evidence/procura-showcase-verification.json">Record</a><span>shared fictional read-only</span>\n',
    )
    const histSrc = resolve(
      REPO_ROOT,
      'public/evidence/procura-verification.json',
    )
    await copyFile(
      histSrc,
      resolve(pfRoot, 'public/evidence/procura-verification.json'),
    )
    await copyFile(
      histSrc,
      resolve(distRoot, 'evidence/procura-verification.json'),
    )

    const opts = {
      root: resolve(distRoot, 'demos/procura'),
      distRoot,
      publicRoot: resolve(pfRoot, 'public'),
      receiptPath: resolve(pfRoot, 'docs/procura-package-import.json'),
      generatedPath: resolve(
        pfRoot,
        'src/content/generated/procura-showcase.json',
      ),
    }

    await checkProcuraShowcase(opts)

    const histDistPath = resolve(distRoot, 'evidence/procura-verification.json')
    const origHist = await readFile(histDistPath)
    await writeFile(histDistPath, '{"tampered":true}\n', 'utf8')
    await assert.rejects(
      () => checkProcuraShowcase(opts),
      /Historical dist\/evidence\/procura-verification\.json hash drifted/,
    )
    await writeFile(histDistPath, origHist)

    const trDistPath = resolve(distRoot, 'demos/procura/transcript.html')
    const origTr = await readFile(trDistPath)
    await writeFile(
      trDistPath,
      `${origTr.toString('utf8')}<!--drift-->`,
      'utf8',
    )
    await assert.rejects(() => checkProcuraShowcase(opts))
    await writeFile(trDistPath, origTr)

    // LF-normalized historical verification JSON must be rejected.
    const histPubPath = resolve(
      pfRoot,
      'public/evidence/procura-verification.json',
    )
    const lfHist = Buffer.from(
      origHist.toString('utf8').replaceAll('\r\n', '\n'),
      'utf8',
    )
    assert(origHist.includes(0x0d), 'Expected CRLF historical Procura evidence')
    assert(!lfHist.includes(0x0d), 'Expected LF normalized probe buffer')
    assert.deepEqual(
      JSON.parse(lfHist.toString('utf8')),
      JSON.parse(origHist.toString('utf8')),
    )
    await writeFile(histPubPath, lfHist)
    await writeFile(histDistPath, lfHist)
    await assert.rejects(
      () => checkProcuraShowcase(opts),
      /Historical (?:public|dist)\/evidence\/procura-verification\.json hash drifted/,
    )
    await writeFile(histPubPath, origHist)
    await writeFile(histDistPath, origHist)
    await checkProcuraShowcase(opts)
  } finally {
    await rm(workRoot, { recursive: true, force: true })
  }
})
