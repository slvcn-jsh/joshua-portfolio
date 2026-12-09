import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  copyFileSync,
  mkdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import { resolve } from 'node:path'
import sharp from 'sharp'

const ROOT = process.cwd()
const DOWNLOADED_RESUME =
  'C:/Users/salva/Downloads/Joshua-Salvacion-Resume-Public.pdf'
const PUBLIC_RESUME = resolve(ROOT, 'public/Joshua-Salvacion-Resume.pdf')
const BACKUP_RESUME = resolve(
  ROOT,
  'docs/portfolio-v2.1/backups/Joshua-Salvacion-Resume-v2.0-backup.pdf',
)
const PREVIEW_DIR = resolve(ROOT, 'public/images/resume')
const MANIFEST_PATH = resolve(ROOT, 'docs/media-manifest.json')
const TMP_PNG = resolve(ROOT, 'output/tmp-resume-render.png')

const VARIANTS = [
  { filename: 'joshua-salvacion-resume-600.webp', width: 600, height: 776 },
  { filename: 'joshua-salvacion-resume-960.webp', width: 960, height: 1242 },
  { filename: 'joshua-salvacion-resume.webp', width: 1224, height: 1584 },
]

function sha256(buf) {
  return createHash('sha256').update(buf).digest('hex')
}

async function main() {
  copyFileSync(DOWNLOADED_RESUME, PUBLIC_RESUME)
  const pdfBytes = readFileSync(PUBLIC_RESUME)
  const pdfSha = sha256(pdfBytes)
  const backupSha = sha256(readFileSync(BACKUP_RESUME))

  mkdirSync(resolve(ROOT, 'output'), { recursive: true })
  mkdirSync(PREVIEW_DIR, { recursive: true })

  // Render page 1 of the approved 1-page PDF at 2.5x scale (1530x1980) for crisp resampling
  const pyCode = [
    'import pymupdf, sys',
    `doc = pymupdf.open(r'${PUBLIC_RESUME}')`,
    'assert len(doc) == 1, f"Expected 1 page, got {len(doc)}"',
    `doc[0].get_pixmap(matrix=pymupdf.Matrix(2.5, 2.5), alpha=False).save(r'${TMP_PNG}')`,
  ].join('; ')
  execFileSync('python', ['-c', pyCode], { stdio: 'inherit' })

  const pngBytes = readFileSync(TMP_PNG)
  const previews = []
  for (const variant of VARIANTS) {
    const outPath = resolve(PREVIEW_DIR, variant.filename)
    await sharp(pngBytes)
      .resize(variant.width, variant.height, {
        fit: 'contain',
        background: '#ffffff',
      })
      .webp({ quality: 88 })
      .toFile(outPath)

    const outBytes = readFileSync(outPath)
    const meta = await sharp(outBytes).metadata()
    if (meta.exif || meta.xmp || meta.icc) {
      throw new Error(`${variant.filename}: unexpected metadata retained`)
    }
    previews.push({
      path: `/images/resume/${variant.filename}`,
      width: meta.width,
      height: meta.height,
      bytes: statSync(outPath).size,
      sha256: sha256(outBytes),
      exifRemoved: true,
    })
    console.log(
      `${variant.filename}: ${meta.width}x${meta.height}, ${Math.round(statSync(outPath).size / 1024)} KB`,
    )
  }

  rmSync(TMP_PNG, { force: true })

  const existing = JSON.parse(readFileSync(MANIFEST_PATH, 'utf8'))
  const updated = {
    ...existing,
    resume: {
      asset: '/Joshua-Salvacion-Resume.pdf',
      sha256: pdfSha,
      bytes: pdfBytes.length,
      pages: 1,
      treatment: 'Owner-authorized public PDF without private phone number',
      ownerAuthorizedReplacement: true,
      previousSha256: backupSha,
      backupPath:
        'docs/portfolio-v2.1/backups/Joshua-Salvacion-Resume-v2.0-backup.pdf',
      previews,
    },
  }
  writeFileSync(MANIFEST_PATH, `${JSON.stringify(updated, null, 2)}\n`, 'utf8')
  console.log(`Resume PDF updated: ${pdfBytes.length} B, sha256=${pdfSha}`)
}

await main()
