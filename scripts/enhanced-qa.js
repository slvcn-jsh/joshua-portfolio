/* eslint-disable @typescript-eslint/no-unused-expressions */
// Run with the existing local preview: npx playwright-cli run-code --filename=scripts/enhanced-qa.js
async (page) => {
  const widths = [360, 390, 768, 1024, 1440]
  const errors = []
  const results = []
  let accessibilityChecks = 0
  page.on('pageerror', (error) => errors.push(error.message))
  const check = async (label) => {
    const state = await page.evaluate(async () => {
      const scan = await window.axe.run(document, {
        runOnly: {
          type: 'tag',
          values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'],
        },
      })
      return {
        overflow: document.documentElement.scrollWidth > innerWidth,
        violations: scan.violations.map((v) => ({
          id: v.id,
          targets: v.nodes.map((n) => n.target),
        })),
      }
    })
    accessibilityChecks++
    if (state.overflow || state.violations.length)
      throw new Error(JSON.stringify({ label, ...state }))
  }
  for (const width of widths) {
    await page.setViewportSize({ width, height: width < 768 ? 844 : 1000 })
    for (const slug of ['pcosina', 'barion']) {
      await page.goto(`http://127.0.0.1:4173/projects/${slug}`)
      await page.locator('html[data-enhanced]').waitFor()
      await page.addScriptTag({ path: 'node_modules/axe-core/axe.min.js' })
      await page.getByRole('tab', { name: 'Engineering', exact: true }).click()
      await page.locator('.scenario-disclosure > summary').click()
      const failure =
        slug === 'pcosina' ? 'Connection lost' : 'AI service unavailable'
      const normal = slug === 'pcosina' ? 'Connected' : 'Service configured'
      const failureControl = page.getByRole('button', {
        name: failure,
        exact: true,
      })
      await failureControl.focus()
      await page.keyboard.press('Enter')
      await page.waitForFunction(
        (text) =>
          [...document.querySelectorAll('button')].some(
            (el) =>
              el.textContent === text &&
              el.getAttribute('aria-pressed') === 'true',
          ),
        failure,
      )
      if (
        !(await page.locator('.scenario-result').textContent()).includes(
          slug === 'pcosina' ? 'The connection stops.' : 'Keep studying.',
        )
      )
        throw new Error('Incorrect failure explanation')
      if (
        (await page
          .getByText('Illustrative walkthrough', { exact: true })
          .count()) !== 1
      )
        throw new Error('Missing simulation label')
      await check(`${width}/${slug}/failure`)
      if ([390, 1440].includes(width))
        await page
          .locator('.scenario-panel')
          .screenshot({
            path: `output/playwright/${slug}-scenario-${width}.png`,
          })
      await page.getByRole('button', { name: normal, exact: true }).click()
      if (
        (await page
          .getByRole('button', { name: normal, exact: true })
          .getAttribute('aria-pressed')) !== 'true'
      )
        throw new Error('Scenario reset failed')

      await page.getByRole('tab', { name: 'Experience', exact: true }).click()
      if (slug === 'pcosina') {
        const panel = page.locator('.pcosina-preview')
        if (
          (await panel.locator('.exp-captures-disclosure').count()) !== 0 ||
          (await panel.locator('.android-showcase-fallback').count()) !== 0 ||
          (await panel.locator('.project-gallery').count()) !== 0
        )
          throw new Error('PCOSina Experience must not include Saved captures or unavailable fallback')
        const frame = panel.locator('iframe')
        const fullView = panel.getByRole('link', {
          name: 'Open preview in full view (opens in a new tab)',
          exact: true,
        })
        if (await frame.count()) {
          if (
            (await frame.count()) !== 1 ||
            (await frame.getAttribute('src')) !==
              'https://pcosina.joshuasalvacion.dev/?demo=1&embed=1' ||
            !(await frame.getAttribute('title')) ||
            (await frame.getAttribute('loading')) !== 'lazy' ||
            (await fullView.getAttribute('href')) !==
              'https://pcosina.joshuasalvacion.dev/?demo=1'
          )
            throw new Error('Configured PCOSina preview boundary is incorrect')
        } else if (
          (await fullView.count()) !== 0 ||
          (await panel.locator('.exp-try-card').count()) !== 0
        ) {
          throw new Error('Unconfigured PCOSina must expose only the walkthrough')
        }
        await panel.locator('.exp-watch-card > summary').click()
        const video = panel.locator('video')
        await video.waitFor()
        if (
          (await video.count()) !== 1 ||
          (await video.getAttribute('controls')) === null ||
          (await video.getAttribute('preload')) !== 'none' ||
          (await video.getAttribute('autoplay')) !== null ||
          !(await video.getAttribute('aria-label'))
        )
          throw new Error('PCOSina video must be labeled and manually started')
        const overview = panel.getByRole('link', {
          name: 'Read the narration transcript',
          exact: true,
        })
        await overview.focus()
        await page.keyboard.press('Enter')
        await page.waitForURL('**/demos/pcosina/transcript.html')
        if (
          !(await page.locator('main').innerText()).includes(
            'PCOSina project AVP: narration transcript',
          )
        )
          throw new Error('PCOSina narration transcript is missing or mislabeled')
        await page.getByRole('link', { name: 'Back to PCOSina', exact: true }).focus()
        await page.keyboard.press('Enter')
        await page.waitForURL('**/projects/pcosina#product')
        await page.addScriptTag({ path: 'node_modules/axe-core/axe.min.js' })
        await check(`${width}/${slug}/shared-showcase`)
      } else {
        if (
          (await page.locator('.exp-highlight-card, .product-explorer').count()) !== 0 ||
          (await page.locator('.additional-captures, .exp-captures-disclosure').count()) !== 0
        )
          throw new Error('Barion Experience must not include standalone product highlight or additional captures')
        await page.locator('.recording-disclosure > summary').click()
        await check(`${width}/${slug}/recording`)
        await page.locator('.recording-disclosure > summary').click()
      }
      await page.getByRole('tab', { name: 'Overview', exact: true }).click()
      const trigger = page.locator('.case-opening-capture')
      await trigger.focus()
      await page.keyboard.press('Enter')
      await page.getByRole('dialog').waitFor()
      await check(`${width}/${slug}/dialog`)
      await page.keyboard.press('Tab')
      if (
        !(await page
          .locator('dialog[open]')
          .evaluate((el) => el.contains(document.activeElement)))
      )
        throw new Error('Modal focus escaped')
      await page.keyboard.press('Tab')
      await page.keyboard.press('Shift+Tab')
      if (
        !(await page
          .locator('dialog[open]')
          .evaluate((el) => el.contains(document.activeElement)))
      )
        throw new Error('Modal focus wrap failed')
      await page.keyboard.press('Escape')
      await page.locator('dialog[open]').waitFor({ state: 'detached' })
      if (!(await trigger.evaluate((el) => el === document.activeElement)))
        throw new Error('Modal focus not restored')
      await trigger.click()
      await page
        .getByRole('button', { name: 'Close image', exact: true })
        .click()
      await page.locator('dialog[open]').waitFor({ state: 'detached' })
      if (
        (await page.evaluate(() => document.body.style.overflow)) === 'hidden'
      )
        throw new Error('Body scroll remained locked')

      await page.getByRole('tab', { name: 'Engineering', exact: true }).click()
      if (width < 1024) await page.locator('.case-contents-mobile > summary').click()
      await page
        .getByRole('navigation', { name: 'Engineering sections' })
        .getByRole('link', { name: '02 Engineering decisions' })
        .click()
      await page.waitForFunction(
        () =>
          document
            .querySelector('.case-aside a[href="#engineering"]')
            ?.getAttribute('aria-current') === 'location',
      )
      if (
        !(await page
          .getByRole('heading', {
            name: 'Engineering decisions',
            exact: true,
          })
          .evaluate((el) => el === document.activeElement))
      )
        throw new Error('Contents did not move keyboard focus')
      await page.emulateMedia({ reducedMotion: 'reduce' })
      if (
        (await page
          .locator('.scenario-path')
          .first()
          .evaluate((el) => getComputedStyle(el).transitionDuration)) !== '0s'
      )
        throw new Error('Reduced motion failed')
      await page.emulateMedia({ reducedMotion: 'no-preference' })
      const next = await page.locator('.next-project').getAttribute('href')
      if (next !== `/projects/${slug === 'pcosina' ? 'barion' : 'focusloop'}`)
        throw new Error('Project navigation failed')
      results.push({ width, slug, result: 'pass' })
    }
  }
  if (errors.length) throw new Error(JSON.stringify(errors))
  return {
    cases: results.length,
    accessibilityChecks,
    browserErrors: errors,
    results,
  }
}
