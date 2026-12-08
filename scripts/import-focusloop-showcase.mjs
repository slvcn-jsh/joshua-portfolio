import assert from 'node:assert/strict'
import { importFocusLoopShowcase } from './lib/focusloop-showcase-package.mjs'

const args = process.argv.slice(2)
const sourceIndex = args.indexOf('--source')
assert(
  sourceIndex >= 0 && args[sourceIndex + 1],
  'Supply --source <FocusLoop canonical showcase directory>',
)
const sourceDir = args[sourceIndex + 1]
const dryRun = args.includes('--dry-run')

const summary = await importFocusLoopShowcase({
  sourceDir,
  portfolioRoot: process.cwd(),
  dryRun,
})

console.log(JSON.stringify(summary, null, 2))
