import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { runInThisContext } from 'node:vm'
import { stripVTControlCharacters } from 'node:util'
import { chromium, firefox, webkit } from 'playwright'

const engine =
  process.argv.find((arg) => arg.startsWith('--engine='))?.slice(9) ??
  'chromium'
assert(
  ['chromium', 'firefox', 'webkit'].includes(engine),
  'Invalid browser engine',
)

// Reuse the same checked-in workflows as the interactive Playwright CLI.
// Only trusted repository scripts are evaluated; no page or remote code.
const requestedSuite = process.argv
  .find((arg) => arg.startsWith('--suite='))
  ?.slice(8)
if (requestedSuite)
  assert(/^[a-z0-9-]+$/.test(requestedSuite), 'Invalid suite name')
const suites = requestedSuite
  ? [requestedSuite]
  : process.argv.includes('--live')
    ? ['live']
    : [
        'browser',
        'enhanced',
        'identity',
        'interaction',
        'editorial',
        'nojs',
        'csp',
        'refinement',
        'expansion',
        'design',
        'portrait',
        'experience',
        'layout-preview',
        'phase2',
        'phase3',
        'optimization',
        'v21-refinement',
        'pcosina',
        'focusloop',
        'procura',
        'resolveops',
        'freshkeep',
        'barion',
      ]
const ownServer =
  !process.argv.includes('--reuse-preview') && !process.argv.includes('--live')
const previewPort = process.env.PORTFOLIO_PREVIEW_PORT ?? '4173'
const focusedShowcase = [
  'barion',
  'focusloop',
  'freshkeep',
  'pcosina',
  'procura',
  'resolveops',
].includes(requestedSuite)
assert(/^\d+$/.test(previewPort), 'Invalid preview port')
assert(
  previewPort === '4173' || focusedShowcase,
  'Only focused showcase suites support an alternate preview port',
)
const server = ownServer
  ? spawn(
      process.execPath,
      [
        'node_modules/vite/bin/vite.js',
        'preview',
        '--host',
        '127.0.0.1',
        '--port',
        previewPort,
        '--strictPort',
      ],
      { stdio: 'pipe', windowsHide: true },
    )
  : null
let serverLog = ''
server?.stdout.on('data', (data) => {
  serverLog += data
})
server?.stderr.on('data', (data) => {
  serverLog += data
})
let browser
try {
  if (ownServer) {
    let ready = false
    for (let attempt = 0; attempt < 80; attempt++) {
      assert(server.exitCode === null, `Preview failed: ${serverLog}`)
      // CI adds ANSI styling inside the URL (not only around the whole line).
      if (
        stripVTControlCharacters(serverLog).includes(
          `http://127.0.0.1:${previewPort}/`,
        )
      ) {
        ready = true
        break
      }
      await new Promise((resolve) => setTimeout(resolve, 250))
    }
    assert(ready, `Preview did not become ready: ${serverLog}`)
  }
  await mkdir('output/playwright', { recursive: true })
  browser = await { chromium, firefox, webkit }[engine].launch()
  const results = {}
  for (const suite of suites) {
    const context = await browser.newContext()
    try {
      const page = await context.newPage()
      page.setDefaultTimeout(20000)
      const file = `scripts/${suite}-qa.js`
      const run = runInThisContext(await readFile(file, 'utf8'), {
        filename: file,
      })
      assert.equal(typeof run, 'function')
      results[suite] = await run(
        page,
        JSON.parse(await readFile('vercel.json', 'utf8')),
      )
      console.log(`PASS ${suite}: ${JSON.stringify(results[suite])}`)
    } finally {
      await context.close()
    }
  }
  const reportName = focusedShowcase
    ? `${process.argv.includes('--live') ? 'live-' : ''}${requestedSuite}-${engine}`
    : process.argv.includes('--live')
      ? 'live'
      : engine === 'chromium'
        ? 'browser'
        : `browser-${engine}`
  await writeFile(
    `output/playwright/${reportName}-report.json`,
    JSON.stringify(
      { executedAt: new Date().toISOString(), engine, results },
      null,
      2,
    ),
  )
} finally {
  await browser?.close()
  if (server && server.exitCode === null) {
    const stopped = new Promise((resolve) => server.once('exit', resolve))
    server.kill()
    await stopped
  }
}
