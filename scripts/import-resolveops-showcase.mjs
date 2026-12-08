import assert from 'node:assert/strict'
import { importResolveOpsShowcase } from './lib/resolveops-showcase-package.mjs'

function readArg(flag) {
  const idx = process.argv.indexOf(flag)
  return idx >= 0 ? process.argv[idx + 1] : undefined
}

const sourceDir = readArg('--source')
assert(sourceDir, 'Supply --source <ResolveOps showcase directory>')
const dryRun = process.argv.includes('--dry-run')
const portfolioRoot = readArg('--portfolio-root') ?? process.cwd()

const result = await importResolveOpsShowcase({
  sourceDir,
  portfolioRoot,
  dryRun,
})

console.log(JSON.stringify(result, null, 2))
