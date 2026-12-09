import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile, readdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { loadEnv } from 'vite'
import pcosinaShowcase from '../src/content/generated/pcosina-showcase.json'
import {
  derivePcosinaRevisions,
  type PcosinaShowcaseData,
} from '../src/content/pcosina-metadata'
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
  projectSlug: string
  avp: {
    src: string
    poster: string
    width: number
    height: number
    durationSeconds: number
    captions: {
      mode: string
      vttSrc: string
      transcriptHref: string
      isVerbatimTranscript: boolean
    }
  }
  accessibility: {
    independentListeningReviewed: boolean
    fullSoundAuditCompleted: boolean
    narration: {
      mediaSha256: string
      cues: Array<{ start: number; end: number; text: string }>
    }
  }
  ownership: {
    researchTeam: string
    soleDeveloperClaim: boolean
    researchAuthors: string[]
  }
  provenance: {
    film: {
      masterFilename: string
      masterSha256: string
      audioPacketSha256Historical: string
      regenerated: boolean
    }
    poster: { regenerated: boolean; sourceTimeSeconds: number }
    captures: { dimensions: [number, number]; originalsRecovered: boolean }
  }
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
    const revisions = derivePcosinaRevisions(
      pcosinaShowcase as PcosinaShowcaseData,
    )
    assert.equal(revisions.observedDeployedRevision, null)
    assert(
      revisions.deploymentStatusNote.includes(
        'hosted live planning and swaps remain unverified',
      ),
      'PCOSina deploymentStatusNote must preserve unverified hosted-planning boundary',
    )
    if (origin) {
      assert(
        revisions.deploymentStatusNote.includes(origin) &&
          !/\bunset\b|not configured/i.test(revisions.deploymentStatusNote),
        `Configured PCOSina build must not display unset-origin note: ${revisions.deploymentStatusNote}`,
      )
    } else {
      assert(
        revisions.deploymentStatusNote.includes(
          'PCOSINA_PREVIEW_URL not configured',
        ),
        `Unconfigured PCOSina build must display unset-origin note: ${revisions.deploymentStatusNote}`,
      )
    }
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
    const pcosinaExp =
      pcosina.match(
        /data-case-panel="experience"[\s\S]*?(?=data-case-panel="engineering")/,
      )?.[0] || ''
    assert(pcosinaExp, 'Expected Experience panel in built PCOSina HTML')
    assert(
      !/android-showcase-fallback/.test(pcosinaExp),
      'Unconfigured PCOSina Experience must not render unavailable companion placeholder',
    )
    assert(
      !/exp-captures-disclosure/.test(pcosinaExp),
      'Unconfigured PCOSina Experience must not render Saved captures disclosure',
    )
    assert(
      !/PCOSINA_PREVIEW_URL/.test(pcosinaExp),
      'PCOSina Experience must not expose internal PCOSINA_PREVIEW_URL config wording',
    )
    assert(
      !pcosina.includes('Open preview in full view'),
      'Do not offer a broken PCOSina full-view link',
    )
  }
  assert.match(
    pcosina,
    />Read the narration transcript</,
    'Expected accessible narration transcript link for PCOSina',
  )
  assert(
    pcosina.includes('/demos/pcosina/media/walkthrough.vtt'),
    'PCOSina must wire English WebVTT captions track',
  )
  assert.match(
    pcosina,
    /width="1920"\s+height="1080"|height="1080"\s+width="1920"/,
    'PCOSina video must declare 1920x1080 intrinsic dimensions',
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
      'media/walkthrough.vtt',
    ]),
    'Only the reviewed PCOSina derivative, poster, VTT captions, metadata, stylesheet, and narration transcript may ship',
  )
  assert.equal(metadata.projectSlug, 'pcosina')
  assert.equal(
    metadata.provenance.film.masterFilename,
    'PCOSINA_AVP_FINAL_MASTER_4K_CAPTIONED.mp4',
  )
  assert.match(metadata.provenance.film.masterSha256, /^[a-f0-9]{64}$/)
  assert(
    !(await walk(root)).some((name) =>
      name
        .toLowerCase()
        .endsWith(metadata.provenance.film.masterFilename.toLowerCase()),
    ),
    'The original source master must not be copied anywhere into the public build',
  )
  assert.equal(metadata.provenance.film.regenerated, false)
  assert.equal(metadata.provenance.poster.regenerated, false)
  assert.equal(metadata.avp.width, 1920)
  assert.equal(metadata.avp.height, 1080)
  assert.equal(metadata.avp.durationSeconds, 160)
  assert.equal(
    metadata.avp.captions.vttSrc,
    '/demos/pcosina/media/walkthrough.vtt',
  )
  assert.equal(
    metadata.avp.captions.transcriptHref,
    '/demos/pcosina/transcript.html',
  )
  assert.equal(metadata.avp.captions.isVerbatimTranscript, true)
  assert.equal(metadata.accessibility.independentListeningReviewed, false)
  assert.equal(metadata.accessibility.fullSoundAuditCompleted, false)
  assert.equal(metadata.ownership.soleDeveloperClaim, false)
  const videoBytes = await readFile(resolve(root, metadata.avp.src.slice(1)))
  assert.equal(
    createHash('sha256').update(videoBytes).digest('hex'),
    metadata.accessibility.narration.mediaSha256,
    'PCOSina AVP video hash must match metadata.accessibility.narration.mediaSha256',
  )
  const vtt = await readFile(
    resolve(root, metadata.avp.captions.vttSrc.slice(1)),
    'utf8',
  )
  assert(vtt.startsWith('WEBVTT'))
  assert.equal((vtt.match(/-->/g) ?? []).length, 44)
  const transcriptHtml = await readFile(
    resolve(root, metadata.avp.captions.transcriptHref.slice(1)),
    'utf8',
  )
  assert(
    !/<script\b/i.test(transcriptHtml),
    'PCOSina transcript.html must have no scripts',
  )
  assert(transcriptHtml.includes('Quadrant'))
  const sourceMaster = process.env.PCOSINA_SOURCE_MASTER?.trim()
  if (sourceMaster) {
    const bytes = await readFile(sourceMaster)
    assert.equal(
      createHash('sha256').update(bytes).digest('hex'),
      metadata.provenance.film.masterSha256,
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
