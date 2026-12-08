import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import {
  lstat,
  mkdir,
  readdir,
  readFile,
  realpath,
  rename,
  rm,
  writeFile,
} from 'node:fs/promises'
import { dirname, resolve } from 'node:path'

export const SHA256_RE = /^[a-f0-9]{64}$/
export const GIT_SHA_RE = /^[a-f0-9]{40}$/
export const DATE_ONLY_RE = /^\d{4}-\d{2}-\d{2}$/
export const ISO_TIME_RE =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/

const textDecoder = new TextDecoder('utf-8', { fatal: true })

export function sha256Hex(buffer) {
  return createHash('sha256').update(buffer).digest('hex')
}

export function serializeDeterministicJson(value) {
  return `${JSON.stringify(value, null, 2)}\n`
}

export function assertCanonicalJsonSerialization(
  rawBuffer,
  decodedText,
  parsedValue,
  label = 'manifest.json',
) {
  const canonicalText = serializeDeterministicJson(parsedValue)
  const canonicalBuf = Buffer.from(canonicalText, 'utf8')
  assert(
    decodedText === canonicalText && rawBuffer.equals(canonicalBuf),
    `${label}: noncanonical JSON serialization (must use two-space LF JSON with trailing LF)`,
  )
  return canonicalBuf
}

export function assertExactKeys(obj, expectedKeys, label) {
  assert(
    obj && typeof obj === 'object' && !Array.isArray(obj),
    `${label}: expected object`,
  )
  const actual = Object.keys(obj).sort()
  const expected = [...expectedKeys].sort()
  assert.deepEqual(
    actual,
    expected,
    `${label}: unexpected or missing fields (${actual.join(', ')} !== ${expected.join(', ')})`,
  )
}

export function assertSafeRelativePath(relPath, label) {
  assert.equal(typeof relPath, 'string', `${label}: path must be a string`)
  assert(relPath.length > 0, `${label}: empty path`)
  assert(
    !relPath.startsWith('/'),
    `${label}: absolute POSIX path forbidden (${relPath})`,
  )
  assert(
    !/^[a-zA-Z]:/.test(relPath),
    `${label}: drive letter forbidden (${relPath})`,
  )
  assert(!relPath.includes('\\'), `${label}: backslash forbidden (${relPath})`)
  assert(
    !relPath.includes('%'),
    `${label}: percent encoding forbidden (${relPath})`,
  )
  assert(!relPath.includes('\0'), `${label}: null byte forbidden`)
  const segments = relPath.split('/')
  for (const seg of segments) {
    assert(
      seg.length > 0 && seg !== '.' && seg !== '..',
      `${label}: invalid segment in ${relPath}`,
    )
  }
}

export function validateTextEncoding(buffer, encoding, label) {
  if (encoding === 'binary') return null
  assert(
    !(buffer[0] === 0xef && buffer[1] === 0xbb && buffer[2] === 0xbf),
    `${label}: UTF-8 BOM is forbidden`,
  )
  if (encoding === 'utf8-lf') {
    assert(
      !buffer.includes(0x0d),
      `${label}: CR/CRLF forbidden under utf8-lf encoding`,
    )
  }
  return textDecoder.decode(buffer)
}

export async function readIfExists(filePath) {
  try {
    return await readFile(filePath)
  } catch (error) {
    if (error.code === 'ENOENT') return null
    throw error
  }
}

export async function resolveSafeWithin(rootReal, relPath, label) {
  assertSafeRelativePath(relPath, label)
  const segments = relPath.split('/')
  let cursor = rootReal
  for (const seg of segments) {
    cursor = resolve(cursor, seg)
    let info
    try {
      info = await lstat(cursor)
    } catch (error) {
      if (error.code === 'ENOENT') {
        throw new Error(`${label}: missing path ${relPath}`, { cause: error })
      }
      throw error
    }
    assert(
      !info.isSymbolicLink(),
      `${label}: symbolic link forbidden (${relPath})`,
    )
  }
  const finalReal = await realpath(cursor)
  assert(
    finalReal === resolve(rootReal, ...segments) &&
      (finalReal === rootReal ||
        finalReal.startsWith(
          rootReal + (process.platform === 'win32' ? '\\' : '/'),
        )),
    `${label}: resolved path escaped root (${relPath})`,
  )
  return finalReal
}

export async function resolveSafeDestinationWithin(rootReal, relPath, label) {
  assertSafeRelativePath(relPath, label)
  const sep = process.platform === 'win32' ? '\\' : '/'
  const isWin = process.platform === 'win32'
  const segments = relPath.split('/')
  let cursor = rootReal
  for (let i = 0; i < segments.length; i += 1) {
    cursor = resolve(cursor, segments[i])
    let info
    try {
      info = await lstat(cursor)
    } catch (error) {
      if (error.code === 'ENOENT') {
        break
      }
      throw error
    }
    assert(
      !info.isSymbolicLink(),
      `${label}: destination symlink/junction forbidden (${relPath})`,
    )
    const real = await realpath(cursor)
    const sameTarget = isWin
      ? real.toLowerCase() === cursor.toLowerCase()
      : real === cursor
    const withinRoot = isWin
      ? real.toLowerCase().startsWith(rootReal.toLowerCase() + sep)
      : real.startsWith(rootReal + sep)
    assert(
      sameTarget && withinRoot,
      `${label}: destination resolved path escaped root (${relPath})`,
    )
    if (i < segments.length - 1) {
      assert(
        info.isDirectory(),
        `${label}: destination ancestor is not a directory (${relPath})`,
      )
    } else {
      assert(
        info.isFile(),
        `${label}: destination target is not a regular file (${relPath})`,
      )
    }
  }
  const finalAbs = resolve(rootReal, ...segments)
  const withinRoot = isWin
    ? finalAbs.toLowerCase().startsWith(rootReal.toLowerCase() + sep)
    : finalAbs.startsWith(rootReal + sep)
  assert(withinRoot, `${label}: destination path escaped root (${relPath})`)
  return finalAbs
}

export async function walkRegularPackageFiles(rootDir, rootReal, prefix = '') {
  const entries = await readdir(rootDir, { withFileTypes: true })
  const found = []
  for (const entry of entries) {
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name
    const abs = resolve(rootDir, entry.name)
    const info = await lstat(abs)
    assert(!info.isSymbolicLink(), `Package must not contain symlinks: ${rel}`)
    if (info.isDirectory()) {
      found.push(...(await walkRegularPackageFiles(abs, rootReal, rel)))
    } else if (info.isFile()) {
      const real = await realpath(abs)
      assert(
        real.startsWith(rootReal),
        `Package file escaped package root: ${rel}`,
      )
      found.push(rel)
    } else {
      throw new Error(`Unsupported filesystem entry in package: ${rel}`)
    }
  }
  return found.sort()
}

export function buildTempRelPath(targetRel) {
  const idx = targetRel.lastIndexOf('/')
  const dir = idx === -1 ? '' : targetRel.slice(0, idx)
  const base = idx === -1 ? targetRel : targetRel.slice(idx + 1)
  const tempBase = `.${base}.tmp-${process.pid}`
  return dir ? `${dir}/${tempBase}` : tempBase
}

export async function applyStagedWritesWithRollback({
  rootReal,
  writes,
  injectWriteFailureAt = null,
  writeStageFile = writeFile,
}) {
  const pendingWrites = writes.filter((w) => w.action !== 'unchanged')
  const pendingStages = []
  const replacedTargets = []

  try {
    for (let i = 0; i < pendingWrites.length; i++) {
      const item = pendingWrites[i]
      if (
        injectWriteFailureAt &&
        (injectWriteFailureAt === item.targetRel || injectWriteFailureAt === i)
      ) {
        throw new Error(`Injected write failure at ${item.targetRel}`)
      }
      const safeTargetBeforeMkdir = await resolveSafeDestinationWithin(
        rootReal,
        item.targetRel,
        'staging target',
      )
      await mkdir(dirname(safeTargetBeforeMkdir), { recursive: true })
      const tempRel = buildTempRelPath(item.targetRel)
      const tempAbs = await resolveSafeDestinationWithin(
        rootReal,
        tempRel,
        'staging temp file',
      )
      const safeTargetAbs = await resolveSafeDestinationWithin(
        rootReal,
        item.targetRel,
        'write target',
      )
      const stageRecord = { tempRel, renamed: false }
      pendingStages.push(stageRecord)
      await writeStageFile(tempAbs, item.bytes, item)
      await rename(tempAbs, safeTargetAbs)
      stageRecord.renamed = true
      replacedTargets.push({
        targetRel: item.targetRel,
        existingBytes: item.existingBytes,
      })
    }

    for (const item of writes) {
      const verifiedAbs = await resolveSafeDestinationWithin(
        rootReal,
        item.targetRel,
        'post-write verification',
      )
      const written = await readFile(verifiedAbs)
      assert.equal(
        written.length,
        item.bytes.length,
        `Post-write size check failed: ${item.targetRel}`,
      )
      assert.equal(
        sha256Hex(written),
        item.expectedHash,
        `Post-write hash check failed: ${item.targetRel}`,
      )
    }
  } catch (error) {
    // Clean attempted unrenamed staging files and roll back replaced destinations in reverse order.
    const cleanupErrors = []
    for (let i = pendingStages.length - 1; i >= 0; i--) {
      const stage = pendingStages[i]
      if (stage.renamed) continue
      try {
        const rollbackTempAbs = await resolveSafeDestinationWithin(
          rootReal,
          stage.tempRel,
          'rollback temp file',
        )
        await rm(rollbackTempAbs, { force: true })
      } catch (cleanupErr) {
        cleanupErrors.push({
          phase: 'stage-cleanup',
          target: stage.tempRel,
          message: cleanupErr.message,
        })
      }
    }
    for (let i = replacedTargets.length - 1; i >= 0; i--) {
      const entry = replacedTargets[i]
      try {
        const rollbackTargetAbs = await resolveSafeDestinationWithin(
          rootReal,
          entry.targetRel,
          'rollback target',
        )
        if (entry.existingBytes === null) {
          await rm(rollbackTargetAbs, { force: true })
        } else {
          await writeFile(rollbackTargetAbs, entry.existingBytes)
        }
      } catch (cleanupErr) {
        cleanupErrors.push({
          phase: 'target-restore',
          target: entry.targetRel,
          message: cleanupErr.message,
        })
      }
    }
    if (cleanupErrors.length > 0) {
      error.cleanupErrors = cleanupErrors
    }
    throw error
  }
}
