/* eslint-disable @typescript-eslint/no-unused-expressions */
;async (page) => {
  const live = process.argv.includes('--live')
  const origin = live
    ? 'https://joshuasalvacion.dev'
    : `http://127.0.0.1:${process.env.PORTFOLIO_PREVIEW_PORT ?? '4173'}`
  const checks = []
  const errors = []
  const failures = []
  const check = (condition, label) => {
    if (!condition) throw new Error(label)
    checks.push(label)
  }
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('response', (response) => {
    if (response.status() >= 400) failures.push(response.url())
  })
  for (const [width, height] of [
    [1440, 900],
    [768, 1024],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height })
    await page.goto(`${origin}/projects/resolveops`)
    await page.locator('html[data-enhanced]').waitFor()
    await page
      .getByRole('heading', { name: 'ResolveOps', exact: true })
      .waitFor()
    await page
      .getByRole('heading', {
        name: 'Follow a request from report to resolution',
      })
      .waitFor()
    check(
      await page
        .getByText('Interactive access in preparation', { exact: true })
        .isVisible(),
      `Truthful pending access at ${width}px`,
    )
    check(
      (await page
        .getByRole('link', { name: /Try ResolveOps|Live demo/ })
        .count()) === 0,
      `No unverified demo action at ${width}px`,
    )
    check(
      (await page
        .locator('a[href*="github.com/slvcn-jsh/ResolveOps" i]')
        .count()) === 0,
      `No private source link at ${width}px`,
    )
    check(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
      `No horizontal overflow at ${width}px`,
    )
    await page.screenshot({
      path: `output/playwright/${live ? 'live-' : ''}resolveops-${width}.png`,
      fullPage: true,
    })
  }
  const record = await page.request.get(
    `${origin}/evidence/resolveops-verification.json`,
  )
  check(record.ok(), 'Sanitized evidence download is available')
  const evidence = await record.json()
  check(
    evidence.project === 'ResolveOps' &&
      evidence.publicDemo.url === null &&
      evidence.publicDemo.status === 'not deployed',
    'Evidence preserves the public deployment boundary',
  )
  check(
    evidence.applicationSnapshot.cleanPublishedRevisionVerified === false,
    'Evidence does not certify an uncommitted source snapshot',
  )
  const plain = await page
    .context()
    .browser()
    .newContext({ javaScriptEnabled: false })
  try {
    const fallback = await plain.newPage()
    await fallback.goto(`${origin}/projects/resolveops`)
    check(
      await fallback
        .getByText('Interactive access in preparation', { exact: true })
        .isVisible(),
      'Pending entry remains readable without JavaScript',
    )
    check(
      await fallback
        .getByRole('link', { name: 'Download verification record (JSON)' })
        .isVisible(),
      'Verification remains available without JavaScript',
    )
  } finally {
    await plain.close()
  }
  check(errors.length === 0, 'No browser runtime errors')
  check(failures.length === 0, 'No failed resources')
  return { checks, errors, failures }
}
