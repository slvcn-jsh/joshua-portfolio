/* eslint-disable @typescript-eslint/no-unused-expressions */
;async (page, configuration) => {
  const live = process.argv.includes('--live')
  const origin = live
    ? 'https://joshuasalvacion.dev'
    : `http://127.0.0.1:${process.env.PORTFOLIO_PREVIEW_PORT ?? '4173'}`
  const demo = 'https://barion-lemon.vercel.app'
  const checks = []
  const errors = []
  const failures = []
  let phase = 'case-study'

  const check = (condition, label) => {
    if (!condition) throw new Error(label)
    checks.push(label)
  }

  page.on('pageerror', (error) =>
    errors.push({ phase, message: error.message }),
  )
  page.on('response', (response) => {
    if (response.status() >= 400)
      failures.push({ status: response.status(), url: response.url() })
  })

  await page.context().addInitScript(() => {
    window.barionPolicyViolations = []
    document.addEventListener('securitypolicyviolation', (event) => {
      window.barionPolicyViolations.push(event.violatedDirective)
    })
  })

  if (!live && configuration?.headers) {
    await page.context().route(`${origin}/**`, async (route) => {
      const response = await route.fetch()
      const path = new URL(route.request().url()).pathname
      const headers = { ...response.headers() }
      for (const rule of configuration.headers) {
        if (
          rule.source === '/(.*)' ||
          rule.source === path ||
          (rule.source.endsWith('/(.*)') &&
            path.startsWith(rule.source.slice(0, -4)))
        ) {
          for (const header of rule.headers)
            headers[header.key.toLowerCase()] = header.value
        }
      }
      await route.fulfill({ response, headers })
    })
  }

  const noOverflow = () =>
    page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)

  async function verifyLink(link, label) {
    await link.waitFor({ state: 'visible' })
    const attributes = await link.evaluate((element) => ({
      href: element.getAttribute('href'),
      target: element.getAttribute('target'),
      rel: element.getAttribute('rel')?.split(/\s+/) ?? [],
      name: element.textContent?.trim(),
    }))
    check(
      attributes.href === demo &&
        attributes.target === '_blank' &&
        attributes.rel.includes('noopener') &&
        attributes.rel.includes('noreferrer') &&
        /demo/i.test(attributes.name),
      label,
    )
  }

  async function runAxe(width, dark, label) {
    // Run axe-core in an isolated context without script-src 'self' route interception
    // so injecting axe.min.js is not blocked by the local CSP simulation.
    const axeContext = await page
      .context()
      .browser()
      .newContext({
        viewport: { width, height: 1000 },
        colorScheme: dark ? 'dark' : 'light',
      })
    try {
      const axePage = await axeContext.newPage()
      await axePage.goto(`${origin}/projects/barion`)
      await axePage.locator('html[data-enhanced]').waitFor()
      if (dark) await axePage.locator('html[data-theme="dark"]').waitFor()
      await axePage.locator('.recording-disclosure > summary').click()
      await axePage.addScriptTag({ path: 'node_modules/axe-core/axe.min.js' })
      const violations = await axePage.evaluate(async () =>
        (
          await window.axe.run(document, {
            runOnly: {
              type: 'tag',
              values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'],
            },
          })
        ).violations.map((v) => v.id),
      )
      check(
        violations.length === 0,
        `${label}: axe violations ${JSON.stringify(violations)}`,
      )
    } finally {
      await axeContext.close()
    }
  }

  for (const width of [390, 1440]) {
    phase = `case-study-${width}`
    await page.setViewportSize({ width, height: 1000 })
    await page.goto(`${origin}/projects/barion`)
    await page.locator('html[data-enhanced]').waitFor()
    await page.getByRole('heading', { name: 'Barion', exact: true }).waitFor()
    await page.evaluate(() => document.fonts.ready)

    await verifyLink(
      page.locator(`.case-actions a[href="${demo}"]`),
      `Hero live demo link valid at ${width}px`,
    )
    await page
      .getByRole('heading', {
        name: 'Try Barion in your browser',
        exact: true,
      })
      .waitFor()
    await verifyLink(
      page.locator('.barion-showcase').getByRole('link', {
        name: /^Try live demo/,
      }),
      `Showcase live demo link valid at ${width}px`,
    )

    const mainText = (await page.locator('main').innerText()).toLowerCase()
    check(
      mainText.includes('isolated browser opfs sqlite') &&
        mainText.includes('no signup') &&
        mainText.includes('optional sign-in'),
      `Visitor storage and AI boundary clear at ${width}px`,
    )

    const showcase = page.locator('.barion-showcase')
    await showcase.scrollIntoViewIfNeeded()
    await showcase.screenshot({
      path: `output/playwright/barion-showcase-${width}.png`,
    })

    check((await page.locator('video').count()) === 0, `AVP lazy at ${width}px`)
    const summary = page.locator('.recording-disclosure > summary')
    await summary.click()
    const video = page.locator('video')
    await video.waitFor({ state: 'visible' })
    check(
      (await video.getAttribute('preload')) === 'none' &&
        (await video.getAttribute('autoplay')) === null &&
        (await video.locator('track[kind="captions"]').count()) === 1,
      `AVP opt-in + captions present at ${width}px`,
    )
    await video.evaluate(async (el) => {
      await el.play()
    })
    await page.waitForFunction(
      () => document.querySelector('video').currentTime > 0.2,
    )
    await summary.click()
    await page.waitForFunction(() => document.querySelector('video').paused)

    check(await noOverflow(), `No horizontal overflow at ${width}px`)
    await runAxe(width, false, `Light mode Barion showcase ${width}px`)

    const violations = await page.evaluate(() => window.barionPolicyViolations)
    check(
      violations.length === 0,
      `Zero CSP violations on case study at ${width}px: ${JSON.stringify(violations)}`,
    )
  }

  phase = 'dark-mode'
  await runAxe(1440, true, 'Dark mode Barion showcase')

  phase = 'transcript'
  await page.goto(`${origin}/demos/barion/transcript.html`)
  await page
    .getByRole('heading', { name: 'Barion live web walkthrough', exact: true })
    .waitFor()
  check(
    (await page.locator('a[href="/projects/barion#product"]').count()) === 1,
    'Transcript back-link to Barion product section present',
  )
  check(
    (await page.evaluate(() => window.barionPolicyViolations)).length === 0,
    'Transcript loads with zero CSP violations',
  )

  phase = 'index-and-collection'
  await page.goto(`${origin}/`)
  await page.getByRole('button', { name: 'Barion', exact: true }).click()
  await verifyLink(
    page.locator(`#showcase-barion a[href="${demo}"]`),
    'Homepage showcase links to live Barion demo',
  )
  await page.goto(`${origin}/projects`)
  await verifyLink(
    page.locator(`.collection-card.barion a[href="${demo}"]`),
    'Projects collection links to live Barion demo',
  )

  check(errors.length === 0, `Page errors: ${JSON.stringify(errors)}`)
  check(failures.length === 0, `HTTP failures: ${JSON.stringify(failures)}`)

  return {
    origin,
    demo,
    checksPassed: checks.length,
    cspViolations: 0,
    errors: 0,
  }
}
