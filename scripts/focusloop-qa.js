/* eslint-disable @typescript-eslint/no-unused-expressions */
;async (page, configuration) => {
  const live = process.argv.includes('--live')
  const origin = live
    ? 'https://joshuasalvacion.dev'
    : `http://127.0.0.1:${process.env.PORTFOLIO_PREVIEW_PORT ?? '4173'}`
  let phase = 'case-page'
  const errors = [],
    failures = []
  page.on('pageerror', (error) =>
    errors.push({ message: error.message, url: page.url(), phase }),
  )
  page.on('response', (response) => {
    if (response.status() >= 400)
      failures.push({ status: response.status(), url: response.url() })
  })
  // Reproduce the current exact-route framing exceptions rather than an old
  // hard-coded policy that predates FocusLoop's embedded preview.
  if (!live && !configuration?.headers)
    throw new Error('Pass the current vercel.json configuration for local QA.')
  await page.context().addInitScript(() => {
    window.focusLoopPolicyViolations = []
    document.addEventListener('securitypolicyviolation', (event) =>
      window.focusLoopPolicyViolations.push(event.violatedDirective),
    )
  })
  if (!live)
    await page.context().route(`${origin}/**`, async (route) => {
      // Model the host's extensionless directory-index URL, preserving the browser
      // address so relative-asset bugs cannot pass behind Vite's slash redirect.
      const requested = new URL(route.request().url())
      const file =
        requested.pathname === '/demos/focusloop'
          ? `${origin}/demos/focusloop/index.html`
          : requested.pathname === '/demos/focusloop/demo'
            ? `${origin}/demos/focusloop/demo.html`
            : undefined
      const response = await route.fetch(file ? { url: file } : {})
      const headers = { ...response.headers() }
      for (const rule of configuration.headers) {
        const matches =
          rule.source === '/(.*)' ||
          rule.source === requested.pathname ||
          (rule.source.endsWith('/(.*)') &&
            requested.pathname.startsWith(rule.source.slice(0, -4)))
        if (matches)
          for (const header of rule.headers)
            headers[header.key.toLowerCase()] = header.value
      }
      await route.fulfill({
        response,
        headers,
      })
    })
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 1000 })
    await page.goto(`${origin}/projects/focusloop`)
    await page.locator('html[data-enhanced]').waitFor()
    await page.getByRole('tab', { name: 'Experience', exact: true }).click()
    await page
      .locator('.focusloop-preview .exp-embed-disclosure > summary')
      .click()
    await page
      .getByRole('heading', {
        name: 'Try the intention → session → reflection flow',
        exact: true,
      })
      .waitFor()
    if (
      await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth,
      )
    )
      throw new Error(`FocusLoop case overflow at ${width}px`)
    const embedded = page.locator('.focusloop-preview iframe')
    await embedded.waitFor()
    if ((await embedded.count()) !== 1)
      throw new Error('Expected one embedded FocusLoop simulation')
    await embedded.scrollIntoViewIfNeeded()
    const frame = page.frameLocator('.focusloop-preview iframe')
    await frame.locator('#demo-app .app-brand img').waitFor()
    if (
      (
        await frame
          .locator('html')
          .evaluate(() => window.focusLoopPolicyViolations)
      ).length
    )
      throw new Error('CSP violation inside the embedded simulation')
    await page.locator('.focusloop-video-disclosure > summary').click()
    await page.locator('.focusloop-video-body video').waitFor()
    await page.locator('.focusloop-video-body video').scrollIntoViewIfNeeded()
    await page
      .locator('.focusloop-video-body video')
      .evaluate(async (video) => {
        video.muted = true
        video.textTracks[0].mode = 'showing'
        await video.play()
      })
    await page.waitForFunction(
      () =>
        document.querySelector('.focusloop-video-body video').currentTime > 0,
    )
    await page.waitForFunction(
      () =>
        document.querySelector('.focusloop-video-body video').textTracks[0]
          ?.cues?.length > 0,
    )
    await page.locator('.focusloop-video-disclosure > summary').click()
    await page.waitForFunction(
      () => document.querySelector('.focusloop-video-body video').paused,
    )
    if ((await page.evaluate(() => window.focusLoopPolicyViolations)).length)
      throw new Error('CSP violation on case page')
  }

  // Verify case-study Reset preview restores mutated intention state and announces status.
  phase = 'case-reset'
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto(`${origin}/projects/focusloop#product`)
  await page.locator('html[data-enhanced]').waitFor()
  const casePanel = page.locator('.focusloop-preview')
  const embedDisclosure = casePanel.locator('.exp-embed-disclosure')
  if ((await embedDisclosure.getAttribute('open')) === null) {
    await embedDisclosure.locator('> summary').click()
  }
  await casePanel.locator('iframe').waitFor()
  const caseFrame = page.frameLocator('.focusloop-preview iframe')
  await caseFrame.getByRole('button', { name: 'Create an intention →' }).click()
  await caseFrame.getByLabel('I want to…').fill('ResetCheckIntention')
  await casePanel.getByRole('button', { name: 'Reset preview' }).click()
  await casePanel
    .locator('[role="status"]')
    .filter({ hasText: 'FocusLoop preview reset to sample state.' })
    .waitFor({ state: 'attached' })
  await caseFrame
    .getByRole('button', { name: 'Create an intention →' })
    .waitFor()

  // Verify verbatim HTML transcript link, 8 narration chapters, chapter navigation, zero CSP violations, and verification record.
  phase = 'transcript-and-evidence'
  await page.locator('.focusloop-video-disclosure > summary').click()
  const transcriptLink = casePanel.getByRole('link', {
    name: 'Read the verbatim transcript',
    exact: true,
  })
  await transcriptLink.waitFor({ state: 'visible' })
  const transcriptHref = await transcriptLink.getAttribute('href')
  if (transcriptHref !== '/demos/focusloop/media/transcript.html')
    throw new Error(`Unexpected transcript link href: ${transcriptHref}`)
  await page.goto(`${origin}${transcriptHref}`)
  await page
    .getByRole('heading', {
      name: 'FocusLoop walkthrough transcript',
      exact: true,
    })
    .waitFor()
  await page
    .locator('a[href="/demos/focusloop/index.html#walkthrough"]')
    .waitFor()
  await page
    .locator('a[href="/demos/focusloop/media/walkthrough.vtt"]')
    .waitFor()
  if ((await page.locator('[data-narration]').count()) !== 8)
    throw new Error('Expected 8 verbatim narration sections in transcript.html')
  await page.getByRole('link', { name: /01:16 — Small choices/ }).click()
  if (
    await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)
  )
    throw new Error('FocusLoop transcript overflow')
  if ((await page.evaluate(() => window.focusLoopPolicyViolations)).length)
    throw new Error('CSP violation on FocusLoop transcript')

  const evResponse = await page.request.get(
    `${origin}/evidence/focusloop-verification.json`,
  )
  if (!evResponse.ok())
    throw new Error('FocusLoop verification evidence unavailable')
  const evText = await evResponse.text()
  if (/github\.com\/slvcn-jsh\/(?:freshkeep|resolveops|procura)/i.test(evText))
    throw new Error('Private sister repo URL leaked in evidence JSON')
  const evJson = JSON.parse(evText)
  if (
    evJson.historicalNative?.jvm?.passed !== 36 ||
    evJson.historicalNative?.instrumentation?.passed !== 26 ||
    evJson.historicalNative?.testedRevision?.slice(0, 7) !== '6ce5755'
  )
    throw new Error('Unexpected FocusLoop historical verification values')

  // Verify FocusLoop Quick Explore Overview -> Watch (transcript + VTT cues) -> Try (Reset preview).
  phase = 'quick-explore'
  await page.goto(`${origin}/projects`)
  await page.locator('html[data-enhanced]').waitFor()
  const trigger = page.getByRole('button', {
    name: 'Quick explore FocusLoop',
    exact: true,
  })
  await trigger.click()
  const dialog = page.locator('.quick-explore-dialog[open]')
  await dialog.waitFor()
  await dialog.locator('.qe-provenance').waitFor()
  if (
    !(await dialog.innerText()).includes('6ce5755') ||
    !(await dialog.innerText()).includes(
      'Unavailable / not separately verified',
    )
  )
    throw new Error('FocusLoop Quick Explore Overview missing tested revision')
  await dialog.getByRole('tab', { name: 'Watch', exact: true }).click()
  const qeTranscriptHref = await dialog
    .getByRole('link', { name: /Read verbatim transcript/ })
    .getAttribute('href')
  if (qeTranscriptHref !== '/demos/focusloop/media/transcript.html')
    throw new Error(
      `Unexpected Quick Explore transcript href: ${qeTranscriptHref}`,
    )
  await dialog.getByRole('tab', { name: 'Try', exact: true }).click()
  const qeFrame = page.frameLocator('iframe.quick-explore-frame')
  await qeFrame.getByRole('button', { name: 'Create an intention →' }).click()
  await dialog.getByRole('button', { name: 'Reset preview' }).click()
  await dialog
    .locator('.qe-status-note[role="status"]')
    .filter({ hasText: 'FocusLoop preview reset to initial sample state.' })
    .waitFor()
  await page.keyboard.press('Escape')
  await dialog.waitFor({ state: 'detached' })

  await page.goto(`${origin}/projects/focusloop`)
  await page.locator('html[data-enhanced]').waitFor()
  await page.getByRole('tab', { name: 'Experience', exact: true }).click()
  await page
    .locator('.focusloop-preview .exp-embed-disclosure > summary')
    .click()
  await page.setViewportSize({ width: 390, height: 844 })
  phase = 'open-demo'
  const [demoPage] = await Promise.all([
    page.waitForEvent('popup'),
    page
      .getByRole('link', {
        name: 'Try browser simulation (opens in a new tab)',
        exact: true,
      })
      .click(),
  ])
  demoPage.on('pageerror', (error) =>
    errors.push({ message: error.message, phase: 'demo', url: demoPage.url() }),
  )
  demoPage.on('response', (response) => {
    if (response.status() >= 400)
      failures.push({ status: response.status(), url: response.url() })
  })
  await demoPage.waitForURL((url) =>
    /\/demos\/focusloop\/demo(?:\.html)?$/.test(url.pathname),
  )
  await demoPage.setViewportSize({ width: 390, height: 844 })
  const app = demoPage.locator('#demo-app')
  await app
    .getByRole('button', { name: 'Create an intention →', exact: true })
    .click()
  await app.getByLabel('I want to…').fill('Read a portfolio example')
  await app
    .getByRole('button', { name: 'Start session →', exact: true })
    .click()
  await app.getByRole('button', { name: 'Pause', exact: true }).click()
  await app.getByRole('button', { name: 'Resume', exact: true }).click()
  await app.getByRole('button', { name: '+5 minutes', exact: true }).click()
  await app
    .getByRole('button', { name: 'Skip ahead to checkpoint', exact: true })
    .click()
  await app.getByRole('button', { name: 'Finish session', exact: true }).click()
  await app
    .getByRole('button', { name: 'Skip reflection', exact: true })
    .click()
  if (
    !(await app.locator('.outcome-result').innerText()).includes(
      'Skipped — no outcome inferred',
    )
  )
    throw new Error('Reflection skip lost')
  if (
    await demoPage.evaluate(
      () => document.documentElement.scrollWidth > innerWidth,
    )
  )
    throw new Error('Integrated demo overflow')
  phase = 'open-showcase'
  await demoPage
    .getByRole('link', { name: '← About this FocusLoop preview', exact: true })
    .click()
  await demoPage.waitForURL(
    (url) =>
      /^\/demos\/focusloop(?:\/(?:index(?:\.html)?))?\/?$/.test(url.pathname) &&
      url.hash === '#try',
  )
  await demoPage
    .getByRole('heading', {
      name: 'A small intention. A complete journey.',
      exact: true,
    })
    .waitFor()
  if ((await demoPage.evaluate(() => window.focusLoopPolicyViolations)).length)
    throw new Error('CSP violation on demo')
  for (const path of ['/demos/focusloop', '/demos/focusloop/demo']) {
    await demoPage.goto(origin + path)
    await demoPage.locator('#demo-app .app-brand img').waitFor()
    await demoPage
      .locator('#demo-app .app-brand img')
      .evaluate((image) => image.decode())
    if (
      await demoPage.evaluate(
        () => document.documentElement.scrollWidth > innerWidth,
      )
    )
      throw new Error(`Clean URL overflow: ${path}`)
  }
  await demoPage.close()
  if (errors.length || failures.length)
    throw new Error(JSON.stringify({ errors, failures }))
  return {
    caseViewports: [320, 390, 768, 1440],
    video: 'plays with English captions',
    transcript: 'verbatim 8-chapter HTML transcript verified',
    evidence: 'sanitized historical verification JSON verified',
    quickExplore: 'Overview, Watch, and Try Reset preview verified',
    demo: 'complete same-origin browser journey',
    policy: live
      ? 'actual production CSP, no response interception'
      : 'current Vercel headers, including exact same-origin frame exceptions',
    cleanUrls:
      'full preview and standalone demo loaded without file extensions',
    errors: 0,
    failedResources: 0,
  }
}
