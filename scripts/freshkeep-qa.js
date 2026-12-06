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
    const panel = page.locator('.freshkeep-preview')
    await panel.scrollIntoViewIfNeeded()
    assert.equal(await panel.locator('iframe').count(), 1)
    assert.equal(await panel.locator('video').count(), 1)
    // The case-study panel is taller than the window. Bring the actual phone,
    // rather than the whole introduction/video panel, into the outer viewport.
    await panel.locator('iframe').scrollIntoViewIfNeeded()
    const frame = page.frameLocator('.freshkeep-preview iframe')
    await frame.getByRole('heading', { name: 'A calmer kitchen' }).waitFor()
    await frame.getByRole('button', { name: 'Inventory', exact: true }).click()
    await frame
      .getByRole('button', { name: 'Eggs Fridge 10 pcs 2 batches' })
      .click()
    assert.equal(await frame.locator('.batch-row').count(), 2)
    await frame.getByRole('button', { name: 'Go back' }).click()
    await frame.getByRole('button', { name: 'Add food', exact: true }).click()
    await frame
      .getByLabel('Food name *', { exact: true })
      .fill('Portfolio tomatoes')
    await frame.getByLabel('Quantity *', { exact: true }).fill('6')
    await frame.getByRole('button', { name: 'Save food', exact: true }).click()
    await frame
      .getByRole('button', { name: /Portfolio tomatoes · 6 pcs/ })
      .click()
    await frame
      .getByRole('button', { name: 'Adjust quantity', exact: true })
      .click()
    await frame.getByLabel('Amount (pcs)', { exact: true }).fill('7')
    await frame
      .getByRole('button', { name: 'Confirm update', exact: true })
      .click()
    await frame
      .getByRole('alert')
      .filter({ hasText: 'Amount cannot exceed current quantity.' })
      .waitFor()
    await frame.getByLabel('Amount (pcs)', { exact: true }).fill('2')
    await frame
      .getByRole('button', { name: 'Confirm update', exact: true })
      .click()
    await frame.locator('.quantity').filter({ hasText: '4 pcs' }).waitFor()
    await frame.getByRole('button', { name: 'Settings', exact: true }).click()
    await frame
      .getByRole('button', { name: 'Inventory history', exact: true })
      .click()
    assert((await frame.locator('#screen').innerText()).includes('Consumed'))
    await frame.getByRole('button', { name: 'Inventory', exact: true }).click()
    await frame
      .getByLabel('Search food', { exact: true })
      .fill('Portfolio tomatoes')
    assert.equal(await frame.locator('.product-row').count(), 1)
    await frame.getByRole('button', { name: 'Reset', exact: true }).click()
    await frame
      .getByRole('button', { name: 'Reset samples', exact: true })
      .click()
    await frame.getByRole('heading', { name: 'A calmer kitchen' }).waitFor()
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
  const video = page.locator('.freshkeep-preview video')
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
