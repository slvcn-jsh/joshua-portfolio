/* eslint-disable @typescript-eslint/no-unused-expressions */
;async (page) => {
  const live = process.argv.includes('--live')
  const origin = live
    ? 'https://joshuasalvacion.dev'
    : `http://127.0.0.1:${process.env.PORTFOLIO_PREVIEW_PORT ?? '4173'}`
  const demo = 'https://procura-mauve.vercel.app'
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
    window.procuraPolicyViolations = []
    document.addEventListener('securitypolicyviolation', (event) => {
      window.procuraPolicyViolations.push(event.violatedDirective)
    })
  })
  const policy =
    "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self' https://formsubmit.co; object-src 'none'; base-uri 'self'; form-action https://formsubmit.co; frame-ancestors 'none'"
  // Local previews model the existing host CSP. Live checks use production
  // responses unchanged; neither path logs in or writes to the Procura app.
  if (!live)
    await page.context().route(`${origin}/**`, async (route) => {
      const response = await route.fetch()
      await route.fulfill({
        response,
        headers: { ...response.headers(), 'content-security-policy': policy },
      })
    })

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
  async function verifyCase(width) {
    await page.setViewportSize({ width, height: 1000 })
    await page.goto(`${origin}/projects/procura`)
    await page.getByRole('heading', { name: 'Procura', exact: true }).waitFor()
    await page.evaluate(() => document.fonts.ready)
    const introduction = page.locator('.case-actions')
    await verifyLink(
      introduction.locator(`a[href="${demo}"]`),
      `Case-study demo link preserves the verified external destination and new-tab safety at ${width}px`,
    )
    await page
      .getByRole('heading', {
        name: 'Try the procurement workflow',
        exact: true,
      })
      .waitFor()
    await verifyLink(
      page.getByRole('link', { name: /^Try live demo/ }),
      `Visitor walkthrough exposes an accessible launch action at ${width}px`,
    )
    const text = (await page.locator('main').innerText()).toLowerCase()
    check(
      /no signup|no sign-up|no registration/.test(text) &&
        /password entry/.test(text) &&
        /shared/.test(text) &&
        /fictional|synthetic/.test(text),
      `Case study explains credential-free access and the shared fictional-data boundary at ${width}px`,
    )
    check(
      ['receiving', 'inventory', 'audit', 'report'].every((word) =>
        text.includes(word),
      ) &&
        !/not a completed receiving|receiving and inventory are outside|suppliers, orders, receiving, the inventory ledger and full reporting need persisted implementation/i.test(
          text,
        ),
      `Current persisted workflow replaces obsolete request-only implementation claims at ${width}px`,
    )
    check(
      (await page
        .locator('a[href*="github.com/slvcn-jsh/procura" i]')
        .count()) === 0 &&
        /repository (?:is |remains )?private|private source/.test(text),
      `Private source boundaries remain visible and no private repository link is exposed at ${width}px`,
    )
    const gallery = page.locator('.project-gallery')
    await gallery.scrollIntoViewIfNeeded()
    const captures = gallery.locator('img')
    check(
      (await captures.count()) === 2,
      `Two reviewed Procura captures are available at ${width}px`,
    )
    for (const image of await captures.all()) {
      await image.scrollIntoViewIfNeeded()
      const state = await image.evaluate(async (element) => {
        await element.decode()
        return {
          source: element.getAttribute('src'),
          alt: element.getAttribute('alt'),
          width: element.naturalWidth,
          height: element.naturalHeight,
          declaredWidth: Number(element.getAttribute('width')),
          declaredHeight: Number(element.getAttribute('height')),
        }
      })
      check(
        [
          '/images/projects/procura-workspace.webp',
          '/images/projects/procura-demo-mobile.webp',
        ].includes(state.source) &&
          Boolean(state.alt) &&
          state.width > 0 &&
          state.height > 0 &&
          state.width === state.declaredWidth &&
          state.height === state.declaredHeight,
        `Reviewed ${state.source} loads with descriptive text and correct intrinsic dimensions at ${width}px`,
      )
    }
    check(
      await noOverflow(),
      `Procura case study has no page-level horizontal overflow at ${width}px`,
    )
  }
  try {
    for (const width of [320, 390, 768, 1440]) await verifyCase(width)

    phase = 'image-viewer'
    const imageLink = page.locator('.project-gallery .gallery-capture').first()
    await imageLink.click()
    await page
      .getByRole('dialog', { name: 'Procura capture 1', exact: true })
      .waitFor()
    await page.keyboard.press('Escape')
    await page
      .getByRole('dialog', { name: 'Procura capture 1', exact: true })
      .waitFor({ state: 'hidden' })
    check(
      await imageLink.evaluate((element) => element === document.activeElement),
      'Enlarged capture closes with Escape and restores its trigger focus',
    )

    const launch = page.getByRole('link', { name: /^Try live demo/ })
    await launch.focus()
    await page.keyboard.press('Shift+Tab')
    await page.keyboard.press('Tab')
    check(
      await launch.evaluate((element) => element === document.activeElement),
      'The demo launch action participates in native keyboard navigation',
    )

    phase = 'verification-record'
    const response = await page.request.get(
      `${origin}/evidence/procura-verification.json`,
    )
    check(
      response.status() === 200,
      'A sanitized public verification record is downloadable',
    )
    const record = await response.json()
    const values = []
    const collect = (value) => {
      if (value && typeof value === 'object')
        Object.values(value).forEach(collect)
      else values.push(value)
    }
    collect(record)
    check(
      [168, 245, 27].every((value) => values.includes(value)) &&
        values.some(
          (value) => typeof value === 'string' && value.includes('2026-12-05'),
        ),
      'Verification counts are attributed to the December5 application checks, not invented new executions',
    )
    check(
      !/passwordHash|DATABASE_URL|procura_session|postgresql:\/\/|C:\\\\Users/i.test(
        JSON.stringify(record),
      ),
      'Public verification evidence contains no credentials, session material or local filesystem paths',
    )

    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: 1000 })
      phase = 'project-collection'
      await page.goto(`${origin}/projects`)
      const card = page.locator('.collection-card.procura')
      await verifyLink(
        card.locator(`a[href="${demo}"]`),
        `Procura project card offers the live demo at ${width}px`,
      )
      check(
        await noOverflow(),
        `Project collection remains within the ${width}px viewport`,
      )

      phase = 'home-carousel'
      await page.goto(origin)
      await page.locator('html[data-enhanced]').waitFor()
      await page
        .getByRole('group', { name: 'Choose a project', exact: true })
        .getByRole('button', { name: 'Procura', exact: true })
        .click()
      const slide = page.locator('#showcase-procura')
      await verifyLink(
        slide.locator(`a[href="${demo}"]`),
        `The selected Procura home slide offers the live demo at ${width}px`,
      )
      check(
        await noOverflow(),
        `The Procura home slide remains within the ${width}px viewport`,
      )
    }

    // Validate actual new-tab behavior without making CI depend on another app.
    // Live mode never intercepts production and leaves remote-app health to the
    // explicit Procura release smoke rather than authenticating from this suite.
    if (!live) {
      phase = 'new-tab-launch'
      await page.context().route(`${demo}/**`, (route) =>
        route.fulfill({
          contentType: 'text/html',
          body: '<!doctype html><html lang="en"><title>Procura destination check</title><body><h1>Procura demo destination</h1></body></html>',
        }),
      )
      const [popup] = await Promise.all([
        page.waitForEvent('popup'),
        page
          .locator('#showcase-procura')
          .getByRole('link', { name: /^Live demo/ })
          .click(),
      ])
      try {
        await popup
          .getByRole('heading', { name: 'Procura demo destination' })
          .waitFor()
        check(
          new URL(popup.url()).origin === demo,
          'The live-demo action opens the verified app origin in a new tab (controlled destination response)',
        )
        check(
          await popup.evaluate(() => window.opener === null),
          'The external demo cannot access its portfolio opener',
        )
      } finally {
        await popup.close()
      }
    }
    check(
      (await page.evaluate(() => window.procuraPolicyViolations)).length === 0,
      'Procura integration requires no CSP exceptions or embedded frame',
    )
    check(
      errors.length === 0 && failures.length === 0,
      'Portfolio integration has no uncaught page errors or failed resources',
    )
    return {
      assertions: checks.length,
      checks,
      caseViewports: [320, 390, 768, 1440],
      collectionAndHomeViewports: [390, 1440],
      externalDemo: demo,
      policy: live
        ? 'Actual public responses; no interception or remote authentication'
        : 'Existing host CSP; popup destination response controlled only in local checks',
      errors: 0,
      failedResources: 0,
    }
  } catch (error) {
    await page
      .screenshot({
        path: `output/playwright/${live ? 'live-' : ''}procura-failure.png`,
        fullPage: true,
      })
      .catch(() => {})
    throw new Error(`Procura ${phase}: ${error.message}`, { cause: error })
  }
}
