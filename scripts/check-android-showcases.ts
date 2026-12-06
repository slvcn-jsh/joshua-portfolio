import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile, readdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { loadEnv } from 'vite'
import {
  configuredPcosinaPreview,
  pcosinaPreparedOrigin,
  resolvePcosinaPreviewUrl,
} from '../src/content/pcosina-preview'

interface HeaderRule {
  source: string
  headers: Array<{ key: string; value: string }>
}

interface MediaMetadata {
  source: { fileName: string; bytes: number; sha256: string }
  video: {
    url: string
    bytes: number
    sha256: string
    fastStart: boolean
    durationSeconds: number
  }
  poster: { url: string; bytes: number; sha256: string }
  captions: { burnedIn: boolean; separateTrackAvailable: boolean; vttUrl: null }
  audioVerification: {
    match: boolean
    sourcePacketSha256: string
    outputPacketSha256: string
    spokenContentTranscribed: boolean
  }
  writtenOverview: {
    url: string
    kind: string
    isVerbatimTranscript: boolean
    stylesheetUrl: string
  }
  processing: { masterModified: boolean; creativeChanges: boolean }
}

function header(rule: HeaderRule, key: string) {
  return rule.headers.find((entry) => entry.key.toLowerCase() === key)?.value
}

function directive(policy: string, key: string) {
  const value = policy
    .split(';')
    .map((part) => part.trim().split(/\s+/))
    .find((parts) => parts[0] === key)
  return value?.slice(1)
}

function assertPreviewBoundary() {
  assert.equal(resolvePcosinaPreviewUrl(''), undefined)
  assert.equal(resolvePcosinaPreviewUrl('  '), undefined)
  assert.equal(
    resolvePcosinaPreviewUrl(pcosinaPreparedOrigin),
    pcosinaPreparedOrigin,
  )
  for (const origin of [
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'http://[::1]:5173',
  ]) {
    assert.equal(resolvePcosinaPreviewUrl(origin, true), origin)
    assert.throws(
      () => resolvePcosinaPreviewUrl(origin),
      `Production accepted loopback ${origin}`,
    )
  }
  for (const value of [
    'not-a-url',
    'javascript:alert(1)',
    'https://other.example',
    'https://pcosina.joshuasalvacion.dev:444',
    'http://pcosina.joshuasalvacion.dev',
    'https://pcosina.joshuasalvacion.dev.evil.test',
    'https://name:password@pcosina.joshuasalvacion.dev',
    `${pcosinaPreparedOrigin}/app`,
    `${pcosinaPreparedOrigin}/?demo=1`,
    `${pcosinaPreparedOrigin}/#demo`,
    'http://localhost.evil.test:5173',
    'http://127.0.0.1:5173/app',
    'http://name:password@localhost:5173',
    'http://192.168.1.8:5173',
  ])
    assert.throws(
      () => resolvePcosinaPreviewUrl(value, true),
      `Accepted unsafe origin ${value}`,
    )
}

function assertConfiguredPreview(raw: string) {
  const context = globalThis as typeof globalThis & {
    __PCOSINA_PREVIEW_URL__?: string
    __PCOSINA_PREVIEW_LOCAL__?: boolean
  }
  const previousUrl = Object.getOwnPropertyDescriptor(
    context,
    '__PCOSINA_PREVIEW_URL__',
  )
  const previousLocal = Object.getOwnPropertyDescriptor(
    context,
    '__PCOSINA_PREVIEW_LOCAL__',
  )
  try {
    Object.assign(context, {
      __PCOSINA_PREVIEW_URL__: raw,
      __PCOSINA_PREVIEW_LOCAL__: false,
    })
    const origin = resolvePcosinaPreviewUrl(raw)
    const expected = origin
      ? { embed: `${origin}/?demo=1&embed=1`, fullView: `${origin}/?demo=1` }
      : undefined
    assert.deepEqual(
      configuredPcosinaPreview(),
      expected,
      'Static and browser preview settings must resolve identically',
    )
    return expected
  } finally {
    if (previousUrl)
      Object.defineProperty(context, '__PCOSINA_PREVIEW_URL__', previousUrl)
    else delete context.__PCOSINA_PREVIEW_URL__
    if (previousLocal)
      Object.defineProperty(context, '__PCOSINA_PREVIEW_LOCAL__', previousLocal)
    else delete context.__PCOSINA_PREVIEW_LOCAL__
  }
}

async function walk(directory: string, prefix = ''): Promise<string[]> {
  const files: string[] = []
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (entry.isDirectory())
      files.push(
        ...(await walk(
          resolve(directory, entry.name),
          `${prefix}${entry.name}/`,
        )),
      )
    else files.push(`${prefix}${entry.name}`)
  }
  return files
}

/** Verifies the built public artifact, not an inferred successful deployment. */
export async function checkAndroidShowcases(root = resolve('dist')) {
  assertPreviewBoundary()
  const env = loadEnv('production', process.cwd(), 'PCOSINA_')
  const expectedPreview = assertConfiguredPreview(env.PCOSINA_PREVIEW_URL || '')
  // Exercise both SSR states even when this build intentionally has no public URL.
  assertConfiguredPreview('')
  assertConfiguredPreview(pcosinaPreparedOrigin)
  const projects = new Map<string, string>()
  for (const slug of ['pcosina', 'freshkeep', 'focusloop']) {
    const html = await readFile(
      resolve(root, 'projects', `${slug}.html`),
      'utf8',
    )
    assert.equal(
      (html.match(/<section\b[^>]*class="android-project-showcase\s/g) || [])
        .length,
      1,
      `${slug}: exactly one shared showcase`,
    )
    assert.equal(
      (html.match(/<video\b/g) || []).length,
      1,
      `${slug}: exactly one walkthrough video`,
    )
    const video = html.match(/<video\b[^>]*>/)?.[0] || ''
    assert.match(video, /\bcontrols(?:="")?/, `${slug}: manual video controls`)
    assert.match(video, /\bpreload="none"/, `${slug}: no eager video payload`)
    assert(!/\bautoplay\b/i.test(video), `${slug}: video must not autoplay`)
    assert.match(video, /\baria-label="[^"]+"/, `${slug}: labeled video`)
    const frames = [...html.matchAll(/<iframe\b[^>]*>/g)]
    assert.equal(
      frames.length,
      slug === 'pcosina' ? Number(Boolean(expectedPreview)) : 1,
      `${slug}: expected configured iframe count`,
    )
    for (const frame of frames) {
      assert.match(frame[0], /\bloading="lazy"/, `${slug}: lazy iframe`)
      assert.match(frame[0], /\btitle="[^"]+"/, `${slug}: labeled iframe`)
    }
    projects.set(slug, html)
  }
  const pcosina = projects.get('pcosina')!
  if (expectedPreview) {
    assert(
      pcosina.includes(expectedPreview.embed.replaceAll('&', '&amp;')),
      'Built PCOSina embed must match production configuration',
    )
    assert(
      pcosina.includes(expectedPreview.fullView),
      'Configured PCOSina full-view link',
    )
  } else {
    assert.match(
      pcosina,
      /android-showcase-fallback/,
      'Unconfigured PCOSina must explain its unavailable preview',
    )
    assert(
      !pcosina.includes('Open preview in full view'),
      'Do not offer a broken PCOSina full-view link',
    )
  }
  assert.match(
    pcosina,
    />Read the written overview</,
    'Do not label the AVP overview as a verbatim transcript',
  )
  assert(
    !/>Read the transcript</.test(pcosina),
    'PCOSina has no verified verbatim transcript',
  )
  assert.match(
    projects.get('freshkeep')!,
    /not a continuous interaction recording/,
    'FreshKeep native screen-state caveat',
  )
  assert.match(
    projects.get('focusloop')!,
    /separate browser simulation/i,
    'FocusLoop simulation caveat',
  )

  const config = JSON.parse(await readFile('vercel.json', 'utf8')) as {
    headers: HeaderRule[]
  }
  const global = config.headers.find((rule) => rule.source === '/(.*)')
  assert(global, 'Global response policy')
  assert.equal(
    header(global, 'x-frame-options'),
    'DENY',
    'Portfolio pages stay unframeable',
  )
  const policy = header(global, 'content-security-policy') || ''
  assert.deepEqual(directive(policy, 'frame-ancestors'), ["'none'"])
  assert.deepEqual(
    directive(policy, 'frame-src'),
    ["'self'", pcosinaPreparedOrigin],
    'Only local demo bundles and the prepared PCOSina origin may be framed',
  )
  const expectedExceptions = ['freshkeep', 'focusloop'].flatMap((slug) => [
    `/demos/${slug}/demo`,
    `/demos/${slug}/demo.html`,
  ])
  assert.deepEqual(
    config.headers
      .filter((rule) => header(rule, 'x-frame-options') === 'SAMEORIGIN')
      .map((rule) => rule.source)
      .sort(),
    expectedExceptions.sort(),
    'Do not broaden same-origin framing exceptions beyond the four demo routes',
  )
  for (const slug of ['freshkeep', 'focusloop']) {
    for (const path of [`/demos/${slug}/demo`, `/demos/${slug}/demo.html`]) {
      const exception = config.headers.find((rule) => rule.source === path)
      assert(exception, `Missing exact frame exception: ${path}`)
      assert.equal(header(exception, 'x-frame-options'), 'SAMEORIGIN', path)
      assert.deepEqual(
        directive(
          header(exception, 'content-security-policy') || '',
          'frame-ancestors',
        ),
        ["'self'"],
        path,
      )
    }
  }

  const bundle = resolve(root, 'demos/pcosina')
  const metadata = JSON.parse(
    await readFile(resolve(bundle, 'media/metadata.json'), 'utf8'),
  ) as MediaMetadata
  assert.deepEqual(
    new Set(await walk(bundle)),
    new Set([
      'transcript.html',
      'media/metadata.json',
      'media/overview.css',
      'media/pcosina-avp.mp4',
      'media/poster.jpg',
    ]),
    'Only the reviewed PCOSina derivative, poster, metadata and overview may ship',
  )
  assert.equal(
    metadata.source.fileName,
    'PCOSINA_AVP_FINAL_MASTER_4K_CAPTIONED.mp4',
  )
  assert.match(metadata.source.sha256, /^[a-f0-9]{64}$/)
  assert(
    !(await walk(root)).some((name) =>
      name.toLowerCase().endsWith(metadata.source.fileName.toLowerCase()),
    ),
    'The original source master must not be copied anywhere into the public build',
  )
  assert.equal(metadata.processing.masterModified, false)
  assert.equal(metadata.processing.creativeChanges, false)
  for (const asset of [metadata.video, metadata.poster]) {
    assert(
      asset.url.startsWith('/demos/pcosina/'),
      'Media must stay in its public demo folder',
    )
    const bytes = await readFile(resolve(root, asset.url.slice(1)))
    assert.equal(bytes.length, asset.bytes, `Size mismatch: ${asset.url}`)
    assert.equal(
      createHash('sha256').update(bytes).digest('hex'),
      asset.sha256,
      `Hash mismatch: ${asset.url}`,
    )
  }
  assert(
    metadata.video.bytes < metadata.source.bytes,
    'Ship an optimized derivative rather than the source master',
  )
  assert.equal(metadata.video.fastStart, true)
  assert.equal(metadata.video.durationSeconds, 160)
  assert.equal(metadata.captions.burnedIn, true)
  assert.equal(metadata.captions.separateTrackAvailable, false)
  assert.equal(metadata.captions.vttUrl, null, 'Do not invent a captions file')
  assert.equal(metadata.audioVerification.match, true)
  assert.match(metadata.audioVerification.sourcePacketSha256, /^[a-f0-9]{64}$/)
  assert.equal(
    metadata.audioVerification.sourcePacketSha256,
    metadata.audioVerification.outputPacketSha256,
    'Recorded source/output audio verification must agree',
  )
  assert.equal(metadata.audioVerification.spokenContentTranscribed, false)
  assert.equal(metadata.writtenOverview.kind, 'written-overview')
  assert.equal(metadata.writtenOverview.isVerbatimTranscript, false)
  const overview = await readFile(
    resolve(root, metadata.writtenOverview.url.slice(1)),
    'utf8',
  )
  assert.match(overview, /not a verbatim transcript/i)
  assert.match(overview, /noindex/)
  await readFile(resolve(root, metadata.writtenOverview.stylesheetUrl.slice(1)))
  const sourceMaster = process.env.PCOSINA_SOURCE_MASTER?.trim()
  if (sourceMaster) {
    const bytes = await readFile(sourceMaster)
    assert.equal(
      bytes.length,
      metadata.source.bytes,
      'Source master size must remain unchanged',
    )
    assert.equal(
      createHash('sha256').update(bytes).digest('hex'),
      metadata.source.sha256,
      'Source master must remain unchanged',
    )
  }
  console.log(
    `PASS: shared Android showcases, preview boundaries, frame policy and PCOSina derivative hashes${sourceMaster ? ' plus source master' : ''}.`,
  )
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href
) {
  await checkAndroidShowcases(resolve(process.argv[2] || 'dist'))
}
