import assert from 'node:assert/strict'
import { importProcuraShowcase } from './lib/procura-showcase-package.mjs'

function readArg(flag) {
  const idx = process.argv.indexOf(flag)
  return idx >= 0 ? process.argv[idx + 1] : undefined
}

const sourceDir = readArg('--source')
assert(sourceDir, 'Supply --source <Procura showcase directory>')
const dryRun = process.argv.includes('--dry-run')
const portfolioRoot = readArg('--portfolio-root') ?? process.cwd()

const result = await importProcuraShowcase({
  sourceDir,
  portfolioRoot,
  dryRun,
})

console.log(JSON.stringify(result, null, 2))
