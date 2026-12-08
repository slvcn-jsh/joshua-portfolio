/* eslint-disable @typescript-eslint/no-unused-expressions */
;async (page, configuration) => {
  const live = process.argv.includes('--live')
  const origin = live
    ? 'https://joshuasalvacion.dev'
    : `http://127.0.0.1:${process.env.PORTFOLIO_PREVIEW_PORT ?? '4173'}`
  const demo = 'https://resolveops-2vpc.onrender.com'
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
    window.resolveopsPolicyViolations = []
    document.addEventListener('securitypolicyviolation', (event) => {
      window.resolveopsPolicyViolations.push(event.violatedDirective)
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
    phase = `case-study-${width}`
    await page.setViewportSize({ width, height })
    await page.goto(`${origin}/projects/resolveops`)
    await page.locator('html[data-enhanced]').waitFor()
    await page
      .getByRole('heading', { name: 'ResolveOps', exact: true })
      .waitFor()
    await page.getByRole('tab', { name: 'Experience', exact: true }).click()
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

    // Verify both reviewed local disposable-instance captures load with exact intrinsic dimensions.
    const gallery = page.locator('.project-gallery')
    await gallery.scrollIntoViewIfNeeded()
    const captures = gallery.locator('img')
    check(
      (await captures.count()) === 2,
      `Two ResolveOps captures rendered at ${width}px`,
    )
    for (const img of await captures.all()) {
      await img.scrollIntoViewIfNeeded()
      const state = await img.evaluate(async (el) => {
        await el.decode()
        return {
          src: el.getAttribute('src'),
          alt: el.getAttribute('alt'),
          naturalWidth: el.naturalWidth,
          naturalHeight: el.naturalHeight,
          declaredWidth: Number(el.getAttribute('width')),
          declaredHeight: Number(el.getAttribute('height')),
        }
      })
      check(
        Boolean(state.alt) &&
          state.naturalWidth > 0 &&
          state.naturalWidth === state.declaredWidth &&
          state.naturalHeight === state.declaredHeight,
        `Capture ${state.src} decoded at exact intrinsic dimensions at ${width}px`,
      )
    }

    // Verify opt-in lazy AVP mounts on open, loads captions, plays, and pauses on close.
    check(
      (await page.locator('.resolveops-showcase video').count()) === 0,
      `ResolveOps AVP lazy before disclosure open at ${width}px`,
    )
    const summary = page.locator('.resolveops-avp-disclosure > summary')
    await summary.click()
    const video = page.locator('.resolveops-showcase video')
    await video.waitFor({ state: 'visible' })
    check(
      (await video.getAttribute('preload')) === 'none' &&
        (await video.getAttribute('autoplay')) === null &&
        (await video.locator('track[kind="captions"]').count()) === 1,
      `ResolveOps AVP opt-in + captions present at ${width}px`,
    )
    await video.evaluate(async (el) => {
      el.muted = true
      await el.play()
    })
    await page.waitForFunction(
      () =>
        (document.querySelector('.resolveops-showcase video')?.currentTime ??
          0) > 0.2,
    )
    await summary.click()
    await page.waitForFunction(
      () => document.querySelector('.resolveops-showcase video')?.paused,
    )

    check(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
      `No horizontal overflow at ${width}px`,
    )
    check(
      (await page.evaluate(() => window.resolveopsPolicyViolations)).length ===
        0,
      `Zero CSP violations at ${width}px`,
    )
    await page.screenshot({
      path: `output/playwright/${live ? 'live-' : ''}resolveops-${width}.png`,
      fullPage: true,
    })
  }

  phase = 'transcript'
  await page.goto(`${origin}/demos/resolveops/transcript.html`)
  await page
    .getByRole('heading', { name: 'ResolveOps walkthrough', exact: true })
    .waitFor()
  check(
    (await page.locator('a[href="/projects/resolveops#product"]').count()) ===
      1,
    'ResolveOps transcript back-link present',
  )
  check(
    (await page.evaluate(() => window.resolveopsPolicyViolations)).length === 0,
    'ResolveOps transcript loads with zero CSP violations',
  )

  phase = 'evidence'
  const canonicalEvResp = await page.request.get(
    `${origin}/evidence/resolveops-showcase-verification.json`,
  )
  check(
    canonicalEvResp.ok(),
    'Canonical ResolveOps showcase evidence download available',
  )
  const canonicalEv = await canonicalEvResp.json()
  check(
    canonicalEv.projectSlug === 'resolveops' &&
      canonicalEv.testedRevision.startsWith('a52efee') &&
      canonicalEv.privateSource === true,
    'Canonical ResolveOps verification record records tested revision and private source',
  )

  const record = await page.request.get(
    `${origin}/evidence/resolveops-verification.json`,
  )
  check(record.ok(), 'Historical sanitized evidence download is available')
  const evidence = await record.json()
  check(
    evidence.project === 'ResolveOps' &&
      evidence.publicDemo.url === demo &&
      evidence.publicDemo.status === 'live',
    'Historical evidence records the live public demo URL',
  )
  check(
    evidence.applicationSnapshot.cleanPublishedRevisionVerified === true &&
      evidence.applicationSnapshot.shortRevision === 'a52efee',
    'Historical evidence records the verified published revision',
  )

  phase = 'quick-explore'
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto(`${origin}/projects`)
  await page.locator('html[data-enhanced]').waitFor()
  const qeTrigger = page
    .locator('.collection-card.resolveops')
    .getByRole('button', { name: /Quick explore ResolveOps/i })
  await qeTrigger.click()
  const qeDialog = page.locator('dialog.quick-explore-dialog[open]')
  await qeDialog.waitFor()
  await qeDialog.locator('.qe-provenance').waitFor()
  const qeOverviewText = await qeDialog.innerText()
  check(
    qeOverviewText.includes('a52efee') && qeOverviewText.includes('23e28a7'),
    'ResolveOps Quick Explore Overview separates tested a52efee from observed/baseline 23e28a7',
  )
  await qeDialog.getByRole('tab', { name: 'Watch', exact: true }).click()
  const qeVideo = qeDialog.locator('video')
  await qeVideo.waitFor({ state: 'visible' })
  check(
    (await qeVideo.getAttribute('preload')) === 'metadata' &&
      (await qeDialog
        .locator('a[href="/demos/resolveops/transcript.html"]')
        .count()) === 1,
    'ResolveOps Quick Explore Watch mounts lazy AVP and transcript link',
  )
  await qeDialog.getByRole('tab', { name: 'Try', exact: true }).click()
  check(
    (await qeDialog.innerText()).includes(
      'Free hosting can sleep between visits',
    ),
    'ResolveOps Quick Explore Try preserves cold-wake notice',
  )
  await verifyDemoLink(
    qeDialog.locator(`a[href="${demo}"]`),
    'ResolveOps Quick Explore Try links externally with noopener noreferrer',
  )
  await page.keyboard.press('Escape')
  await qeDialog.waitFor({ state: 'detached' })
  check(
    await qeTrigger.evaluate((el) => el === document.activeElement),
    'ResolveOps Quick Explore restores exact trigger focus on Escape',
  )

  phase = 'quick-explore-caption-recovery'
  const capCtx = await page
    .context()
    .browser()
    .newContext({ viewport: { width: 390, height: 844 } })
  try {
    const capPage = await capCtx.newPage()
    let failVtt = true
    await capPage.route(
      '**/demos/resolveops/media/walkthrough.vtt',
      (route) => {
        if (failVtt) return route.fulfill({ status: 500, body: 'VTT fault' })
        return route.continue()
      },
    )
    await capPage.goto(`${origin}/`)
    await capPage.locator('html[data-enhanced]').waitFor()
    await capPage
      .locator('#showcase-resolveops')
      .getByRole('button', { name: /Quick explore/i })
      .click()
    const dlg = capPage.locator('dialog.quick-explore-dialog[open]')
    await dlg.waitFor()
    await dlg.getByRole('tab', { name: 'Watch', exact: true }).click()
    await dlg.locator('video').evaluate((el) => {
      el.muted = true
      el.play().catch(() => {})
    })
    await dlg
      .getByRole('button', { name: /Retry captions/i })
      .waitFor({ state: 'visible' })
    failVtt = false
    await dlg.getByRole('button', { name: /Retry captions/i }).click()
    await capPage.waitForFunction(() => {
      const v = document.querySelector(
        'dialog.quick-explore-dialog[open] video',
      )
      const track = v?.textTracks?.[0]
      return Boolean(track?.cues && track.cues.length === 17)
    })
    check(
      true,
      'ResolveOps Quick Explore Watch recovers 17 WebVTT caption cues on retry',
    )
  } finally {
    await capCtx.close()
  }

  phase = 'nojs'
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
    await fallback.locator('.resolveops-avp-disclosure > summary').click()
    check(
      await fallback
        .locator('.resolveops-showcase video[controls]')
        .isVisible(),
      'ResolveOps no-JS AVP fallback video visible inside opened disclosure',
    )
    check(
      await fallback
        .getByRole('link', { name: 'Read full transcript', exact: true })
        .isVisible(),
      'ResolveOps no-JS transcript link visible',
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

  check(
    errors.length === 0,
    `No browser runtime errors: ${JSON.stringify(errors)}`,
  )
  check(
    failures.length === 0,
    `No failed resources: ${JSON.stringify(failures)}`,
  )
  return { checks: checks.length, errors: 0, failures: 0 }
}
