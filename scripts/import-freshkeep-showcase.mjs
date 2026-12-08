import assert from 'node:assert/strict'
import { importFreshKeepShowcase } from './lib/freshkeep-showcase-package.mjs'

const args = process.argv.slice(2)
const sourceIndex = args.indexOf('--source')
assert(
  sourceIndex >= 0 && args[sourceIndex + 1],
  'Supply --source <FreshKeep canonical showcase directory>',
)
const sourceDir = args[sourceIndex + 1]
const dryRun = args.includes('--dry-run')
const rootIndex = args.indexOf('--portfolio-root')
const portfolioRoot =
  rootIndex >= 0 && args[rootIndex + 1] ? args[rootIndex + 1] : process.cwd()

const summary = await importFreshKeepShowcase({
  sourceDir,
  portfolioRoot,
  dryRun,
})

console.log(JSON.stringify(summary, null, 2))
