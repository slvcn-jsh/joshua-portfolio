/* eslint-disable @typescript-eslint/no-unused-expressions */
;async (page) => {
  const live = process.argv.includes('--live')
  const origin = live
    ? 'https://joshuasalvacion.dev'
    : `http://127.0.0.1:${process.env.PORTFOLIO_PREVIEW_PORT ?? '4173'}`
  const demo = 'https://resolveops-2vpc.onrender.com'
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
  async function verifyDemoLink(link, label) {
    await link.waitFor({ state: 'visible' })
    const attributes = await link.evaluate((element) => ({
      href: element.getAttribute('href'),
      target: element.getAttribute('target'),
      rel: element.getAttribute('rel')?.split(/\s+/) ?? [],
      text: element.textContent?.trim() ?? '',
    }))
    check(
      attributes.href === demo &&
        attributes.target === '_blank' &&
        attributes.rel.includes('noopener') &&
        attributes.rel.includes('noreferrer') &&
        attributes.text.includes('opens in a new tab'),
      label,
    )
  }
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
        .getByText('Interactive application · Fictional data', { exact: true })
        .isVisible(),
      `Live application status at ${width}px`,
    )
    await verifyDemoLink(
      page.locator(`.case-actions a[href="${demo}"]`),
      `Header live demo link at ${width}px`,
    )
    await verifyDemoLink(
      page.getByRole('link', { name: /^Try ResolveOps/ }),
      `Dedicated Try ResolveOps link at ${width}px`,
    )
    check(
      await page
        .getByText(
          'Free hosting can sleep between visits, so the first opening may take longer.',
        )
        .isVisible(),
      `Sleep expectation disclosed at ${width}px`,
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
      evidence.publicDemo.url === demo &&
      evidence.publicDemo.status === 'live',
    'Evidence records the live public demo URL',
  )
  check(
    evidence.applicationSnapshot.cleanPublishedRevisionVerified === true &&
      evidence.applicationSnapshot.shortRevision === 'a52efee',
    'Evidence records the verified published revision',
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
        .getByText('Interactive application · Fictional data', { exact: true })
        .isVisible(),
      'Live status remains readable without JavaScript',
    )
    await verifyDemoLink(
      fallback.getByRole('link', { name: /^Try ResolveOps/ }),
      'Try ResolveOps link works without JavaScript',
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
