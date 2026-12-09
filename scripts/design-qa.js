/* eslint-disable @typescript-eslint/no-unused-expressions */
;async (page) => {
  const origin = 'http://127.0.0.1:4173'
  const names = [
    'PCOSina',
    'Barion',
    'FocusLoop',
    'ResolveOps',
    'Procura',
    'FreshKeep',
  ]
  const slugs = [
    'pcosina',
    'barion',
    'focusloop',
    'resolveops',
    'procura',
    'freshkeep',
  ]
  const routes = [
    '/',
    '/projects',
    ...slugs.map((s) => '/projects/' + s),
    '/skills',
    '/about',
    '/achievements',
    '/certifications',
    '/resume',
    '/contact',
    '/not-a-page',
  ]
  const widths = [360, 390, 768, 1024, 1440]
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error' && /hydration|React error/i.test(msg.text()))
      errors.push(msg.text())
  })
  async function accessible(label) {
    await page.addScriptTag({ path: 'node_modules/axe-core/axe.min.js' })
    const violations = await page.evaluate(async () =>
      (
        await window.axe.run(document, {
          runOnly: {
            type: 'tag',
            values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'],
          },
        })
      ).violations.map((v) => ({
        id: v.id,
        nodes: v.nodes.map((n) => ({
          target: n.target,
          summary: n.failureSummary,
        })),
      })),
    )
    if (violations.length)
      throw new Error(label + ': ' + JSON.stringify(violations))
    if (
      await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth,
      )
    )
      throw new Error(label + ': horizontal overflow')
  }
  await page.emulateMedia({ colorScheme: 'dark' })
  let darkPages = 0
  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 })
    for (const route of routes) {
      await page.goto(origin + route)
      await page.locator('html[data-enhanced][data-theme="dark"]').waitFor()
      await accessible('dark ' + width + route)
      darkPages++
    }
  }
  let slides = 0
  let dialogs = 0
  for (const theme of ['light', 'dark']) {
    for (const width of widths) {
      await page.setViewportSize({ width, height: 900 })
      await page.goto(origin)
      await page.evaluate(
        (detail) =>
          window.dispatchEvent(
            new CustomEvent('portfolio-theme-change', { detail }),
          ),
        theme,
      )
      for (const slug of slugs) {
        const card = page.locator('#showcase-' + slug)
        if (!(await card.isVisible()))
          throw new Error('Static showcase card hidden: ' + slug)
        const captures = card.locator('.showcase-capture img')
        if ((await captures.count()) > 0) {
          await captures.first().evaluate((img) => img.decode())
        }
        slides++
      }
      await accessible(theme + ' static home ' + width)
      if (width === 390 || width === 1440) {
        await page.locator('.showcase').screenshot({
          path: `output/playwright/showcase-${theme}-all-${width}.png`,
        })
        await page.screenshot({
          path: `output/playwright/home-${theme}-${width}.png`,
          fullPage: true,
        })
        await page.goto(origin + '/projects/pcosina')
        const trigger = page.locator('.case-opening-capture').first()
        await trigger.focus()
        await page.keyboard.press('Enter')
        await page.locator('dialog[open] img').evaluate((img) => img.decode())
        await accessible(theme + ' image dialog pcosina')
        await page.keyboard.press('Escape')
        if (!(await trigger.evaluate((el) => el === document.activeElement)))
          throw new Error('Showcase image focus return: pcosina')
        dialogs++
        await page.goto(origin)
        await page.evaluate(
          (detail) =>
            window.dispatchEvent(
              new CustomEvent('portfolio-theme-change', { detail }),
            ),
          theme,
        )
      }
    }
  }
  await page.emulateMedia({ reducedMotion: 'reduce' })
  if (
    (await page
      .locator('.showcase-capture')
      .first()
      .evaluate((el) => getComputedStyle(el).transitionDuration)) !== '0s'
  )
    throw new Error('Reduced motion ignored')
  await page.evaluate(() =>
    window.dispatchEvent(
      new CustomEvent('portfolio-theme-change', { detail: 'light' }),
    ),
  )
  await page.goto(origin + '/skills')
  if ((await page.locator('html').getAttribute('data-theme')) !== 'light')
    throw new Error('Theme not persisted across pages')
  const second = await page.context().newPage()
  await second.goto(origin + '/about')
  await page.evaluate(() =>
    window.dispatchEvent(
      new CustomEvent('portfolio-theme-change', { detail: 'dark' }),
    ),
  )
  await second.locator('html[data-theme="dark"]').waitFor()
  await second.close()
  await page.evaluate(() =>
    window.dispatchEvent(
      new CustomEvent('portfolio-theme-change', { detail: 'system' }),
    ),
  )
  await page.emulateMedia({ colorScheme: 'light' })
  await page.locator('html[data-theme="light"]').waitFor()
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.locator('html[data-theme="dark"]').waitFor()
  // Existing dark dialogs and interactive case states must remain readable too.
  for (const [route, selector] of [
    ['/certifications', '.certificate-image-link'],
    ['/achievements', '.event-image-link'],
    ['/projects/pcosina', '.case-opening-capture'],
    ['/projects/procura', '.case-opening-capture'],
  ]) {
    await page.goto(origin + route)
    await page.locator(selector).first().click()
    await accessible('dark existing dialog ' + route)
    await page.keyboard.press('Escape')
  }
  for (const slug of ['pcosina', 'barion']) {
    await page.goto(origin + '/projects/' + slug + '#walkthrough')
    await page
      .getByRole('button', {
        name: slug === 'pcosina' ? 'Connection lost' : 'AI service unavailable',
        exact: true,
      })
      .click()
    await accessible('dark interrupted scenario ' + slug)
  }
  const blocked = await page
    .context()
    .browser()
    .newContext({ colorScheme: 'dark' })
  try {
    await blocked.addInitScript(() => {
      Object.defineProperty(Storage.prototype, 'getItem', {
        value() {
          throw new Error('Blocked')
        },
      })
      Object.defineProperty(Storage.prototype, 'setItem', {
        value() {
          throw new Error('Blocked')
        },
      })
    })
    const p = await blocked.newPage()
    await p.goto(origin)
    await p.locator('html[data-theme="dark"]').waitFor()
    await p.evaluate(() =>
      window.dispatchEvent(
        new CustomEvent('portfolio-theme-change', { detail: 'light' }),
      ),
    )
    await p.locator('html[data-theme="light"]').waitFor()
  } finally {
    await blocked.close()
  }
  const beforeHydration = await page
    .context()
    .browser()
    .newContext({ colorScheme: 'dark' })
  try {
    const p = await beforeHydration.newPage()
    await p.route('**/assets/*.js', (route) => route.abort())
    await p.goto(origin)
    if ((await p.locator('html').getAttribute('data-theme')) !== 'dark')
      throw new Error('Theme depends on hydration')
    if (
      (await p
        .locator('body')
        .evaluate((el) => getComputedStyle(el).backgroundColor)) !==
      'rgb(20, 23, 28)'
    )
      throw new Error('Pre-hydration background flash')
  } finally {
    await beforeHydration.close()
  }
  const plain = await page
    .context()
    .browser()
    .newContext({
      javaScriptEnabled: false,
      colorScheme: 'dark',
      viewport: { width: 390, height: 844 },
    })
  try {
    const p = await plain.newPage()
    await p.goto(origin)
    for (const name of names)
      if (!(await p.getByRole('heading', { name, exact: true }).isVisible()))
        throw new Error('No-JS project missing')
    if (
      (await p.locator('.theme-control').first().isVisible()) ||
      (await p.locator('.showcase-selector').isVisible())
    )
      throw new Error('Inactive controls visible without JS')
    if (
      (await p
        .locator('body')
        .evaluate((el) => getComputedStyle(el).backgroundColor)) !==
      'rgb(20, 23, 28)'
    )
      throw new Error('No-JS system theme')
  } finally {
    await plain.close()
  }
  if (errors.length) throw new Error(JSON.stringify(errors))
  return {
    darkPages,
    showcaseStates: slides,
    showcaseDialogs: dialogs,
    themePersistence: 'pass',
    crossTab: 'pass',
    systemUpdates: 'pass',
    noStorage: 'pass',
    preHydrationTheme: 'pass',
    noJavaScript: 'pass',
    reducedMotion: 'pass',
    errors,
  }
}
