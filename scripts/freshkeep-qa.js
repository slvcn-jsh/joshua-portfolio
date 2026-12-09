/* eslint-disable @typescript-eslint/no-unused-expressions */
;async (page, configuration) => {
  const assert = (
    condition,
    message = 'FreshKeep browser assertion failed',
  ) => {
    if (!condition) throw new Error(message)
  }
  assert.equal = (actual, expected, message) =>
    assert(
      actual === expected,
      message || `Expected ${expected}; received ${actual}`,
    )
  assert.deepEqual = (actual, expected) =>
    assert(
      JSON.stringify(actual) === JSON.stringify(expected),
      JSON.stringify({ actual, expected }),
    )
  const live = process.argv.includes('--live')
  const origin = live
    ? 'https://joshuasalvacion.dev'
    : process.env.FRESHKEEP_PREVIEW_ORIGIN ||
      `http://127.0.0.1:${process.env.PORTFOLIO_PREVIEW_PORT ?? '4173'}`
  const failures = []
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  await page.context().addInitScript(() => {
    window.freshkeepPolicyViolations = []
    document.addEventListener('securitypolicyviolation', (event) =>
      window.freshkeepPolicyViolations.push(event.violatedDirective),
    )
  })
  // Exercise the configured route policies, including the same-origin-only iframe exception.
  if (!live)
    await page.context().route(`${origin}/**`, async (route) => {
      const path = new URL(route.request().url()).pathname
      const response = await route.fetch()
      const headers = { ...response.headers() }
      for (const rule of configuration.headers) {
        const matches =
          rule.source === '/(.*)' ||
          rule.source === path ||
          (rule.source.endsWith('/(.*)') &&
            path.startsWith(rule.source.slice(0, -4)))
        if (matches)
          for (const header of rule.headers)
            headers[header.key.toLowerCase()] = header.value
      }
      await route.fulfill({ response, headers })
    })
  page.on('response', (response) => {
    if (response.status() >= 400) failures.push(response.url())
  })
  const layouts = []
  for (const width of [390, 1070, 1440]) {
    await page.setViewportSize({ width, height: 1000 })
    await page.goto(`${origin}/projects/freshkeep`)
    await page.locator('html[data-enhanced]').waitFor()
    await page.getByRole('tab', { name: 'Experience', exact: true }).click()
    const panel = page.locator('.freshkeep-preview')
    await panel.locator('.exp-embed-disclosure > summary').click()
    await panel.locator('iframe').waitFor()
    await panel.scrollIntoViewIfNeeded()
    assert.equal(await panel.locator('iframe').count(), 1)
    assert.equal(await panel.locator('video').count(), 0)
    // The case-study panel is taller than the window. Bring the actual phone,
    // rather than the whole introduction/video panel, into the outer viewport.
    await panel.locator('iframe').scrollIntoViewIfNeeded()
    assert.equal(await panel.locator('iframe').getAttribute('height'), '800')
    const frame = page.frameLocator('.freshkeep-preview iframe')
    await frame.getByRole('heading', { name: 'A calmer kitchen' }).waitFor()
    await frame.getByRole('button', { name: 'Inventory', exact: true }).click()
    await frame
      .getByRole('button', { name: 'Eggs Fridge 10 pcs 2 batches' })
      .click()
    assert.equal(await frame.locator('.batch-row').count(), 2)
    await frame.getByRole('button', { name: 'Go back' }).click()

    // Signature journey: Demo eggs, 6 pcs, Fridge, unknown date -> consume 2 -> reject 5 -> history -> Cancel/Reset
    await frame.getByRole('button', { name: 'Add food', exact: true }).click()
    await frame.getByLabel('Food name *', { exact: true }).fill('Demo eggs')
    await frame.getByLabel('Quantity *', { exact: true }).fill('6')
    await frame.getByRole('button', { name: 'Save food', exact: true }).click()
    await frame.getByRole('button', { name: /Demo eggs · 6 pcs/ }).click()
    const batchText6 = await frame.locator('#screen').innerText()
    assert(batchText6.includes('6 pcs') && /unknown/i.test(batchText6))
    if (await frame.locator('#feedback button').isVisible()) {
      await frame.locator('#feedback button').click()
    }

    await panel.locator('iframe').scrollIntoViewIfNeeded()
    await frame
      .getByRole('button', { name: 'Adjust quantity', exact: true })
      .click()
    await frame.getByLabel('Amount (pcs)', { exact: true }).fill('2')
    await frame
      .getByRole('button', { name: 'Confirm update', exact: true })
      .click()
    await frame.locator('.quantity').filter({ hasText: '4 pcs' }).waitFor()
    if (await frame.locator('#feedback button').isVisible()) {
      await frame.locator('#feedback button').click()
    }

    await panel.locator('iframe').scrollIntoViewIfNeeded()
    await frame
      .getByRole('button', { name: 'Adjust quantity', exact: true })
      .click()
    await frame.getByLabel('Amount (pcs)', { exact: true }).fill('5')
    await frame
      .getByRole('button', { name: 'Confirm update', exact: true })
      .click()
    await frame
      .getByRole('alert')
      .filter({ hasText: 'Amount cannot exceed current quantity.' })
      .waitFor()
    await frame.getByRole('button', { name: 'Cancel', exact: true }).click()
    await frame.locator('.quantity').filter({ hasText: '4 pcs' }).waitFor()

    await frame.getByRole('button', { name: 'Settings', exact: true }).click()
    await frame
      .getByRole('button', { name: 'Inventory history', exact: true })
      .click()
    const histText = await frame.locator('#screen').innerText()
    assert(
      histText.includes('Demo eggs') &&
        histText.includes('Consumed') &&
        histText.includes('2 pcs'),
    )
    await frame.getByRole('button', { name: 'Inventory', exact: true }).click()
    await frame.getByLabel('Search food', { exact: true }).fill('Demo eggs')
    assert.equal(await frame.locator('.product-row').count(), 1)

    // Cancel Reset preserves Demo eggs
    await frame.getByRole('button', { name: 'Reset', exact: true }).click()
    await frame.getByRole('button', { name: 'Cancel', exact: true }).click()
    await frame.getByRole('button', { name: 'Inventory', exact: true }).click()
    await frame.getByLabel('Search food', { exact: true }).fill('Demo eggs')
    assert.equal(await frame.locator('.product-row').count(), 1)

    // In-preview Reset samples clears Demo eggs
    await frame.getByRole('button', { name: 'Reset', exact: true }).click()
    await frame
      .getByRole('button', { name: 'Reset samples', exact: true })
      .click()
    await frame.getByRole('heading', { name: 'A calmer kitchen' }).waitFor()
    await frame.getByRole('button', { name: 'Inventory', exact: true }).click()
    assert.equal(
      await frame.getByRole('button', { name: /Demo eggs/ }).count(),
      0,
    )

    // Parent Reset preview remounts clean sample inventory and announces status
    await frame.getByRole('button', { name: 'Add food', exact: true }).click()
    await frame
      .getByLabel('Food name *', { exact: true })
      .fill('ParentResetCheck')
    await frame.getByLabel('Quantity *', { exact: true }).fill('3')
    await frame.getByRole('button', { name: 'Save food', exact: true }).click()
    await frame.getByRole('button', { name: /ParentResetCheck/ }).waitFor()
    await panel.getByRole('button', { name: 'Reset preview' }).click()
    await panel
      .locator('[role="status"]')
      .filter({ hasText: 'FreshKeep preview reset to sample state.' })
      .waitFor({ state: 'attached' })
    await frame.getByRole('heading', { name: 'A calmer kitchen' }).waitFor()
    await frame.getByRole('button', { name: 'Inventory', exact: true }).click()
    assert.equal(
      await frame.getByRole('button', { name: /ParentResetCheck/ }).count(),
      0,
    )

    // Escape closes inner add-food dialog inside iframe
    await frame
      .getByRole('button', { name: 'Add food', exact: true })
      .first()
      .click()
    await page.keyboard.press('Escape')
    assert.equal(await frame.locator('dialog[open]').count(), 0)
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > innerWidth,
    )
    assert.equal(overflow, false, `Overflow at ${width}`)
    const frameOverflow = await frame
      .locator('html')
      .evaluate((el) => el.scrollWidth > innerWidth)
    assert.equal(frameOverflow, false, `Iframe overflow at ${width}`)
    assert.deepEqual(
      await page.evaluate(() => window.freshkeepPolicyViolations),
      [],
    )
    assert.deepEqual(
      await frame
        .locator('html')
        .evaluate(() => window.freshkeepPolicyViolations),
      [],
    )
    await panel.screenshot({ path: `output/playwright/freshkeep-${width}.png` })
    layouts.push({
      width,
      iframe: 'loaded under same-origin policy',
      entryUseHistorySearchReset: 'passed',
      overflow: false,
    })
  }
  await page.locator('.freshkeep-preview .exp-watch-card > summary').click()
  const video = page.locator('.freshkeep-preview video')
  await video.waitFor()
  await video.scrollIntoViewIfNeeded()
  await video.evaluate(async (element) => {
    await element.play()
  })
  await page.waitForFunction(
    () => document.querySelector('.freshkeep-preview video').currentTime > 0.1,
  )
  const media = await video.evaluate(async (element) => {
    element.pause()
    element.textTracks[0].mode = 'hidden'
    return { duration: element.duration, readyState: element.readyState }
  })
  assert.equal(media.duration, 72)
  await page.waitForFunction(
    () =>
      document.querySelector('.freshkeep-preview video').textTracks[0].cues
        ?.length === 8,
  )
  assert.equal(
    (
      await page.request.get(`${origin}/demos/freshkeep/transcript.html`)
    ).status(),
    200,
  )
  for (const path of ['/demos/freshkeep/demo', '/demos/freshkeep/demo.html']) {
    const headers = await page.evaluate(async (path) => {
      const response = await fetch(path)
      return Object.fromEntries(response.headers)
    }, path)
    assert.equal(headers['x-frame-options'], 'SAMEORIGIN')
    const policy = headers['content-security-policy']
    assert(policy.includes("frame-ancestors 'self'"))
  }
  const projectFramePolicy = await page.evaluate(async () =>
    (await fetch('/projects')).headers.get('x-frame-options'),
  )
  assert.equal(projectFramePolicy, 'DENY')

  // FreshKeep-specific Quick Explore: Overview provenance, Watch caption recovery, and Try >12s timeout recovery
  const recoveryCtx = await page
    .context()
    .browser()
    .newContext({ viewport: { width: 1440, height: 900 } })
  try {
    const rp = await recoveryCtx.newPage()
    let failVtt = true
    let holdDemo = true
    let releaseDemo = null
    await rp.route('**/demos/freshkeep/media/walkthrough.vtt', (route) => {
      if (failVtt) return route.fulfill({ status: 500, body: 'VTT fault' })
      return route.continue()
    })
    await rp.route('**/demos/freshkeep/demo.html', async (route) => {
      if (holdDemo) {
        await new Promise((resolve) => {
          releaseDemo = () => resolve()
        })
        return route.abort()
      }
      return route.continue()
    })
    await rp.goto(`${origin}/projects`)
    await rp.locator('html[data-enhanced]').waitFor()
    const fkTrigger = rp
      .locator('.collection-card.freshkeep')
      .getByRole('button', { name: /Quick explore FreshKeep/i })
    await fkTrigger.click()
    const dlg = rp.locator('dialog.quick-explore-dialog[open]')
    await dlg.waitFor()
    await dlg.locator('.qe-provenance').waitFor()
    const ovText = await dlg.innerText()
    assert(
      ovText.includes('Room') &&
        ovText.includes('memory') &&
        ovText.includes('Unavailable / not separately verified'),
      'FreshKeep Quick Explore Overview missing native-vs-browser provenance',
    )

    // Watch tab: VTT failure -> Retry captions recovers 8 cues
    await dlg.getByRole('tab', { name: 'Watch', exact: true }).click()
    await dlg.locator('video').evaluate((v) => {
      v.muted = true
      v.play().catch(() => {})
    })
    await dlg
      .getByRole('button', { name: /Retry captions/i })
      .waitFor({ state: 'visible' })
    failVtt = false
    await dlg.getByRole('button', { name: /Retry captions/i }).click()
    await rp.waitForFunction(() => {
      const v = document.querySelector(
        'dialog.quick-explore-dialog[open] video',
      )
      const t = v?.textTracks?.[0]
      return Boolean(t?.cues && t.cues.length === 8)
    })

    // Try tab: held >12s demo.html -> timeout banner -> Retry recovers loaded iframe + full view link
    await dlg.getByRole('tab', { name: 'Try', exact: true }).click()
    await dlg
      .locator('.qe-embed-toolbar')
      .getByText(/taking longer than expected/i)
      .waitFor({ timeout: 16000 })
    holdDemo = false
    releaseDemo?.()
    await dlg.getByRole('button', { name: 'Retry', exact: true }).click()
    await dlg
      .locator('.qe-embed-toolbar')
      .getByText('Preview frame loaded')
      .waitFor()
    const fullLink = dlg.locator('a[href="/demos/freshkeep/demo.html"]')
    assert.equal(await fullLink.getAttribute('target'), '_blank')
    assert(((await fullLink.getAttribute('rel')) ?? '').includes('noopener'))

    await rp.keyboard.press('Escape')
    await dlg.waitFor({ state: 'detached' })
    assert(
      await fkTrigger.evaluate((el) => el === document.activeElement),
      'Quick Explore Escape did not restore trigger focus',
    )
  } finally {
    await recoveryCtx.close()
  }

  assert.deepEqual(failures, [])
  assert.deepEqual(errors, [])
  return {
    layouts,
    media,
    captions: 8,
    resourceFailures: failures,
    consoleErrors: errors,
  }
}
