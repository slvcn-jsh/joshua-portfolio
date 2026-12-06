// Anonymous checks of the actual public deployment; no response interception.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'

const origin = new URL(process.argv[2] || '')
assert(
  origin.protocol === 'https:' &&
    origin.pathname === '/' &&
    !origin.username &&
    !origin.password &&
    !origin.search &&
    !origin.hash,
  'Supply the public HTTPS origin only',
)
const get = (path) =>
  fetch(new URL(path, origin), { signal: AbortSignal.timeout(30_000) })
const response = await get('/projects/freshkeep')
assert.equal(response.status, 200)
assert.equal(
  new URL(response.url).origin,
  origin.origin,
  'Unexpected login/host redirect',
)
const html = await response.text()
assert.equal((html.match(/<iframe\b/g) || []).length, 1)
assert.equal((html.match(/<video\b/g) || []).length, 1)
assert(html.includes('/demos/freshkeep/demo.html'))
assert(
  html.includes(`rel="canonical" href="${origin.origin}/projects/freshkeep"`),
)
assert.equal(response.headers.get('x-frame-options'), 'DENY')
const expected = JSON.parse(
  await readFile('docs/freshkeep-showcase-manifest.json', 'utf8'),
)
const checked = []
for (const asset of expected.assets) {
  const path = `/demos/freshkeep/${asset.name}`
  const result = await get(path)
  assert.equal(result.status, 200, path)
  assert.equal(new URL(result.url).origin, origin.origin, path)
  const bytes = Buffer.from(await result.arrayBuffer())
  assert.equal(bytes.length, asset.bytes, path)
  assert.equal(
    createHash('sha256').update(bytes).digest('hex'),
    asset.sha256,
    path,
  )
  checked.push({
    path,
    bytes: bytes.length,
    sha256: asset.sha256,
    contentType: result.headers.get('content-type'),
  })
}
for (const path of ['/demos/freshkeep/demo', '/demos/freshkeep/demo.html']) {
  const result = await get(path)
  assert.equal(result.status, 200)
  assert.equal(result.headers.get('x-frame-options'), 'SAMEORIGIN', path)
  assert(
    result.headers
      .get('content-security-policy')
      .includes("frame-ancestors 'self'"),
  )
}
const full = await get('/demos/freshkeep')
assert.equal(full.status, 200)
assert((await full.text()).includes('/demos/freshkeep/showcase.css'))
const range = await fetch(
  new URL('/demos/freshkeep/media/freshkeep-walkthrough.mp4', origin),
  { headers: { Range: 'bytes=0-1023' }, signal: AbortSignal.timeout(30_000) },
)
assert.equal(range.status, 206)
assert.equal(range.headers.get('content-type'), 'video/mp4')
const focusloop = await get('/projects/focusloop')
assert.equal(focusloop.status, 200)
assert(
  (await focusloop.text()).includes('/demos/focusloop/demo.html'),
  'Existing FocusLoop showcase must remain',
)
const report = {
  deploymentId: process.argv[3] || null,
  sourceRevision: execFileSync('git', ['rev-parse', 'HEAD'], {
    encoding: 'utf8',
  }).trim(),
  verifiedAt: new Date().toISOString(),
  origin: origin.origin,
  anonymous: true,
  interceptedResponses: false,
  projectPage: 'passed',
  sameOriginFramePolicy: 'passed',
  cleanUrls: 'passed',
  videoRangeStatus: range.status,
  existingFocusLoop: 'preserved',
  assets: checked,
}
await writeFile(
  'docs/FRESHKEEP_RELEASE_VERIFICATION.json',
  JSON.stringify(report, null, 2) + '\n',
)
console.log(
  `PASS: anonymous FreshKeep page, ${checked.length} exact assets, live frame policies, clean URLs, 206 video range and preserved FocusLoop.`,
)
