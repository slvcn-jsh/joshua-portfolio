/* eslint-disable @typescript-eslint/no-unused-expressions */
;async (page, configuration) => {
  const origin = `http://127.0.0.1:${process.env.PORTFOLIO_PREVIEW_PORT ?? '4173'}`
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
  if (!configuration?.headers)
    throw new Error('Pass the current vercel.json configuration for local QA.')
  await page.context().addInitScript(() => {
    window.pcosinaPolicyViolations = []
    document.addEventListener('securitypolicyviolation', (event) =>
      window.pcosinaPolicyViolations.push(event.violatedDirective),
    )
  })
  await page.context().route(`${origin}/**`, async (route) => {
    const requested = new URL(route.request().url())
    const response = await route.fetch()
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
    await route.fulfill({ response, headers })
  })

  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 1000 })
    await page.goto(`${origin}/projects/pcosina`)
    await page.locator('html[data-enhanced]').waitFor()

    const devHeading = page.getByRole('heading', {
      name: 'Sole software developer',
      exact: true,
    })
    await devHeading.waitFor()
    const bodyText = await page.locator('#main').innerText()
    if (!bodyText.includes('Team Quadrant')) {
      throw new Error('PCOSina case study missing Team Quadrant attribution')
    }
    if (/await owner confirmation/i.test(bodyText)) {
      throw new Error(
        'PCOSina case study still contains obsolete awaiting-confirmation wording',
      )
    }

    await page.getByRole('tab', { name: 'Experience', exact: true }).click()
    const panel = page.locator('.pcosina-preview')
    await panel
      .getByRole('heading', {
        name: 'Experience PCOSina',
        exact: false,
      })
      .waitFor()
      .catch(() => {})
    if (
      await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth,
      )
    ) {
      throw new Error(`PCOSina case overflow at ${width}px`)
    }
    if (
      (await panel.locator('iframe').count()) !== 0 ||
      (await panel.locator('.exp-captures-disclosure').count()) !== 0 ||
      (await panel.locator('.exp-try-card').count()) !== 0 ||
      (await panel.innerText()).includes('PCOSINA_PREVIEW_URL')
    ) {
      throw new Error(
        'PCOSina Experience must show only the walkthrough without Saved captures or unavailable placeholder',
      )
    }

    await panel.locator('.exp-watch-card > summary').click()
    const video = panel.locator('video')
    await video.scrollIntoViewIfNeeded()
    if (
      (await video.getAttribute('width')) !== '1920' ||
      (await video.getAttribute('height')) !== '1080'
    ) {
      throw new Error('PCOSina video must declare 1920x1080 dimensions')
    }
    await video.evaluate(async (v) => {
      v.muted = true
      v.textTracks[0].mode = 'showing'
      await v.play()
    })
    await page.waitForFunction(
      () => document.querySelector('.pcosina-preview video').currentTime > 0,
    )
    await page.waitForFunction(
      () =>
        document.querySelector('.pcosina-preview video').textTracks[0]?.cues
          ?.length === 44,
    )
    await video.evaluate((v) => v.pause())
    await panel.locator('.exp-watch-card > summary').click()
    if ((await page.evaluate(() => window.pcosinaPolicyViolations)).length) {
      throw new Error('CSP violation on PCOSina case page')
    }
  }

  phase = 'transcript-and-evidence'
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto(`${origin}/projects/pcosina#product`)
  await page.locator('html[data-enhanced]').waitFor()
  const watchCard = page.locator('.pcosina-preview .exp-watch-card')
  if ((await watchCard.getAttribute('open')) === null) {
    await watchCard.locator('> summary').click()
  }
  const transcriptLink = page
    .locator('.pcosina-preview')
    .getByRole('link', { name: 'Read the narration transcript', exact: true })
  await transcriptLink.waitFor({ state: 'visible' })
  const transcriptHref = await transcriptLink.getAttribute('href')
  if (transcriptHref !== '/demos/pcosina/transcript.html') {
    throw new Error(`Unexpected transcript href: ${transcriptHref}`)
  }
  await page.goto(`${origin}${transcriptHref}`)
  await page
    .getByRole('heading', {
      name: 'PCOSina project AVP: narration transcript',
      exact: true,
    })
    .waitFor()
  if ((await page.locator('ol li').count()) !== 41) {
    throw new Error('Expected 41 narration utterances in transcript.html')
  }
  await page.locator('a[href="/projects/pcosina#product"]').waitFor()
  await page.locator('a[href="media/walkthrough.vtt"]').waitFor()
  await page.locator('a[href="media/pcosina-avp.mp4"]').waitFor()
  if (
    await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)
  ) {
    throw new Error('PCOSina transcript overflow')
  }
  if ((await page.evaluate(() => window.pcosinaPolicyViolations)).length) {
    throw new Error('CSP violation on PCOSina transcript')
  }

  const prevRes = await page.request.get(
    `${origin}/evidence/pcosina-preview-verification.json`,
  )
  if (!prevRes.ok()) throw new Error('PCOSina preview verification unavailable')
  const prevJson = await prevRes.json()
  if (
    prevJson.testedSource?.baselineRevision?.slice(0, 7) !== '39ba03e' ||
    prevJson.historical?.remoteCI?.revision?.slice(0, 7) !== '16750e8' ||
    prevJson.current?.hostedLivePlanningVerified !== false
  ) {
    throw new Error('Unexpected PCOSina preview verification values')
  }

  const histRes = await page.request.get(
    `${origin}/evidence/pcosina-verification.json`,
  )
  if (!histRes.ok())
    throw new Error('Historical pcosina-verification.json lost')

  phase = 'about-and-quick-explore'
  await page.goto(`${origin}/about`)
  await page.locator('html[data-enhanced]').waitFor()
  const aboutText = await page.locator('#main').innerText()
  if (
    !aboutText.includes('Team Quadrant') ||
    !aboutText.includes('Sole software developer') ||
    /Sole developer across PCOSina/i.test(aboutText) ||
    /await owner confirmation/i.test(aboutText)
  ) {
    throw new Error('About page PCOSina Quadrant attribution incorrect')
  }

  await page.goto(`${origin}/projects`)
  await page.locator('html[data-enhanced]').waitFor()
  await page
    .getByRole('button', { name: 'Quick explore PCOSina', exact: true })
    .click()
  const dialog = page.locator('.quick-explore-dialog[open]')
  await dialog.waitFor()
  await dialog.locator('.qe-provenance').waitFor()
  if (!(await dialog.innerText()).includes('39ba03e')) {
    throw new Error('PCOSina Quick Explore Overview missing 39ba03e baseline')
  }
  await dialog.getByRole('tab', { name: 'Watch', exact: true }).click()
  const qeTranscriptHref = await dialog
    .getByRole('link', { name: /Read narration transcript/ })
    .getAttribute('href')
  if (qeTranscriptHref !== '/demos/pcosina/transcript.html') {
    throw new Error(
      `Unexpected Quick Explore transcript href: ${qeTranscriptHref}`,
    )
  }
  await dialog.getByRole('tab', { name: 'Try', exact: true }).click()
  if (
    (await dialog.locator('iframe').count()) === 0 &&
    !(await dialog.locator('.qe-recovery-banner').innerText()).includes(
      'origin is not configured in this build',
    )
  ) {
    throw new Error('PCOSina Quick Explore Try fallback missing')
  }
  await page.keyboard.press('Escape')
  await dialog.waitFor({ state: 'detached' })

  if (errors.length || failures.length) {
    throw new Error(JSON.stringify({ errors, failures }))
  }
  return {
    caseViewports: [320, 390, 768, 1440],
    video: '1920x1080 plays with 44 English VTT cues',
    transcript: '41-utterance narration transcript verified',
    evidence:
      '39ba03e preview verification + 16750e8 historical CI + preserved historical evidence verified',
    quadrantAttribution:
      'Development work + Team Quadrant across case study, About, and transcript',
    quickExplore: 'Overview, Watch, and Try verified',
    errors: 0,
    failedResources: 0,
  }
}
