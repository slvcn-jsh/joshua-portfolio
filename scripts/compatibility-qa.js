/* eslint-disable @typescript-eslint/no-unused-expressions */
;async (page) => {
  const origin = 'http://127.0.0.1:4173'
  const assert = (condition, message) => {
    if (!condition) throw new Error(message)
  }
  const routes = [
    '/',
    '/projects',
    '/skills',
    '/about',
    '/achievements',
    '/certifications',
    '/resume',
    '/contact',
    ...[
      'pcosina',
      'barion',
      'focusloop',
      'resolveops',
      'procura',
      'freshkeep',
    ].map((slug) => '/projects/' + slug),
  ]
  const errors = []
  let routeStates = 0
  let interactions = 0
  for (const width of [390, 1440]) {
    for (const theme of ['light', 'dark']) {
      const context = await page
        .context()
        .browser()
        .newContext({
          viewport: { width, height: 900 },
          reducedMotion: 'reduce',
        })
      try {
        await context.addInitScript(
          (mode) => localStorage.setItem('portfolio-theme', mode),
          theme,
        )
        const p = await context.newPage()
        p.on('pageerror', (error) => errors.push(error.message))
        p.on('console', (message) => {
          if (message.type() === 'error') errors.push(message.text())
        })
        for (const route of routes) {
          await p.goto(origin + route)
          await p.locator('html[data-enhanced]').waitFor()
          assert(
            (await p.locator('h1').count()) === 1,
            route + ': heading count',
          )
          assert(
            await p.evaluate(
              () => document.documentElement.scrollWidth <= innerWidth,
            ),
            route + ': horizontal overflow',
          )
          assert(
            (await p.locator('html').getAttribute('data-theme')) === theme,
            route + ': incorrect theme',
          )
          routeStates++
        }
        await p.goto(origin)
        await p.locator('html[data-enhanced]').waitFor()
        for (const slug of [
          'pcosina',
          'barion',
          'procura',
          'focusloop',
          'freshkeep',
          'resolveops',
        ]) {
          assert(
            await p.locator('#showcase-' + slug).isVisible(),
            'Home showcase card missing: ' + slug,
          )
        }
        assert(
          (await p.locator('[data-rotating], .showcase-selector').count()) ===
            0,
          'Retired carousel controls remain',
        )
        await p.locator('#showcase-pcosina .quick-explore-trigger').click()
        await p.locator('.quick-explore-dialog[open]').waitFor()
        await p.getByRole('tab', { name: 'Watch', exact: true }).click()
        await p.keyboard.press('Escape')
        assert(
          (await p.locator('.quick-explore-dialog[open]').count()) === 0,
          'Quick explore escape failed',
        )
        const focusloopTrigger = p.locator(
          '#showcase-focusloop .quick-explore-trigger',
        )
        await focusloopTrigger.click()
        await p.locator('.quick-explore-dialog[open]').waitFor()
        await p.getByRole('tab', { name: 'Try', exact: true }).click()
        const focusFrame = p.frameLocator('iframe.quick-explore-frame')
        await focusFrame
          .getByRole('button', { name: 'Create an intention →' })
          .focus()
        await p.keyboard.press('Escape')
        await p
          .locator('.quick-explore-dialog[open]')
          .waitFor({ state: 'detached' })
        assert(
          await focusloopTrigger.evaluate(
            (el) => el === document.activeElement,
          ),
          'Focus did not return after Escape inside FocusLoop iframe',
        )
        await p.goto('http://127.0.0.1:4173/contact')
        await p.locator('html[data-enhanced]').waitFor()
        const launcher = p.getByRole('button', {
          name: 'Send a message',
          exact: true,
        })
        assert((await launcher.count()) === 1, 'Duplicate launcher')
        assert(
          (await p
            .locator('.contact-feedback-action.feedback-trigger')
            .count()) === 1,
          'Feedback not placed on Contact page',
        )
        await launcher.click()
        const message = p.getByRole('textbox', {
          name: 'Your message',
          exact: true,
        })
        await message.fill('Cross-browser test message, intercepted locally.')
        assert(
          (await p
            .getByRole('button', { name: 'Copy message', exact: true })
            .count()) === 0,
          'Copy message returned',
        )
        await p.keyboard.press('Escape')
        await launcher.click()
        assert(
          (await message.inputValue()).includes('intercepted locally'),
          'Draft lost',
        )
        await p.addScriptTag({ path: 'node_modules/axe-core/axe.min.js' })
        const violations = await p.evaluate(async () =>
          (
            await window.axe.run(
              document.querySelector('.feedback-dialog[open]'),
              {
                runOnly: {
                  type: 'tag',
                  values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'],
                },
              },
            )
          ).violations.map((v) => v.id),
        )
        assert(!violations.length, 'Feedback accessibility: ' + violations)
        await p.route('https://formsubmit.co/ajax/**', (route) =>
          route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ success: 'true', message: 'Success' }),
          }),
        )
        await p
          .getByRole('button', { name: 'Send message', exact: true })
          .click()
        await p
          .getByRole('heading', {
            name: 'Thanks for the thought.',
            exact: true,
          })
          .waitFor()
        await p.keyboard.press('Escape')
        assert(
          await launcher.evaluate((el) => el === document.activeElement),
          'Feedback return focus',
        )
        await p.goto(origin + '/projects/pcosina')
        await p.locator('html[data-enhanced]').waitFor()
        const media = await p.locator('.case-opening-media').boundingBox()
        const ownership = await p.locator('.project-brief').boundingBox()
        const maxMediaY = width < 1024 ? 660 : 550
        assert(
          media.y < ownership.y && media.y < maxMediaY,
          `First case evidence is buried (${width}px: media.y=${Math.round(media.y)})`,
        )
        await p.screenshot({
          path: `output/playwright/compatibility-${context.browser().browserType().name()}-${theme}-${width}.png`,
          animations: 'disabled',
        })
        if (width === 1440 && theme === 'light') {
          const rtContext = await p
            .context()
            .browser()
            .newContext({ viewport: { width: 1440, height: 900 } })
          try {
            const rtPage = await rtContext.newPage()
            await rtPage.route('**/assets/QuickExplore-*.js', async (route) => {
              const response = await route.fetch()
              const body = await response.text()
              const match = body.match(
                /export\{([A-Za-z_$][\w$]*) as QuickExplore\};?\s*$/,
              )
              assert(
                match,
                'QuickExplore export missing for compat runtime test',
              )
              const wrapped =
                body.slice(0, match.index) +
                `function CompatWrappedQuickExplore(props){if(!globalThis.__qeRenderRecovered)throw new Error('Controlled runtime render failure');return ${match[1]}(props)}export{CompatWrappedQuickExplore as QuickExplore};`
              await route.fulfill({ response, body: wrapped })
            })
            await rtPage.goto(origin)
            await rtPage.locator('html[data-enhanced]').waitFor()
            const rtTrigger = rtPage.locator(
              '#showcase-barion .quick-explore-trigger',
            )
            await rtTrigger.click()
            const rtDlg = rtPage.locator('.quick-explore-dialog[open]')
            await rtDlg.locator('.qe-recovery-banner[role="alert"]').waitFor()
            await rtDlg.getByRole('button', { name: 'Retry loading' }).click()
            await rtDlg
              .locator('.qe-recovery-banner[role="alert"]')
              .waitFor({ timeout: 2500 })
            await rtPage.evaluate(() => {
              globalThis.__qeRenderRecovered = true
            })
            await rtDlg.getByRole('button', { name: 'Retry loading' }).click()
            await rtDlg
              .getByRole('tab', { name: 'Overview', exact: true })
              .waitFor({ timeout: 2500 })
            await rtPage.keyboard.press('Escape')
            await rtDlg.waitFor({ state: 'detached' })
            assert(
              await rtTrigger.evaluate((el) => el === document.activeElement),
              'Runtime recovery focus return failed in cross-browser check',
            )
          } finally {
            await rtContext.close()
          }
        }
        interactions++
      } finally {
        await context.close()
      }
    }
  }
  assert(!errors.length, 'Browser errors: ' + errors.join('; '))
  return {
    routeStates,
    interactionStates: interactions,
    accessibility: 'feedback in both themes and widths',
    realMailSent: false,
  }
}
