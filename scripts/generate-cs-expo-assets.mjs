import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import sharp from 'sharp'

const ROOT = process.cwd()
const DOWNLOADS = 'C:/Users/salva/Downloads'
const EVENTS_DIR = resolve(ROOT, 'public/images/events')
const MANIFEST_PATH = resolve(ROOT, 'docs/cs-expo-media-manifest.json')

const SOURCES = {
  landscape: {
    id: 'cs-expo-2026-quadrant-cover',
    role: 'primary-achievement-cover',
    quality: 82,
    sourcePath: `${DOWNLOADS}/winner_landscape.jpg`,
    derivatives: [
      {
        filename: 'cs-expo-2026-quadrant-cover-480.webp',
        width: 480,
        height: 270,
      },
      {
        filename: 'cs-expo-2026-quadrant-cover-960.webp',
        width: 960,
        height: 540,
      },
      {
        filename: 'cs-expo-2026-quadrant-cover.webp',
        width: 1440,
        height: 810,
      },
    ],
  },
  portrait: {
    id: 'cs-expo-2026-quadrant-poster',
    role: 'secondary-gallery-photo',
    quality: 82,
    sourcePath: `${DOWNLOADS}/winner_portrait.jpg`,
    derivatives: [
      {
        filename: 'cs-expo-2026-quadrant-poster-480.webp',
        width: 480,
        height: 853,
      },
      {
        filename: 'cs-expo-2026-quadrant-poster.webp',
        width: 960,
        height: 1707,
      },
    ],
  },
  certificate: {
    id: 'cs-expo-2026-quadrant-certificate',
    role: 'secondary-gallery-certificate',
    quality: 88,
    sourcePath: `${DOWNLOADS}/Certificate of Achievement_ Quadrant 3rd Place.png`,
    derivatives: [
      {
        filename: 'cs-expo-2026-quadrant-certificate-480.webp',
        width: 480,
        height: 360,
      },
      {
        filename: 'cs-expo-2026-quadrant-certificate-960.webp',
        width: 960,
        height: 720,
      },
      {
        filename: 'cs-expo-2026-quadrant-certificate.webp',
        width: 1448,
        height: 1086,
      },
    ],
  },
}

function sha256(buf) {
  return createHash('sha256').update(buf).digest('hex')
}

async function generateGroup(group) {
  const srcBytes = readFileSync(group.sourcePath)
  const srcMeta = await sharp(srcBytes).metadata()
  const outputs = []

  for (const variant of group.derivatives) {
    const outPath = resolve(EVENTS_DIR, variant.filename)
    await sharp(srcBytes)
      .rotate()
      .resize(variant.width, variant.height, { fit: 'cover' })
      .webp({ quality: group.quality })
      .toFile(outPath)

    const outBytes = readFileSync(outPath)
    const outMeta = await sharp(outBytes).metadata()
    if (outMeta.exif || outMeta.xmp || outMeta.icc) {
      throw new Error(`${variant.filename}: unexpected metadata retained`)
    }
    outputs.push({
      path: `/images/events/${variant.filename}`,
      width: outMeta.width,
      height: outMeta.height,
      bytes: statSync(outPath).size,
      sha256: sha256(outBytes),
      exifRemoved: true,
    })
    console.log(
      `${variant.filename}: ${outMeta.width}x${outMeta.height}, ${Math.round(statSync(outPath).size / 1024)} KB`,
    )
  }

  return {
    id: group.id,
    role: group.role,
    sourceFile: group.sourcePath.split('/').pop(),
    sourceFormat: srcMeta.format,
    sourceWidth: srcMeta.width,
    sourceHeight: srcMeta.height,
    sourceBytes: srcBytes.length,
    sourceSha256: sha256(srcBytes),
    exifRemoved: true,
    derivatives: outputs,
  }
}

async function main() {
  mkdirSync(EVENTS_DIR, { recursive: true })
  const assets = [
    await generateGroup(SOURCES.landscape),
    await generateGroup(SOURCES.portrait),
    await generateGroup(SOURCES.certificate),
  ]

  const certAsset = assets[2]

  const manifest = {
    schemaVersion: 1,
    generatedBy: 'scripts/generate-cs-expo-assets.mjs',
    event: {
      award: 'Best Poster — 3rd Place',
      event: 'FEU Tech CS Expo 2026: NEOSTALGIA',
      date: '2026-11-12',
      institution: 'FEU Institute of Technology',
      recipient: 'Team Quadrant',
      researchProject: 'PCOSina',
      officialEventUrl: 'https://fit-cs-expo.vercel.app/',
      verifiedStatsFromOfficialSite: [
        '90+ capstone projects',
        '20+ industry panelists',
        '4-day capstone showcase (November 9–12, 2026)',
      ],
      unsubstantiatedStatsOmitted: [
        '96 research teams (not corroborated on fit-cs-expo.vercel.app)',
        '363 student participants (not corroborated on fit-cs-expo.vercel.app)',
      ],
    },
    publicationPermissionsStatus:
      'certificate-owner-authorized; event-photos-pending-final-confirmation',
    certificateInspection: {
      suppliedFile: certAsset.sourceFile,
      format: certAsset.sourceFormat,
      width: certAsset.sourceWidth,
      height: certAsset.sourceHeight,
      bytes: certAsset.sourceBytes,
      sha256: certAsset.sourceSha256,
      status: 'owner-authorized-corrected-certificate',
      ownerAuthorized: true,
      intendedCorrection:
        'Typographical correction from "3ND PLACE" to "3RD PLACE".',
      originalComparison:
        'No unmodified "3ND PLACE" original found locally for pixel-level comparison.',
    },
    assets,
  }

  writeFileSync(MANIFEST_PATH, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8')
}

await main()
