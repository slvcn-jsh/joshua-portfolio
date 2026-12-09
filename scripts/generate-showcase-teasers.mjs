import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  mkdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import { resolve } from 'node:path'
import sharp from 'sharp'

const ROOT = process.cwd()
const OUT_ROOT = resolve(ROOT, 'public/images/showcase-teasers')
const MANIFEST_PATH = resolve(ROOT, 'docs/showcase-teasers-manifest.json')
const TMP_ROOT = resolve(ROOT, 'output/tmp-teaser-frames')

export const TEASER_SPECS = {
  barion: {
    slug: 'barion',
    sourcePath: 'public/demos/barion/media/barion-avp.mp4',
    startSeconds: 16.5,
    durationSeconds: 7.0,
    posterTimeSeconds: 21.0,
    width: 1280,
    height: 720,
    fps: 15,
    crf: 24,
    revisionStatus:
      'Commit c88d3a9 / media sequence from local AVP (0a86e2c historical captures)',
    rightsStatus:
      'Portfolio owner live web application; approved AVP derivative',
    sceneSummary:
      'Active recall flashcard prompt transitioning to revealed answer, source citation excerpt, and four TS-FSRS interval buttons.',
  },
  pcosina: {
    slug: 'pcosina',
    sourcePath: 'public/demos/pcosina/media/pcosina-avp.mp4',
    startSeconds: 80.5,
    durationSeconds: 7.5,
    posterTimeSeconds: 84.5,
    width: 1280,
    height: 720,
    fps: 24,
    crf: 25,
    revisionStatus:
      'Historical edited AVP Android screen segment (unknown original Android revision; baseline 9736b57)',
    rightsStatus:
      'PCOSina redistribution cleared for portfolio media; isolated solely to historical Android UI sequence without external stock scenes; human listening review still pending',
    sceneSummary:
      'Historical Android screens checking pantry quantities and remaining items in the categorized grocery list.',
  },
  procura: {
    slug: 'procura',
    sourcePath: 'public/demos/procura/media/procura-avp.mp4',
    startSeconds: 27.0,
    durationSeconds: 7.5,
    posterTimeSeconds: 31.5,
    width: 1280,
    height: 720,
    fps: 15,
    crf: 24,
    revisionStatus:
      '2026-12-08 local PostgreSQL 17 disposable demo capture sequence',
    rightsStatus:
      'Portfolio owner fictional shared-sandbox demo; approved AVP derivative',
    sceneSummary:
      'Employee purchase request form transitioning to the manager approval queue modal with a recorded review decision.',
  },
  resolveops: {
    slug: 'resolveops',
    sourcePath: 'public/demos/resolveops/media/resolveops-avp.mp4',
    startSeconds: 37.5,
    durationSeconds: 7.5,
    posterTimeSeconds: 41.5,
    width: 1280,
    height: 720,
    fps: 15,
    crf: 24,
    revisionStatus:
      '2026-12-08 local disposable PostgreSQL instance capture (tested main a52efee)',
    rightsStatus:
      'Portfolio owner isolated visitor demo; approved AVP derivative',
    sceneSummary:
      'Support agent queue dashboard transitioning to ticket assignment, SLA targets, and recorded resolution details.',
  },
  focusloop: {
    slug: 'focusloop',
    sourcePath: 'public/demos/focusloop/media/walkthrough.mp4',
    startSeconds: 29.0,
    durationSeconds: 7.5,
    posterTimeSeconds: 33.5,
    width: 1280,
    height: 720,
    fps: 15,
    crf: 24,
    revisionStatus:
      'Approved native milestone 0.3-native-ui synthetic test screen walkthrough',
    rightsStatus:
      'Portfolio owner native milestone screen captures; approved AVP derivative',
    sceneSummary:
      'New intention editor transitioning to the active timed focus session screen with pause, extend, and finish controls.',
  },
  freshkeep: {
    slug: 'freshkeep',
    sourcePath: 'public/demos/freshkeep/media/freshkeep-walkthrough.mp4',
    startSeconds: 25.0,
    durationSeconds: 7.5,
    posterTimeSeconds: 29.0,
    width: 1280,
    height: 720,
    fps: 15,
    crf: 24,
    revisionStatus:
      'Reviewed Android 0.1.0 source 4677d1d synthetic fixture screen sequence',
    rightsStatus:
      'Portfolio owner native milestone screen captures; approved AVP derivative',
    sceneSummary:
      'Food entry details transitioning to product batch details with separate piece and pack quantities and dates.',
  },
}

function sha256(filePath) {
  return createHash('sha256').update(readFileSync(filePath)).digest('hex')
}

function inspectVideo(filePath) {
  const raw = execFileSync(
    'ffprobe',
    [
      '-v',
      'error',
      '-show_entries',
      'format=duration,size:stream=codec_type,codec_name,width,height,pix_fmt',
      '-of',
      'json',
      filePath,
    ],
    { encoding: 'utf8' },
  )
  const data = JSON.parse(raw)
  const videoStream = data.streams.find((s) => s.codec_type === 'video')
  const audioStreams = data.streams.filter((s) => s.codec_type === 'audio')
  return {
    durationSeconds: Number(Number(data.format.duration).toFixed(2)),
    bytes: Number(data.format.size),
    codec: videoStream?.codec_name ?? 'unknown',
    pixFmt: videoStream?.pix_fmt ?? 'unknown',
    width: videoStream?.width ?? 0,
    height: videoStream?.height ?? 0,
    audioStreamCount: audioStreams.length,
  }
}

async function generateOne(spec) {
  const sourceAbs = resolve(ROOT, spec.sourcePath)
  const sourceSha256 = sha256(sourceAbs)
  const dir = resolve(OUT_ROOT, spec.slug)
  mkdirSync(dir, { recursive: true })
  mkdirSync(TMP_ROOT, { recursive: true })

  const videoAbs = resolve(dir, 'teaser.mp4')
  const posterTmpAbs = resolve(TMP_ROOT, `${spec.slug}-poster.png`)
  const poster480Abs = resolve(dir, 'poster-480.webp')
  const poster800Abs = resolve(dir, 'poster-800.webp')

  const vf = `scale=${spec.width}:${spec.height}:flags=lanczos,fps=${spec.fps}`
  execFileSync(
    'ffmpeg',
    [
      '-y',
      '-ss',
      String(spec.startSeconds),
      '-t',
      String(spec.durationSeconds),
      '-i',
      sourceAbs,
      '-an',
      '-sn',
      '-dn',
      '-c:v',
      'libx264',
      '-profile:v',
      'high',
      '-level',
      '4.0',
      '-pix_fmt',
      'yuv420p',
      '-preset',
      'slow',
      '-crf',
      String(spec.crf),
      '-vf',
      vf,
      '-movflags',
      '+faststart',
      videoAbs,
    ],
    { stdio: 'pipe' },
  )

  execFileSync(
    'ffmpeg',
    [
      '-y',
      '-ss',
      String(spec.posterTimeSeconds),
      '-i',
      sourceAbs,
      '-frames:v',
      '1',
      '-update',
      '1',
      posterTmpAbs,
    ],
    { stdio: 'pipe' },
  )

  await sharp(posterTmpAbs)
    .resize(480, 270, { fit: 'cover' })
    .webp({ quality: 82 })
    .toFile(poster480Abs)

  await sharp(posterTmpAbs)
    .resize(800, 450, { fit: 'cover' })
    .webp({ quality: 82 })
    .toFile(poster800Abs)

  const probe = inspectVideo(videoAbs)
  if (probe.audioStreamCount !== 0) {
    throw new Error(
      `${spec.slug}: unexpected audio stream count ${probe.audioStreamCount}`,
    )
  }
  if (probe.bytes > 500 * 1024) {
    throw new Error(
      `${spec.slug}: teaser ${probe.bytes} bytes exceeds 500 KB target`,
    )
  }

  return {
    slug: spec.slug,
    sourcePath: spec.sourcePath,
    sourceSha256,
    revisionStatus: spec.revisionStatus,
    rightsStatus: spec.rightsStatus,
    startSeconds: spec.startSeconds,
    endSeconds: Number((spec.startSeconds + spec.durationSeconds).toFixed(2)),
    posterTimeSeconds: spec.posterTimeSeconds,
    sceneSummary: spec.sceneSummary,
    encoding: {
      codec: probe.codec,
      pixFmt: probe.pixFmt,
      fps: spec.fps,
      crf: spec.crf,
      audioRemoved: true,
      faststart: true,
    },
    video: {
      path: `/images/showcase-teasers/${spec.slug}/teaser.mp4`,
      sha256: sha256(videoAbs),
      bytes: probe.bytes,
      durationSeconds: probe.durationSeconds,
      width: probe.width,
      height: probe.height,
    },
    posters: [
      {
        path: `/images/showcase-teasers/${spec.slug}/poster-480.webp`,
        sha256: sha256(poster480Abs),
        bytes: statSync(poster480Abs).size,
        width: 480,
        height: 270,
      },
      {
        path: `/images/showcase-teasers/${spec.slug}/poster-800.webp`,
        sha256: sha256(poster800Abs),
        bytes: statSync(poster800Abs).size,
        width: 800,
        height: 450,
      },
    ],
  }
}

async function main() {
  const args = process.argv.slice(2)
  const targetSlugs =
    args.length > 0 && args[0] !== 'all' ? args : Object.keys(TEASER_SPECS)

  let existing = {}
  try {
    const parsed = JSON.parse(readFileSync(MANIFEST_PATH, 'utf8'))
    for (const entry of parsed.teasers ?? []) {
      existing[entry.slug] = entry
    }
  } catch {
    // Manifest created on first run
  }

  for (const slug of targetSlugs) {
    const spec = TEASER_SPECS[slug]
    if (!spec) throw new Error(`Unknown teaser slug: ${slug}`)
    const record = await generateOne(spec)
    existing[slug] = record
    console.log(
      `${slug}: video ${Math.round(record.video.bytes / 1024)} KB (${record.video.durationSeconds}s, ${record.video.width}x${record.video.height}), poster-480 ${Math.round(record.posters[0].bytes / 1024)} KB, poster-800 ${Math.round(record.posters[1].bytes / 1024)} KB`,
    )
  }

  rmSync(TMP_ROOT, { recursive: true, force: true })

  const ordered = Object.keys(TEASER_SPECS)
    .filter((slug) => existing[slug])
    .map((slug) => existing[slug])

  const manifest = {
    schemaVersion: 1,
    generatedBy: 'scripts/generate-showcase-teasers.mjs',
    teasers: ordered,
  }
  writeFileSync(MANIFEST_PATH, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8')
}

await main()
