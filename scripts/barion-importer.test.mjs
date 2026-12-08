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
  buildAvpManifestProjection,
  buildLightweightProjection,
  importBarionShowcase,
  loadAndValidateBarionPackage,
  ROLE_MAPPINGS,
  serializeDeterministicJson,
  sha256Hex,
} from './lib/barion-showcase-package.mjs'
import { checkBarionShowcase } from './check-barion-showcase.mjs'

const execFileAsync = promisify(execFile)

async function updateManifestEntryCanonically(pkgRoot, role) {
  const mPath = resolve(pkgRoot, 'manifest.json')
  const manifest = JSON.parse(await readFile(mPath, 'utf8'))
  const spec = ROLE_MAPPINGS[role]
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

const STALE_CRLF_SIDECAR_OBJ = {
  generatedAt: '2026-12-06T06:37:15.056268+00:00',
  liveUrl: 'https://barion-lemon.vercel.app',
  sourceCommit: '0a86e2c',
  resolution: '1280x720',
  durationSeconds: 81.27,
  narration: 'Microsoft Zira Desktop',
  chapters: [
    {
      key: 'overview',
      title: 'From source material to the next review.',
      screenshot: '01-home.png',
      clipSeconds: 11.09,
    },
    {
      key: 'recall',
      title: 'Recall first, then check the answer.',
      screenshot: '02-study-front.png',
      clipSeconds: 9.37,
    },
    {
      key: 'provenance',
      title: 'Every answer linked to source text.',
      screenshot: '03-study-evidence.png',
      clipSeconds: 9.78,
    },
    {
      key: 'scheduling',
      title: 'Deterministic scheduling with instant undo.',
      screenshot: '04-study-undo.png',
      clipSeconds: 9.41,
    },
    {
      key: 'modes',
      title: 'Separate long-term recall from cramming.',
      screenshot: '05-modes.png',
      clipSeconds: 10.81,
    },
    {
      key: 'sources',
      title: 'Inspectable sources and review gates.',
      screenshot: '06-source-detail.png',
      clipSeconds: 10.4,
    },
    {
      key: 'bari',
      title: 'Grounded tutor with clear AI boundaries.',
      screenshot: '07-bari-tutor.png',
      clipSeconds: 11.12,
    },
    {
      key: 'privacy',
      title: 'Your library stays on your device.',
      screenshot: '08-data-privacy.png',
      clipSeconds: 12.42,
    },
  ],
  assets: [
    {
      path: '/demos/barion/media/barion-avp.mp4',
      bytes: 2679371,
      sha256:
        '67f89bf5f96f546a06faa6e3583485549eb5e83ce73bd2f023e9876f22270445',
    },
    {
      path: '/demos/barion/media/poster.jpg',
      bytes: 98360,
      sha256:
        '6ea27b1a011d6b42ad3313db3643ce8126bb91c8c63e5f178ef862f2a2004bc4',
    },
    {
      path: '/demos/barion/media/walkthrough.vtt',
      bytes: 1852,
      sha256:
        '6be2eb0d403661783241189fa2881ea7f116e3998334994a644b01ef8205ede3',
    },
    {
      path: '/demos/barion/media/overview.css',
      bytes: 1955,
      sha256:
        '89221c8568f8256c178e4f2be32eabe43cb85f5bb833405956d56ef24c5947dd',
    },
    {
      path: '/demos/barion/transcript.html',
      bytes: 5525,
      sha256:
        '2ff5235ffc4323540283b82925176c20cfe05e06bb827e1ee7ef97be784eb87a',
    },
  ],
}

async function createDisposablePackageAndPortfolio({
  crlfSidecar = false,
  withBootstrapStaleSidecar = false,
  symlinksSupportedTest = false,
} = {}) {
  const workRoot = await mkdtemp(resolve(tmpdir(), 'barion-importer-test-'))
  const pkgRoot = resolve(workRoot, 'package')
  const pfRoot = resolve(workRoot, 'portfolio')

  await mkdir(pkgRoot, { recursive: true })
  await mkdir(pfRoot, { recursive: true })

  const repoRoot = process.cwd()

  // Seed package payload from retained portfolio assets (raw buffer copy).
  for (const [role, spec] of Object.entries(ROLE_MAPPINGS)) {
    if (role === 'metadata') continue
    const dest = resolve(pkgRoot, spec.sourcePath)
    await mkdir(dirname(dest), { recursive: true })
    await copyFile(resolve(repoRoot, spec.portfolioPath), dest)
  }

  // Synthesize valid LF metadata.json from the actual AVP payload buffers.
  const rawSidecar = STALE_CRLF_SIDECAR_OBJ
  const assetList = []
  for (const avpRole of [
    'avp',
    'poster',
    'captions',
    'stylesheet',
    'transcript',
  ]) {
    const spec = ROLE_MAPPINGS[avpRole]
    const bytes = await readFile(resolve(pkgRoot, spec.sourcePath))
    assetList.push({
      path: spec.publicUrl,
      bytes: bytes.length,
      sha256: sha256Hex(bytes),
    })
  }
  const sidecarJson = { ...rawSidecar, assets: assetList }
  let sidecarStr = serializeDeterministicJson(sidecarJson)
  if (crlfSidecar) sidecarStr = sidecarStr.replace(/\n/g, '\r\n')
  await writeFile(
    resolve(pkgRoot, 'media/metadata.json'),
    Buffer.from(sidecarStr, 'utf8'),
  )

  // Build ManifestV1 (files lexically sorted by sourcePath).
  const fileEntries = []
  for (const [role, spec] of Object.entries(ROLE_MAPPINGS)) {
    const bytes = await readFile(resolve(pkgRoot, spec.sourcePath))
    fileEntries.push({
      role,
      sourcePath: spec.sourcePath,
      portfolioPath: spec.publicUrl,
      bytes: bytes.length,
      sha256: sha256Hex(bytes),
      encoding: spec.encoding,
    })
  }
  fileEntries.sort((a, b) => a.sourcePath.localeCompare(b.sourcePath))

  const manifest = {
    schemaVersion: 1,
    projectSlug: 'barion',
    repositoryUrl: 'https://github.com/slvcn-jsh/barion',
    packageSource: {
      baselineRevision: '28e4070791e3973017773f90d68f00b3632f8f5b',
      workingTree: 'clean',
      changesSha256: null,
    },
    revisions: {
      testedRevision: '0a86e2c05c9d5531ca16a07f3d79b458e4abbae6',
      testedDate: '2026-12-06',
      mediaRevision: '0a86e2c05c9d5531ca16a07f3d79b458e4abbae6',
      mediaDate: '2026-12-06',
      observedDeployedRevision: null,
      observedDeployedAt: null,
      deploymentStatusNote:
        'Live host https://barion-lemon.vercel.app reported historical HTTP 200 checks; no deployed commit endpoint exposed.',
      attributionNote:
        'Local study and OPFS persistence require no signup; optional cloud AI requires sign-in.',
    },
    demo: {
      kind: 'external-launch',
      url: 'https://barion-lemon.vercel.app',
      resetSupported: false,
      resetNote:
        'Manage decks, local SQLite backups, and resets directly inside Barion’s isolated browser workspace.',
      signupRequiredForLocalStudy: false,
      cloudAiRequiresSignIn: true,
      medicalAdvice: false,
      storage: 'browser-opfs-sqlite-per-visitor',
      requiredHeaders: {
        crossOriginOpenerPolicy: 'same-origin',
        crossOriginEmbedderPolicy: 'credentialless',
        xFrameOptions: 'DENY',
      },
    },
    avp: {
      status: 'approved',
      durationSeconds: 81.27,
      width: 1280,
      height: 720,
      captureMethod: 'narrated-live-browser-capture-sequence',
      narrationKind: 'synthetic-speech',
      voice: 'Microsoft Zira Desktop',
      sourceObservedAt: '2026-12-06T06:36:40.356Z',
      sourceAttribution: 'historical-record; deployed-revision-unobserved',
      captionsMode: 'webvtt',
      isVerbatimTranscript: true,
      chapters: rawSidecar.chapters,
    },
    screenshots: [
      {
        role: 'home',
        file: 'captures/barion-current-home.webp',
        width: 1366,
        height: 900,
        capturedAt: '2026-11-15T16:40:52.004Z',
        priorDisplayDate: '2026-11-16',
        sourceBaseRevision: '7e83b70917ff68b68bb5eaacaa458b2f096795a7',
        sourceWorkingTree: 'modified',
        historical: true,
        attributionNote:
          'Historical local web dashboard preview captured before Dec 6.',
      },
      {
        role: 'source',
        file: 'captures/barion-current-source.webp',
        width: 390,
        height: 844,
        capturedAt: '2026-11-15T16:40:52.004Z',
        priorDisplayDate: '2026-11-16',
        sourceBaseRevision: '7e83b70917ff68b68bb5eaacaa458b2f096795a7',
        sourceWorkingTree: 'modified',
        historical: true,
        attributionNote:
          'Historical local mobile review preview captured before Dec 6.',
      },
    ],
    evidence: {
      file: 'evidence/verification.json',
      kind: 'historical-application-verification',
      contentEncoding: 'utf8-preserved',
    },
    files: fileEntries,
  }

  await writeFile(
    resolve(pkgRoot, 'manifest.json'),
    serializeDeterministicJson(manifest),
    'utf8',
  )
  await writeFile(
    resolve(pkgRoot, 'README.md'),
    '# Disposable Barion Package\n',
    'utf8',
  )

  if (withBootstrapStaleSidecar) {
    // Seed target portfolio root with exact retained files including legacy stale CRLF metadata.json
    for (const [role, spec] of Object.entries(ROLE_MAPPINGS)) {
      const target = resolve(pfRoot, spec.portfolioPath)
      await mkdir(dirname(target), { recursive: true })
      if (role === 'metadata') {
        const staleCrlf = serializeDeterministicJson(
          STALE_CRLF_SIDECAR_OBJ,
        ).replace(/\n/g, '\r\n')
        await writeFile(target, Buffer.from(staleCrlf, 'utf8'))
      } else {
        await copyFile(resolve(repoRoot, spec.portfolioPath), target)
      }
    }
  }

  if (symlinksSupportedTest) {
    // helper only; nothing extra here
  }

  return { workRoot, pkgRoot, pfRoot, manifest }
}

test('dry-run, stale sidecar migration, preserved CRLF evidence, and idempotent second run', async () => {
  const { workRoot, pkgRoot, pfRoot } =
    await createDisposablePackageAndPortfolio({
      withBootstrapStaleSidecar: true,
    })
  try {
    const preSidecarHash = sha256Hex(
      await readFile(
        resolve(pfRoot, 'public/demos/barion/media/metadata.json'),
      ),
    )
    const dry = await importBarionShowcase({
      sourceDir: pkgRoot,
      portfolioRoot: pfRoot,
      dryRun: true,
    })
    assert.equal(dry.dryRun, true)
    assert(dry.updated.includes('public/demos/barion/media/metadata.json'))
    assert.equal(
      sha256Hex(
        await readFile(
          resolve(pfRoot, 'public/demos/barion/media/metadata.json'),
        ),
      ),
      preSidecarHash,
      'Dry-run must make zero filesystem writes',
    )

    const first = await importBarionShowcase({
      sourceDir: pkgRoot,
      portfolioRoot: pfRoot,
      dryRun: false,
    })
    assert.equal(first.dryRun, false)
    assert.deepEqual(first.updated, ['public/demos/barion/media/metadata.json'])
    assert(first.created.includes('docs/barion-package-import.json'))
    assert(first.created.includes('src/content/generated/barion-showcase.json'))

    // Preserved CRLF bytes on historical verification JSON remain intact!
    const evidenceBuf = await readFile(
      resolve(pfRoot, 'public/evidence/barion-verification.json'),
    )
    assert(
      evidenceBuf.includes(0x0d),
      'Historical verification JSON must preserve original CRLF bytes',
    )

    // Second run is strictly idempotent (zero creates, zero updates).
    const second = await importBarionShowcase({
      sourceDir: pkgRoot,
      portfolioRoot: pfRoot,
      dryRun: false,
    })
    assert.equal(second.created.length, 0)
    assert.equal(second.updated.length, 0)
    assert.equal(second.unchanged.length, 12)
  } finally {
    await rm(workRoot, { recursive: true, force: true })
  }
})

test('rejects raw corruption, semantic encoding/evidence faults, and structural errors with specific reasons and zero writes', async (t) => {
  const scenarios = [
    {
      name: 'tampered binary size/hash mismatch',
      expectedError: /SHA-256 mismatch for media\/poster\.jpg/,
      mutate: async (pkgRoot) => {
        const posterPath = resolve(pkgRoot, 'media/poster.jpg')
        const buf = await readFile(posterPath)
        buf[buf.length - 1] ^= 0xff
        await writeFile(posterPath, buf)
      },
    },
    {
      name: 'stale manifest size mismatch on modified VTT',
      expectedError: /Byte size mismatch for media\/walkthrough\.vtt/,
      mutate: async (pkgRoot) => {
        const vttPath = resolve(pkgRoot, 'media/walkthrough.vtt')
        const crlf = (await readFile(vttPath, 'utf8')).replace(/\n/g, '\r\n')
        await writeFile(vttPath, crlf, 'utf8')
      },
    },
    {
      name: 'CRLF in rehashed walkthrough.vtt reaches utf8-lf guard',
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
      name: 'path traversal in manifest files',
      expectedError: /invalid segment in \.\.\/secret\.txt/,
      mutate: async (pkgRoot) => {
        const mPath = resolve(pkgRoot, 'manifest.json')
        const m = JSON.parse(await readFile(mPath, 'utf8'))
        m.files[0].sourcePath = '../secret.txt'
        await writeFile(mPath, serializeDeterministicJson(m), 'utf8')
      },
    },
    {
      name: 'rehashed evidence baseCommit mismatch reaches evidence semantic guard',
      expectedError: /verification\.json baseCommit mismatch/,
      mutate: async (pkgRoot) => {
        const evPath = resolve(pkgRoot, 'evidence/verification.json')
        const ev = JSON.parse(await readFile(evPath, 'utf8'))
        ev.baseCommit = 'ffffffffffffffffffffffffffffffffffffffff'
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
          importBarionShowcase({ sourceDir: pkgRoot, portfolioRoot: pfRoot }),
        scenario.expectedError,
        scenario.name,
      )
      await assert.rejects(() =>
        readFile(resolve(pfRoot, 'docs/barion-package-import.json')),
      )
    } finally {
      await rm(workRoot, { recursive: true, force: true })
    }
  }

  // CRLF in rehashed media/metadata.json reaches utf8-lf guard.
  const crlfMetaCase = await createDisposablePackageAndPortfolio({
    crlfSidecar: true,
  })
  try {
    await assert.rejects(
      () =>
        importBarionShowcase({
          sourceDir: crlfMetaCase.pkgRoot,
          portfolioRoot: crlfMetaCase.pfRoot,
        }),
      /media\/metadata\.json: CR\/CRLF forbidden under utf8-lf encoding/,
    )
    await assert.rejects(() =>
      readFile(resolve(crlfMetaCase.pfRoot, 'docs/barion-package-import.json')),
    )
  } finally {
    await rm(crlfMetaCase.workRoot, { recursive: true, force: true })
  }

  // Regular-file symlink escape rejection in source package (when OS permits creating file symlinks)
  const symCase = await createDisposablePackageAndPortfolio()
  try {
    const outsideFile = resolve(symCase.workRoot, 'external-source.txt')
    await writeFile(outsideFile, 'outside\n', 'utf8')
    let symlinkCreated = false
    try {
      await symlink(
        outsideFile,
        resolve(symCase.pkgRoot, 'escape-file-link.txt'),
      )
      symlinkCreated = true
    } catch (error) {
      t.diagnostic(
        `Source regular-file symlink check skipped on ${process.platform}: ${error.code || error.message}`,
      )
      symlinkCreated = false
    }
    if (symlinkCreated) {
      await assert.rejects(
        () => loadAndValidateBarionPackage(symCase.pkgRoot),
        /Package must not contain symlinks: escape-file-link\.txt/,
      )
    }
  } finally {
    await rm(symCase.workRoot, { recursive: true, force: true })
  }
})

test('refuses independently edited target and rolls back cleanly after injected mid-write failure', async () => {
  const { workRoot, pkgRoot, pfRoot } =
    await createDisposablePackageAndPortfolio({
      withBootstrapStaleSidecar: true,
    })
  try {
    // 1. Mid-write failure rolls back previously updated target and deletes created files.
    const origSidecar = await readFile(
      resolve(pfRoot, 'public/demos/barion/media/metadata.json'),
    )
    await assert.rejects(() =>
      importBarionShowcase({
        sourceDir: pkgRoot,
        portfolioRoot: pfRoot,
        injectWriteFailureAt: 'src/content/generated/barion-showcase.json',
      }),
    )
    assert.deepEqual(
      await readFile(
        resolve(pfRoot, 'public/demos/barion/media/metadata.json'),
      ),
      origSidecar,
      'Rollback must restore pre-import bytes on mid-write failure',
    )

    // 2. Independently edited target refuses overwrite before modifying anything.
    await writeFile(
      resolve(pfRoot, 'public/demos/barion/transcript.html'),
      '<h1>Edited</h1>\n',
      'utf8',
    )
    await assert.rejects(
      () => importBarionShowcase({ sourceDir: pkgRoot, portfolioRoot: pfRoot }),
      /independently edited/i,
    )
  } finally {
    await rm(workRoot, { recursive: true, force: true })
  }
})

test('LC-01 protects independently edited generated outputs, validates prior receipt, preserves legitimate updates/rollback, and keeps testedRevision separate from mediaRevision', async () => {
  const { workRoot, pkgRoot, pfRoot, manifest } =
    await createDisposablePackageAndPortfolio({
      withBootstrapStaleSidecar: true,
    })
  try {
    // Seed pre-Phase-4 tracked docs/barion-avp-manifest.json so bootstrap ownership allowlist is exercised.
    const bootstrapAvpManifest = {
      generatedOn: '2026-12-06',
      demoUrl: 'https://barion-lemon.vercel.app',
      sourceCommit: '0a86e2c',
      width: 1280,
      height: 720,
      durationSeconds: 81.27,
      assets: ['avp', 'poster', 'captions', 'stylesheet', 'transcript'].map(
        (role) => {
          const row = manifest.files.find((f) => f.role === role)
          return {
            path: row.portfolioPath,
            bytes: row.bytes,
            sha256: row.sha256,
          }
        },
      ),
    }
    // Verify unapproved pre-existing generated file before any receipt is refused.
    const genDir = resolve(pfRoot, 'src/content/generated')
    await mkdir(genDir, { recursive: true })
    const rogueProjPath = resolve(genDir, 'barion-showcase.json')
    await writeFile(rogueProjPath, '{"rogue":true}\n', 'utf8')
    await assert.rejects(
      () => importBarionShowcase({ sourceDir: pkgRoot, portfolioRoot: pfRoot }),
      /unapproved\/independently edited generated file/i,
    )
    await rm(rogueProjPath)

    // Pre-existing edited docs/barion-avp-manifest.json before first intake also refuses.
    await mkdir(resolve(pfRoot, 'docs'), { recursive: true })
    await writeFile(
      resolve(pfRoot, 'docs/barion-avp-manifest.json'),
      `${JSON.stringify({ ...bootstrapAvpManifest, sourceCommit: 'tampered' }, null, 2)}\n`,
      'utf8',
    )
    await assert.rejects(
      () => importBarionShowcase({ sourceDir: pkgRoot, portfolioRoot: pfRoot }),
      /unapproved\/independently edited generated file/i,
    )
    // Pre-existing valid pre-Phase-4 CRLF checkout of docs/barion-avp-manifest.json succeeds without a prior receipt.
    await writeFile(
      resolve(pfRoot, 'docs/barion-avp-manifest.json'),
      serializeDeterministicJson(bootstrapAvpManifest).replace(/\n/g, '\r\n'),
      'utf8',
    )

    // Initial legitimate intake succeeds cleanly.
    const first = await importBarionShowcase({
      sourceDir: pkgRoot,
      portfolioRoot: pfRoot,
    })
    assert.equal(
      first.created.includes('docs/barion-package-import.json'),
      true,
    )

    // Independent edits to each generated file refuse both dry-run and real intake with zero writes.
    for (const rel of [
      'src/content/generated/barion-showcase.json',
      'docs/barion-avp-manifest.json',
      'docs/barion-package-import.json',
    ]) {
      const targetPath = resolve(pfRoot, rel)
      const origBytes = await readFile(targetPath)
      const parsed = JSON.parse(origBytes.toString('utf8'))
      if (rel === 'docs/barion-package-import.json') {
        parsed.manifest.demo.resetNote = 'tampered note in receipt'
      } else {
        parsed.manualNote = 'independent edit'
      }
      const tamperedBytes = Buffer.from(
        serializeDeterministicJson(parsed),
        'utf8',
      )
      await writeFile(targetPath, tamperedBytes)

      await assert.rejects(
        () =>
          importBarionShowcase({
            sourceDir: pkgRoot,
            portfolioRoot: pfRoot,
            dryRun: true,
          }),
        /independently edited|modified prior receipt|manifestSha256 mismatch/i,
      )
      await assert.rejects(
        () =>
          importBarionShowcase({
            sourceDir: pkgRoot,
            portfolioRoot: pfRoot,
            dryRun: false,
          }),
        /independently edited|modified prior receipt|manifestSha256 mismatch/i,
      )
      assert.deepEqual(
        await readFile(targetPath),
        tamperedBytes,
        `Refusal must leave ${rel} bytes untouched`,
      )
      await writeFile(targetPath, origBytes)
    }

    // Legitimate package update with distinct testedRevision vs mediaRevision succeeds, rolls back, and is idempotent.
    const pkgV2 = await mkdtemp(resolve(workRoot, 'package-v2-'))
    for (const spec of Object.values(ROLE_MAPPINGS)) {
      const dest = resolve(pkgV2, spec.sourcePath)
      await mkdir(dirname(dest), { recursive: true })
      await copyFile(resolve(pkgRoot, spec.sourcePath), dest)
    }
    const v2SidecarPath = resolve(pkgV2, 'media/metadata.json')
    const v2Sidecar = JSON.parse(await readFile(v2SidecarPath, 'utf8'))
    v2Sidecar.sourceCommit = '2222222'
    const v2SidecarBuf = Buffer.from(
      serializeDeterministicJson(v2Sidecar),
      'utf8',
    )
    await writeFile(v2SidecarPath, v2SidecarBuf)

    const updatedManifest = JSON.parse(JSON.stringify(manifest))
    updatedManifest.revisions.mediaRevision =
      '2222222222222222222222222222222222222222'
    updatedManifest.revisions.mediaDate = '2026-12-08'
    const v2MetaRow = updatedManifest.files.find((r) => r.role === 'metadata')
    v2MetaRow.bytes = v2SidecarBuf.length
    v2MetaRow.sha256 = sha256Hex(v2SidecarBuf)
    await writeFile(
      resolve(pkgV2, 'manifest.json'),
      serializeDeterministicJson(updatedManifest),
      'utf8',
    )
    await writeFile(resolve(pkgV2, 'README.md'), '# Updated V2\n', 'utf8')

    // Injected mid-write failure on v2 rolls back all prior payload + generated writes cleanly.
    const v1Sidecar = await readFile(
      resolve(pfRoot, 'public/demos/barion/media/metadata.json'),
    )
    const v1Proj = await readFile(
      resolve(pfRoot, 'src/content/generated/barion-showcase.json'),
    )
    await assert.rejects(() =>
      importBarionShowcase({
        sourceDir: pkgV2,
        portfolioRoot: pfRoot,
        injectWriteFailureAt: 'docs/barion-package-import.json',
      }),
    )
    assert.deepEqual(
      await readFile(
        resolve(pfRoot, 'public/demos/barion/media/metadata.json'),
      ),
      v1Sidecar,
      'V2 rollback must preserve original V1 metadata.json bytes',
    )
    assert.deepEqual(
      await readFile(
        resolve(pfRoot, 'src/content/generated/barion-showcase.json'),
      ),
      v1Proj,
      'V2 rollback must preserve original V1 projection bytes',
    )

    // Real V2 update succeeds and keeps testedRevision separate from mediaRevision.
    const v2Run = await importBarionShowcase({
      sourceDir: pkgV2,
      portfolioRoot: pfRoot,
    })
    assert.deepEqual(v2Run.created, [])
    assert.deepEqual(v2Run.updated, [
      'public/demos/barion/media/metadata.json',
      'src/content/generated/barion-showcase.json',
      'docs/barion-avp-manifest.json',
      'docs/barion-package-import.json',
    ])
    const projV2 = JSON.parse(
      await readFile(
        resolve(pfRoot, 'src/content/generated/barion-showcase.json'),
        'utf8',
      ),
    )
    const avpV2 = JSON.parse(
      await readFile(resolve(pfRoot, 'docs/barion-avp-manifest.json'), 'utf8'),
    )
    assert.equal(
      projV2.revisions.testedRevision,
      '0a86e2c05c9d5531ca16a07f3d79b458e4abbae6',
    )
    assert.equal(
      projV2.revisions.mediaRevision,
      '2222222222222222222222222222222222222222',
    )
    assert.equal(avpV2.sourceCommit, '2222222')
    assert.equal(avpV2.generatedOn, '2026-12-08')

    // Also prove helper separation directly.
    const helperProj = buildLightweightProjection(
      updatedManifest,
      'a'.repeat(64),
      JSON.parse(
        await readFile(resolve(pkgV2, 'evidence/verification.json'), 'utf8'),
      ),
    )
    const helperAvp = buildAvpManifestProjection(updatedManifest)
    assert.equal(helperAvp.sourceCommit, '2222222')
    assert.notEqual(
      helperProj.revisions.testedRevision,
      helperProj.revisions.mediaRevision,
    )

    // Second V2 run is strictly idempotent.
    const v2Repeat = await importBarionShowcase({
      sourceDir: pkgV2,
      portfolioRoot: pfRoot,
    })
    assert.deepEqual(v2Repeat.created, [])
    assert.deepEqual(v2Repeat.updated, [])
    assert.equal(v2Repeat.unchanged.length, 12)
  } finally {
    await rm(workRoot, { recursive: true, force: true })
  }
})

test('LC-02 rejects destination junctions/symlinks and protects external sentinels while allowing ordinary directories', async (t) => {
  const { workRoot, pkgRoot } = await createDisposablePackageAndPortfolio()
  const externalDir = await mkdtemp(resolve(tmpdir(), 'barion-sentinel-'))
  const sentinelContent = 'SENTINEL-DO-NOT-TOUCH\n'
  const sentinelFile = resolve(externalDir, 'sentinel.txt')
  await writeFile(sentinelFile, sentinelContent, 'utf8')
  const externalGenerated = resolve(externalDir, 'barion-showcase.json')
  await writeFile(externalGenerated, '{"outside":true}\n', 'utf8')

  try {
    // 1. Directory junction / symlink at destination parent directories must be rejected cleanly.
    for (const [parentRel, childRel] of [
      ['public/demos', 'public/demos/barion'],
      ['src/content', 'src/content/generated'],
      ['.', 'docs'],
    ]) {
      const pfLinked = await mkdtemp(resolve(workRoot, 'pf-junction-'))
      await mkdir(resolve(pfLinked, parentRel), { recursive: true })
      const linkPath = resolve(pfLinked, childRel)
      await symlink(
        externalDir,
        linkPath,
        process.platform === 'win32' ? 'junction' : 'dir',
      )

      await assert.rejects(
        () =>
          importBarionShowcase({ sourceDir: pkgRoot, portfolioRoot: pfLinked }),
        /symlink|junction|escaped root/i,
      )
      assert.equal(
        await readFile(sentinelFile, 'utf8'),
        sentinelContent,
        'External sentinel must remain untouched after junction rejection',
      )
      assert.equal(
        await readFile(externalGenerated, 'utf8'),
        '{"outside":true}\n',
        'External target file must remain untouched after junction rejection',
      )
    }

    // 2. File symlink rejection when platform permits creating file symlinks.
    const pfFileLink = await mkdtemp(resolve(workRoot, 'pf-filelink-'))
    await mkdir(resolve(pfFileLink, 'docs'), { recursive: true })
    let fileSymlinkCreated = false
    try {
      await symlink(
        sentinelFile,
        resolve(pfFileLink, 'docs/barion-package-import.json'),
      )
      fileSymlinkCreated = true
    } catch (error) {
      fileSymlinkCreated = false
      t.diagnostic(
        `Destination regular-file symlink check skipped on ${process.platform}: ${error.code || error.message}`,
      )
    }
    if (fileSymlinkCreated) {
      await assert.rejects(
        () =>
          importBarionShowcase({
            sourceDir: pkgRoot,
            portfolioRoot: pfFileLink,
          }),
        /symlink|junction|escaped root/i,
      )
      assert.equal(await readFile(sentinelFile, 'utf8'), sentinelContent)
    }

    // 3. Ordinary real directory destination succeeds normally even with missing nested directories.
    const pfNormal = await mkdtemp(resolve(workRoot, 'pf-ordinary-'))
    const ok = await importBarionShowcase({
      sourceDir: pkgRoot,
      portfolioRoot: pfNormal,
    })
    assert.equal(ok.created.length, 12)
  } finally {
    await rm(workRoot, { recursive: true, force: true })
    await rm(externalDir, { recursive: true, force: true })
  }
})

test('LC-03 / P4-M04 passes unchanged isolated fixture first and asserts specific errors on single-fact mutations', async () => {
  const { workRoot, pkgRoot, pfRoot, manifest } =
    await createDisposablePackageAndPortfolio({
      withBootstrapStaleSidecar: true,
    })
  try {
    await importBarionShowcase({ sourceDir: pkgRoot, portfolioRoot: pfRoot })
    const fakeDist = resolve(workRoot, 'dist')
    await cp(resolve(pfRoot, 'public'), fakeDist, { recursive: true })
    await mkdir(resolve(fakeDist, 'projects'), { recursive: true })

    const demoUrl = manifest.demo.url
    const repoUrl = manifest.repositoryUrl
    const validBarionHtml = [
      `<h1>Try Barion in your browser</h1>`,
      `<a href="${demoUrl}">Open live Barion app</a>`,
      `<a href="${repoUrl}">Source</a>`,
      `<a href="/demos/barion/transcript.html">Read full transcript</a>`,
      `<a href="/demos/barion/media/barion-avp.mp4">Download recording</a>`,
      `<p>isolated browser OPFS SQLite without an account; Optional sign-in.</p>`,
      `<p>81 seconds AVP on 0a86e2c; Historical local preview on 7e83b70.</p>`,
      `<p>84 frontend Jest suites: 511 frontend and 432 backend tests passed.</p>`,
    ].join('\n')

    await writeFile(
      resolve(fakeDist, 'index.html'),
      `<a href="${demoUrl}">Barion</a>`,
      'utf8',
    )
    await writeFile(
      resolve(fakeDist, 'projects.html'),
      `<a href="${demoUrl}">Barion</a>`,
      'utf8',
    )
    const barionHtmlPath = resolve(fakeDist, 'projects/barion.html')
    await writeFile(barionHtmlPath, validBarionHtml, 'utf8')

    const options = {
      publicRoot: resolve(pfRoot, 'public'),
      receiptPath: resolve(pfRoot, 'docs/barion-package-import.json'),
      generatedPath: resolve(
        pfRoot,
        'src/content/generated/barion-showcase.json',
      ),
      avpManifestPath: resolve(pfRoot, 'docs/barion-avp-manifest.json'),
    }

    // 1. Unchanged baseline must pass cleanly before mutating single facts.
    await checkBarionShowcase(fakeDist, options)

    // 2. Single-fact mutations trigger their exact intended guard.
    const genOrig = await readFile(options.generatedPath)
    const genBadDemo = JSON.parse(genOrig.toString('utf8'))
    genBadDemo.demoUrl = 'https://wrong-host.example.com'
    await writeFile(
      options.generatedPath,
      serializeDeterministicJson(genBadDemo),
      'utf8',
    )
    await assert.rejects(
      () => checkBarionShowcase(fakeDist, options),
      /Generated barion-showcase\.json demoUrl disagrees with import receipt/,
    )
    await writeFile(options.generatedPath, genOrig)

    const genBadTests = JSON.parse(genOrig.toString('utf8'))
    genBadTests.evidenceSummary.frontendTestsPassed = 999
    await writeFile(
      options.generatedPath,
      serializeDeterministicJson(genBadTests),
      'utf8',
    )
    await assert.rejects(
      () => checkBarionShowcase(fakeDist, options),
      /Generated barion-showcase\.json frontendTestsPassed disagrees with verification JSON/,
    )
    await writeFile(options.generatedPath, genOrig)

    const avpOrig = await readFile(options.avpManifestPath)
    const avpBadCommit = JSON.parse(avpOrig.toString('utf8'))
    avpBadCommit.sourceCommit = 'deadbee'
    await writeFile(
      options.avpManifestPath,
      serializeDeterministicJson(avpBadCommit),
      'utf8',
    )
    await assert.rejects(
      () => checkBarionShowcase(fakeDist, options),
      /Barion AVP manifest sourceCommit disagrees with canonical mediaRevision/,
    )
    await writeFile(options.avpManifestPath, avpOrig)

    await writeFile(
      barionHtmlPath,
      validBarionHtml.replace(
        '84 frontend Jest suites',
        '84 Jest & pytest suites',
      ),
      'utf8',
    )
    await assert.rejects(
      () => checkBarionShowcase(fakeDist, options),
      /must not combine Jest and pytest under a single 84 suite count/,
    )
    await writeFile(barionHtmlPath, validBarionHtml, 'utf8')

    // Preserved historical CRLF bytes must not silently pass if normalized to LF.
    const pfHistPath = resolve(
      pfRoot,
      'public/evidence/barion-verification.json',
    )
    const distHistPath = resolve(fakeDist, 'evidence/barion-verification.json')
    const origHistBuf = await readFile(pfHistPath)
    const lfHistBuf = Buffer.from(
      origHistBuf.toString('utf8').replaceAll('\r\n', '\n'),
      'utf8',
    )
    assert(
      origHistBuf.includes(0x0d),
      'Expected CRLF historical Barion evidence',
    )
    assert(!lfHistBuf.includes(0x0d), 'Expected LF normalized probe buffer')
    assert.deepEqual(
      JSON.parse(lfHistBuf.toString('utf8')),
      JSON.parse(origHistBuf.toString('utf8')),
    )
    await writeFile(pfHistPath, lfHistBuf)
    await writeFile(distHistPath, lfHistBuf)
    await assert.rejects(
      () => checkBarionShowcase(fakeDist, options),
      /Barion verification record receipt SHA-256 mismatch/,
    )
    await assert.rejects(
      () =>
        importBarionShowcase({
          sourceDir: pkgRoot,
          portfolioRoot: pfRoot,
          dryRun: true,
        }),
      /prior verification evidence public\/evidence\/barion-verification\.json missing or modified/,
    )
    await writeFile(pfHistPath, origHistBuf)
    await writeFile(distHistPath, origHistBuf)

    // Restoring baseline passes again.
    await checkBarionShowcase(fakeDist, options)
  } finally {
    await rm(workRoot, { recursive: true, force: true })
  }
})

test('P4-M01 enforces canonical two-space LF manifest serialization before first-intake writes and preserves accepted targets', async () => {
  const { workRoot, pkgRoot, pfRoot, manifest } =
    await createDisposablePackageAndPortfolio()
  try {
    // 1. Canonical package succeeds first intake and repeat reimport (12 unchanged).
    await importBarionShowcase({ sourceDir: pkgRoot, portfolioRoot: pfRoot })
    const repeat = await importBarionShowcase({
      sourceDir: pkgRoot,
      portfolioRoot: pfRoot,
    })
    assert.deepEqual(repeat.created, [])
    assert.deepEqual(repeat.updated, [])
    assert.equal(repeat.unchanged.length, 12)

    // Build format-only 4-space indented LF manifest preserving all values and payloads.
    const pkgFourSpace = resolve(workRoot, 'package-four-space')
    await cp(pkgRoot, pkgFourSpace, { recursive: true })
    await writeFile(
      resolve(pkgFourSpace, 'manifest.json'),
      `${JSON.stringify(manifest, null, 4)}\n`,
      'utf8',
    )

    // 2. Empty destination rejects noncanonical manifest with zero writes.
    const pfEmpty = resolve(workRoot, 'portfolio-empty')
    await mkdir(pfEmpty, { recursive: true })
    await assert.rejects(
      () =>
        importBarionShowcase({
          sourceDir: pkgFourSpace,
          portfolioRoot: pfEmpty,
        }),
      /manifest\.json: noncanonical JSON serialization/,
    )
    assert.deepEqual(
      await readdir(pfEmpty),
      [],
      'Noncanonical refusal must create zero files or directories',
    )

    // 3. Existing accepted destination refuses noncanonical manifest (dry-run, import, and CLI) without mutating any prior file.
    const preReceipt = await readFile(
      resolve(pfRoot, 'docs/barion-package-import.json'),
    )
    const preProj = await readFile(
      resolve(pfRoot, 'src/content/generated/barion-showcase.json'),
    )
    await assert.rejects(
      () =>
        importBarionShowcase({
          sourceDir: pkgFourSpace,
          portfolioRoot: pfRoot,
          dryRun: true,
        }),
      /manifest\.json: noncanonical JSON serialization/,
    )
    await assert.rejects(
      () =>
        importBarionShowcase({
          sourceDir: pkgFourSpace,
          portfolioRoot: pfRoot,
          dryRun: false,
        }),
      /manifest\.json: noncanonical JSON serialization/,
    )
    await assert.rejects(
      () =>
        execFileAsync(
          process.execPath,
          [
            resolve(process.cwd(), 'scripts/import-barion-showcase.mjs'),
            '--source',
            pkgFourSpace,
            '--dry-run',
          ],
          { cwd: pfRoot },
        ),
      /noncanonical JSON serialization/i,
    )
    assert.deepEqual(
      await readFile(resolve(pfRoot, 'docs/barion-package-import.json')),
      preReceipt,
    )
    assert.deepEqual(
      await readFile(
        resolve(pfRoot, 'src/content/generated/barion-showcase.json'),
      ),
      preProj,
    )
  } finally {
    await rm(workRoot, { recursive: true, force: true })
  }
})

test('P4-M03 cleans up failed partial staging files and restores earlier replaced targets', async () => {
  const { workRoot, pkgRoot, pfRoot, manifest } =
    await createDisposablePackageAndPortfolio({
      withBootstrapStaleSidecar: true,
    })
  try {
    // 1. Existing accepted target -> V2 update fails partway through writing staging bytes.
    await importBarionShowcase({ sourceDir: pkgRoot, portfolioRoot: pfRoot })
    const v1Sidecar = await readFile(
      resolve(pfRoot, 'public/demos/barion/media/metadata.json'),
    )
    const v1Proj = await readFile(
      resolve(pfRoot, 'src/content/generated/barion-showcase.json'),
    )

    const pkgV2 = resolve(workRoot, 'package-v2-partial')
    await cp(pkgRoot, pkgV2, { recursive: true })
    const v2Sidecar = JSON.parse(
      await readFile(resolve(pkgV2, 'media/metadata.json'), 'utf8'),
    )
    v2Sidecar.sourceCommit = '3333333'
    await writeFile(
      resolve(pkgV2, 'media/metadata.json'),
      serializeDeterministicJson(v2Sidecar),
      'utf8',
    )
    const v2Manifest = JSON.parse(JSON.stringify(manifest))
    v2Manifest.revisions.mediaRevision =
      '3333333333333333333333333333333333333333'
    v2Manifest.revisions.mediaDate = '2026-12-09'
    await writeFile(
      resolve(pkgV2, 'manifest.json'),
      serializeDeterministicJson(v2Manifest),
      'utf8',
    )
    await updateManifestEntryCanonically(pkgV2, 'metadata')

    let observedPartialTemp = null
    await assert.rejects(
      () =>
        importBarionShowcase({
          sourceDir: pkgV2,
          portfolioRoot: pfRoot,
          writeStageFile: async (tempAbs, bytes, item) => {
            if (
              item.targetRel === 'src/content/generated/barion-showcase.json'
            ) {
              await writeFile(tempAbs, Buffer.from('{"partial":', 'utf8'))
              observedPartialTemp = tempAbs
              throw new Error('Simulated ENOSPC after partial stage write')
            }
            await writeFile(tempAbs, bytes)
          },
        }),
      /Simulated ENOSPC after partial stage write/,
    )
    assert(observedPartialTemp, 'Partial temp write hook must execute')
    await assert.rejects(
      () => readFile(observedPartialTemp),
      /ENOENT/,
      'Failed partial staging file must be deleted cleanly',
    )
    assert.deepEqual(
      await readFile(
        resolve(pfRoot, 'src/content/generated/barion-showcase.json'),
      ),
      v1Proj,
      'Failed destination must remain at V1 bytes',
    )
    assert.deepEqual(
      await readFile(
        resolve(pfRoot, 'public/demos/barion/media/metadata.json'),
      ),
      v1Sidecar,
      'Earlier replaced V1 target must roll back cleanly',
    )

    // 2. Fresh empty target fails partway through writing the second created target.
    const pfFresh = resolve(workRoot, 'portfolio-fresh-partial')
    await mkdir(pfFresh, { recursive: true })
    let seenCreates = 0
    let firstTargetRel = null
    let freshPartialTemp = null
    await assert.rejects(
      () =>
        importBarionShowcase({
          sourceDir: pkgRoot,
          portfolioRoot: pfFresh,
          writeStageFile: async (tempAbs, bytes, item) => {
            seenCreates += 1
            if (seenCreates === 1) {
              firstTargetRel = item.targetRel
              await writeFile(tempAbs, bytes)
              return
            }
            await writeFile(tempAbs, Buffer.from('partial-bytes', 'utf8'))
            freshPartialTemp = tempAbs
            throw new Error('Simulated EIO during second fresh create')
          },
        }),
      /Simulated EIO during second fresh create/,
    )
    assert(freshPartialTemp, 'Second fresh target partial temp must execute')
    await assert.rejects(() => readFile(freshPartialTemp), /ENOENT/)
    await assert.rejects(
      () => readFile(resolve(pfFresh, firstTargetRel)),
      /ENOENT/,
      'Earlier newly created target must be removed on partial-stage rollback',
    )
  } finally {
    await rm(workRoot, { recursive: true, force: true })
  }
})
