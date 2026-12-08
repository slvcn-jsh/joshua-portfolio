import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import { resolve, relative } from 'node:path'
import {
  recognitionEntries,
  filterPublishedRecognition,
} from '../src/content/recognition'
import { achievements } from '../src/content/site'
import { validateStructuredRecognition } from './lib/recognition-gate.mjs'

async function collectSurfaces(rootDir: string) {
  const result: { source: string; text: string }[] = []
  async function walk(dir: string) {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      const full = resolve(dir, entry.name)
      if (entry.isDirectory()) {
        await walk(full)
      } else if (
        entry.name.endsWith('.html') ||
        (entry.name.endsWith('.js') &&
          relative(rootDir, full).startsWith('assets'))
      ) {
        result.push({
          source: relative(rootDir, full),
          text: await readFile(full, 'utf8'),
        })
      }
    }
  }
  await walk(rootDir)
  return result
}

const root = resolve(process.argv[2] ?? 'dist')
const surfaces = await collectSurfaces(root)
const published = filterPublishedRecognition(recognitionEntries)
assert(
  published.length === recognitionEntries.filter((e) => e.published).length,
  'filterPublishedRecognition mismatch',
)

const structuredRecords = [
  ...recognitionEntries,
  ...achievements.map((a, index) => ({
    id: `achievement-${index}`,
    title: a.title,
    type: a.type,
    date: a.date,
    description: a.description,
    published: true,
  })),
]

const violations = validateStructuredRecognition(structuredRecords, surfaces)
assert.equal(
  violations.length,
  0,
  `Structured recognition ledger violation: ${JSON.stringify(violations)}`,
)
console.log(
  `PASS: structured recognition ledger (${recognitionEntries.length} recognition, ${achievements.length} achievements) validated cleanly against ${surfaces.length} built surfaces.`,
)
