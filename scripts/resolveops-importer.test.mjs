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
  importResolveOpsShowcase,
  loadAndValidateResolveOpsPackage,
  RESOLVEOPS_ROLE_MAPPINGS,
  serializeDeterministicJson,
  sha256Hex,
} from './lib/resolveops-showcase-package.mjs'
import { checkResolveOpsShowcase } from './check-resolveops-showcase.mjs'

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const DEFAULT_PACKAGE_DIR = resolve(
  REPO_ROOT,
  '..',
  '..',
  'ResolveOps',
  'moonfish',
  'showcase',
)

async function resolvePackageDir() {
  const override = process.env.RESOLVEOPS_SHOWCASE_PACKAGE_DIR?.trim()
  const pkgDir = override ? resolve(override) : DEFAULT_PACKAGE_DIR
  try {
    await access(resolve(pkgDir, 'manifest.json'))
    return pkgDir
  } catch {
    throw new Error(
      `ResolveOps canonical showcase package not found at "${pkgDir}". ` +
        `Set RESOLVEOPS_SHOWCASE_PACKAGE_DIR (for example /work/repos/resolveops/showcase on Linux) ` +
        `or place the package at ../../ResolveOps/moonfish/showcase relative to portfolio-v2.`,
    )
  }
}

async function updateManifestEntryCanonically(pkgRoot, role) {
  const mPath = resolve(pkgRoot, 'manifest.json')
  const manifest = JSON.parse(await readFile(mPath, 'utf8'))
  const spec = RESOLVEOPS_ROLE_MAPPINGS[role]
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

async function createDisposablePackageAndPortfolio() {
  const sourcePkgDir = await resolvePackageDir()
  const workRoot = await mkdtemp(resolve(tmpdir(), 'resolveops-importer-test-'))
  const pkgRoot = resolve(workRoot, 'package')
  const pfRoot = resolve(workRoot, 'portfolio')
  await cp(sourcePkgDir, pkgRoot, { recursive: true })
  await mkdir(pfRoot, { recursive: true })
  return { workRoot, pkgRoot, pfRoot }
}

test('dry-run, real intake, and strict idempotence on repeat', async () => {
  const { workRoot, pkgRoot, pfRoot } =
    await createDisposablePackageAndPortfolio()
  try {
    const dry = await importResolveOpsShowcase({
      sourceDir: pkgRoot,
      portfolioRoot: pfRoot,
      dryRun: true,
    })
    assert.equal(dry.dryRun, true)
    assert.equal(dry.created.length, 11)
    assert.equal(dry.updated.length, 0)
    assert.equal(dry.unchanged.length, 0)
    await assert.rejects(() =>
      readFile(resolve(pfRoot, 'docs/resolveops-package-import.json')),
    )

    const first = await importResolveOpsShowcase({
      sourceDir: pkgRoot,
      portfolioRoot: pfRoot,
      dryRun: false,
    })
    assert.equal(first.dryRun, false)
    assert.equal(first.created.length, 11)
    assert.equal(first.updated.length, 0)
    assert.equal(first.unchanged.length, 0)

    const second = await importResolveOpsShowcase({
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

test('rejects P4-M01 noncanonical manifest, raw corruption, CRLF in LF text, leak hygiene, and source symlink', async (t) => {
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
      name: 'unsupported schema version',
      expectedError: /manifest: unsupported schemaVersion/,
      mutate: async (pkgRoot) => {
        const mPath = resolve(pkgRoot, 'manifest.json')
        const m = JSON.parse(await readFile(mPath, 'utf8'))
        m.schemaVersion = 99
        await writeFile(mPath, serializeDeterministicJson(m), 'utf8')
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
      name: 'private repository leak in verification.json',
      expectedError: /forbidden private source, environment, IP, or credential/,
      mutate: async (pkgRoot) => {
        const evPath = resolve(pkgRoot, 'evidence/verification.json')
        const ev = JSON.parse(await readFile(evPath, 'utf8'))
        ev.note = 'https://github.com/slvcn-jsh/ResolveOps'
        await writeFile(evPath, serializeDeterministicJson(ev), 'utf8')
        await updateManifestEntryCanonically(pkgRoot, 'verification')
      },
    },
    {
      name: 'verification.json testedRevision mismatch',
      expectedError: /verification\.json testedRevision mismatch/,
      mutate: async (pkgRoot) => {
        const evPath = resolve(pkgRoot, 'evidence/verification.json')
        const ev = JSON.parse(await readFile(evPath, 'utf8'))
        ev.testedRevision = 'ffffffffffffffffffffffffffffffffffffffff'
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
          importResolveOpsShowcase({
            sourceDir: pkgRoot,
            portfolioRoot: pfRoot,
          }),
        scenario.expectedError,
        scenario.name,
      )
      await assert.rejects(() =>
        readFile(resolve(pfRoot, 'docs/resolveops-package-import.json')),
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
        () => loadAndValidateResolveOpsPackage(symCase.pkgRoot),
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
    // 1. Pre-existing unexpected target without receipt refuses.
    const existingTarget = resolve(
      pfRoot,
      'public/demos/resolveops/transcript.html',
    )
    await mkdir(dirname(existingTarget), { recursive: true })
    await writeFile(existingTarget, '<h1>Independent</h1>\n', 'utf8')
    await assert.rejects(
      () =>
        importResolveOpsShowcase({
          sourceDir: pkgRoot,
          portfolioRoot: pfRoot,
        }),
      /unapproved\/independently edited target/i,
    )
    await rm(existingTarget)

    // 2. Mid-write injected failure rolls back earlier created payloads cleanly.
    await assert.rejects(() =>
      importResolveOpsShowcase({
        sourceDir: pkgRoot,
        portfolioRoot: pfRoot,
        injectWriteFailureAt: 'src/content/generated/resolveops-showcase.json',
      }),
    )
    await assert.rejects(() =>
      readFile(resolve(pfRoot, 'public/demos/resolveops/transcript.html')),
    )
    await assert.rejects(() =>
      readFile(resolve(pfRoot, 'docs/resolveops-package-import.json')),
    )

    // 3. Destination regular-file symlink check (when OS supports creating file symlinks).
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
          importResolveOpsShowcase({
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
    const first = await importResolveOpsShowcase({
      sourceDir: pkgRoot,
      portfolioRoot: pfRoot,
    })
    assert.equal(first.created.length, 11)

    // Tamper each generated output and verify dry-run & real run refuse with zero overwrites.
    for (const rel of [
      'src/content/generated/resolveops-showcase.json',
      'docs/resolveops-package-import.json',
    ]) {
      const targetPath = resolve(pfRoot, rel)
      const orig = await readFile(targetPath)
      const parsed = JSON.parse(orig.toString('utf8'))
      if (rel === 'docs/resolveops-package-import.json') {
        parsed.manifest.demo.resetNote = 'tampered note'
      } else {
        parsed.manualNote = 'independent edit'
      }
      const tampered = Buffer.from(serializeDeterministicJson(parsed), 'utf8')
      await writeFile(targetPath, tampered)
      await assert.rejects(
        () =>
          importResolveOpsShowcase({
            sourceDir: pkgRoot,
            portfolioRoot: pfRoot,
            dryRun: true,
          }),
        /independently edited|modified prior receipt|manifestSha256 mismatch/i,
      )
      await assert.rejects(
        () =>
          importResolveOpsShowcase({
            sourceDir: pkgRoot,
            portfolioRoot: pfRoot,
            dryRun: false,
          }),
        /independently edited|modified prior receipt|manifestSha256 mismatch/i,
      )
      assert.deepEqual(await readFile(targetPath), tampered)
      await writeFile(targetPath, orig)
    }

    // Legitimate V2 update keeping testedRevision separate from mediaRevision.
    const pkgV2 = resolve(workRoot, 'package-v2')
    await cp(pkgRoot, pkgV2, { recursive: true })
    const sidecarPath = resolve(pkgV2, 'media/metadata.json')
    const sidecar = JSON.parse(await readFile(sidecarPath, 'utf8'))
    sidecar.sourceCommit = '2222222222222222222222222222222222222222'
    const sidecarBuf = Buffer.from(serializeDeterministicJson(sidecar), 'utf8')
    await writeFile(sidecarPath, sidecarBuf)

    const mPath = resolve(pkgV2, 'manifest.json')
    const mV2 = JSON.parse(await readFile(mPath, 'utf8'))
    mV2.revisions.mediaRevision = '2222222222222222222222222222222222222222'
    mV2.revisions.mediaDate = '2026-12-09'
    const metaRow = mV2.files.find((r) => r.role === 'metadata')
    metaRow.bytes = sidecarBuf.length
    metaRow.sha256 = sha256Hex(sidecarBuf)
    await writeFile(mPath, serializeDeterministicJson(mV2), 'utf8')

    // Injected mid-write failure on V2 rolls back cleanly.
    const v1Sidecar = await readFile(
      resolve(pfRoot, 'public/demos/resolveops/media/metadata.json'),
    )
    const v1Proj = await readFile(
      resolve(pfRoot, 'src/content/generated/resolveops-showcase.json'),
    )
    await assert.rejects(() =>
      importResolveOpsShowcase({
        sourceDir: pkgV2,
        portfolioRoot: pfRoot,
        injectWriteFailureAt: 'docs/resolveops-package-import.json',
      }),
    )
    assert.deepEqual(
      await readFile(
        resolve(pfRoot, 'public/demos/resolveops/media/metadata.json'),
      ),
      v1Sidecar,
    )
    assert.deepEqual(
      await readFile(
        resolve(pfRoot, 'src/content/generated/resolveops-showcase.json'),
      ),
      v1Proj,
    )

    // V2 succeeds and separates testedRevision from mediaRevision.
    const v2Run = await importResolveOpsShowcase({
      sourceDir: pkgV2,
      portfolioRoot: pfRoot,
    })
    assert.deepEqual(v2Run.updated, [
      'public/demos/resolveops/media/metadata.json',
      'src/content/generated/resolveops-showcase.json',
      'docs/resolveops-package-import.json',
    ])
    const projV2 = JSON.parse(
      await readFile(
        resolve(pfRoot, 'src/content/generated/resolveops-showcase.json'),
        'utf8',
      ),
    )
    assert.notEqual(
      projV2.revisions.testedRevision,
      projV2.revisions.mediaRevision,
    )

    // Repeat V2 is idempotent.
    const v2Repeat = await importResolveOpsShowcase({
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

test('checkResolveOpsShowcase mutation checks catch dist drift, tampered historical evidence, and tampered receipt', async () => {
  const { workRoot, pkgRoot, pfRoot } =
    await createDisposablePackageAndPortfolio()
  try {
    await importResolveOpsShowcase({
      sourceDir: pkgRoot,
      portfolioRoot: pfRoot,
    })
    const distRoot = resolve(workRoot, 'dist')
    await cp(resolve(pfRoot, 'public'), distRoot, { recursive: true })
    await mkdir(resolve(distRoot, 'projects'), { recursive: true })
    await writeFile(
      resolve(distRoot, 'index.html'),
      '<a href="https://resolveops-2vpc.onrender.com">Demo</a>\n',
    )
    await writeFile(
      resolve(distRoot, 'projects.html'),
      '<a href="https://resolveops-2vpc.onrender.com">Demo</a>\n',
    )
    await writeFile(
      resolve(distRoot, 'projects/resolveops.html'),
      '<a href="https://resolveops-2vpc.onrender.com">Demo</a><h2>Follow a request from report to resolution</h2><a href="/demos/resolveops/transcript.html">Transcript</a><a href="/demos/resolveops/media/resolveops-avp.mp4">82 seconds</a><a href="/evidence/resolveops-showcase-verification.json">Record</a><span>private workspace for two hours</span>\n',
    )
    // Copy preserved historical evidence into both public and dist for isolated check.
    const histSrc = resolve(
      REPO_ROOT,
      'public/evidence/resolveops-verification.json',
    )
    await copyFile(
      histSrc,
      resolve(pfRoot, 'public/evidence/resolveops-verification.json'),
    )
    await copyFile(
      histSrc,
      resolve(distRoot, 'evidence/resolveops-verification.json'),
    )

    const opts = {
      root: resolve(distRoot, 'demos/resolveops'),
      distRoot,
      publicRoot: resolve(pfRoot, 'public'),
      receiptPath: resolve(pfRoot, 'docs/resolveops-package-import.json'),
      generatedPath: resolve(
        pfRoot,
        'src/content/generated/resolveops-showcase.json',
      ),
    }

    await checkResolveOpsShowcase(opts)

    // 1. Mutate dist historical evidence -> must fail.
    const histDistPath = resolve(
      distRoot,
      'evidence/resolveops-verification.json',
    )
    const origHist = await readFile(histDistPath)
    await writeFile(histDistPath, '{"tampered":true}\n', 'utf8')
    await assert.rejects(
      () => checkResolveOpsShowcase(opts),
      /Historical dist\/evidence\/resolveops-verification\.json hash drifted/,
    )
    await writeFile(histDistPath, origHist)

    // 2. Mutate dist transcript -> must fail receipt dist mismatch.
    const trDistPath = resolve(distRoot, 'demos/resolveops/transcript.html')
    const origTr = await readFile(trDistPath)
    await writeFile(
      trDistPath,
      `${origTr.toString('utf8')}<!--drift-->`,
      'utf8',
    )
    await assert.rejects(
      () => checkResolveOpsShowcase(opts),
      /Dist byte size mismatch|Dist SHA-256 mismatch/,
    )
    await writeFile(trDistPath, origTr)

    // 3. LF-normalized historical verification JSON must be rejected.
    const histPubPath = resolve(
      pfRoot,
      'public/evidence/resolveops-verification.json',
    )
    const lfHist = Buffer.from(
      origHist.toString('utf8').replaceAll('\r\n', '\n'),
      'utf8',
    )
    assert(
      origHist.includes(0x0d),
      'Expected CRLF historical ResolveOps evidence',
    )
    assert(!lfHist.includes(0x0d), 'Expected LF normalized probe buffer')
    assert.deepEqual(
      JSON.parse(lfHist.toString('utf8')),
      JSON.parse(origHist.toString('utf8')),
    )
    await writeFile(histPubPath, lfHist)
    await writeFile(histDistPath, lfHist)
    await assert.rejects(
      () => checkResolveOpsShowcase(opts),
      /Historical (?:public|dist)\/evidence\/resolveops-verification\.json hash drifted/,
    )
    await writeFile(histPubPath, origHist)
    await writeFile(histDistPath, origHist)
    await checkResolveOpsShowcase(opts)
  } finally {
    await rm(workRoot, { recursive: true, force: true })
  }
})
