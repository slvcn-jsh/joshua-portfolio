/* eslint-disable @typescript-eslint/no-unused-expressions */
;async (page) => {
  const assert = (condition, message) => {
    if (!condition) throw new Error(message || 'Assertion failed')
  }
  assert.equal = (actual, expected, message) => {
    if (actual !== expected)
      throw new Error(
        message ||
          `Expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`,
      )
  }
  assert.deepEqual = (actual, expected, message) => {
    if (JSON.stringify(actual) !== JSON.stringify(expected))
      throw new Error(
        message ||
          `Expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`,
      )
  }

  const origin = `http://127.0.0.1:${process.env.PORTFOLIO_PREVIEW_PORT ?? '4173'}`
  const errors = []
  const failures = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('response', (response) => {
    if (response.status() >= 400)
      failures.push(`${response.status()} ${response.url()}`)
  })

  async function waitForLoadedQuickExplore(targetPage) {
    const loaded = targetPage.locator(
      'dialog.quick-explore-dialog[open]:not([aria-busy="true"])',
    )
    await loaded.waitFor({ state: 'visible' })
    await loaded
      .getByRole('tab', { name: 'Overview', exact: true })
      .waitFor({ state: 'visible' })
    await loaded.locator('.qe-provenance').waitFor({ state: 'visible' })
    return loaded
  }

  // 1. P2-H01: Quick Explore failure isolation, delayed loading feedback & recovery
  for (const [entryRoute, triggerSel] of [
    ['/', '#showcase-barion .quick-explore-trigger'],
    ['/projects', '.collection-card.procura .quick-explore-trigger'],
  ]) {
    const chunkCtx = await page
      .context()
      .browser()
      .newContext({ viewport: { width: 1440, height: 900 } })
    try {
      const chunkPage = await chunkCtx.newPage()
      let mode = 'delay'
      await chunkPage.route('**/assets/QuickExplore-*.js', async (route) => {
        if (mode === 'delay') {
          await new Promise((r) => setTimeout(r, 300))
          return route.abort()
        }
        if (mode === 'abort') return route.abort()
        return route.continue()
      })
      await chunkPage.goto(`${origin}${entryRoute}`)
      await chunkPage.locator('html[data-enhanced]').waitFor()

      const trigger = chunkPage.locator(triggerSel)
      await trigger.click()
      const dlg = chunkPage.locator('.quick-explore-dialog[open]')
      await dlg.waitFor()
      assert(
        (await dlg.locator('.qe-status-note[role="status"]').isVisible()) ||
          (await dlg.locator('.qe-recovery-banner[role="alert"]').isVisible()),
        `${entryRoute}: expected visible loading or recovery dialog`,
      )

      const alertBanner = dlg.locator('.qe-recovery-banner[role="alert"]')
      await alertBanner.waitFor()
      const alertText = await alertBanner.innerText()
      assert(
        alertText.includes('Quick Explore could not be loaded'),
        `${entryRoute}: missing explorer fallback explanation`,
      )
      assert.equal(await chunkPage.locator('main').count(), 1)
      assert(
        (await chunkPage.locator('.portfolio-sidebar a').count()) >= 7,
        `${entryRoute}: sidebar navigation unmounted on chunk failure`,
      )
      assert(
        (await dlg
          .getByRole('link', { name: 'Open full case study' })
          .count()) >= 1,
      )

      mode = 'pass'
      await dlg.getByRole('button', { name: 'Retry loading' }).click()
      await dlg.getByRole('tab', { name: 'Overview', exact: true }).waitFor()

      await chunkPage.keyboard.press('Escape')
      await dlg.waitFor({ state: 'detached' })
      assert(
        await trigger.evaluate((el) => el === document.activeElement),
        `${entryRoute}: focus did not return to trigger after chunk recovery`,
      )
    } finally {
      await chunkCtx.close()
    }
  }

  // Also abort ShowcaseVideoPlayer chunk (heavy media dependency) on Projects
  {
    const depCtx = await page
      .context()
      .browser()
      .newContext({ viewport: { width: 1440, height: 900 } })
    try {
      const depPage = await depCtx.newPage()
      await depPage.route('**/assets/ShowcaseVideoPlayer-*.js', (route) =>
        route.abort(),
      )
      await depPage.goto(`${origin}/projects`)
      await depPage.locator('html[data-enhanced]').waitFor()
      await depPage
        .locator('.collection-card.pcosina .quick-explore-trigger')
        .click()
      const dlg = depPage.locator('.quick-explore-dialog[open]')
      await dlg.locator('.qe-recovery-banner[role="alert"]').waitFor()
      assert.equal(await depPage.locator('.collection-card').count(), 6)
      await depPage.keyboard.press('Escape')
      await dlg.waitFor({ state: 'detached' })
    } finally {
      await depCtx.close()
    }
  }

  // P2-H01 runtime render exception isolation, persistent failure, and Retry loading recovery
  for (const [entryRoute, triggerSel, expectedHeadline] of [
    [
      '/',
      '#showcase-barion .quick-explore-trigger',
      'From source material to the next review.',
    ],
    [
      '/projects',
      '.collection-card.procura .quick-explore-trigger',
      'From purchase request to a traceable stock movement.',
    ],
  ]) {
    const rtCtx = await page
      .context()
      .browser()
      .newContext({ viewport: { width: 1440, height: 900 } })
    try {
      const rtPage = await rtCtx.newPage()
      await rtPage.route('**/assets/QuickExplore-*.js', async (route) => {
        const response = await route.fetch()
        const body = await response.text()
        const match = body.match(
          /export\{([A-Za-z_$][\w$]*) as QuickExplore\};?\s*$/,
        )
        assert(
          match,
          'Could not locate built QuickExplore export for runtime error test',
        )
        const wrapped =
          body.slice(0, match.index) +
          `function WrappedQuickExplore(props){if(!globalThis.__qeRenderRecovered)throw new Error('Controlled runtime render failure');return ${match[1]}(props)}export{WrappedQuickExplore as QuickExplore};`
        await route.fulfill({ response, body: wrapped })
      })
      await rtPage.goto(`${origin}${entryRoute}`)
      await rtPage.locator('html[data-enhanced]').waitFor()

      const trigger = rtPage.locator(triggerSel)
      await trigger.click()
      const dlg = rtPage.locator('.quick-explore-dialog[open]')
      await dlg.locator('.qe-recovery-banner[role="alert"]').waitFor()
      assert.equal(await rtPage.locator('main').count(), 1)
      assert(
        (await rtPage.locator('.portfolio-sidebar a').count()) >= 7,
        `${entryRoute}: sidebar links disappeared after runtime render failure`,
      )

      // Persistent failure: Retry while fault still active must return to recoverable error, not stay loading
      await dlg.getByRole('button', { name: 'Retry loading' }).click()
      await dlg
        .locator('.qe-recovery-banner[role="alert"]')
        .waitFor({ timeout: 2500 })
      assert.equal(
        await dlg.locator('.qe-status-note[role="status"]').count(),
        0,
        `${entryRoute}: Retry remained stuck in loading during persistent runtime error`,
      )

      // Transient recovery: Clear injected fault -> Retry loading renders Overview immediately without reload/reopen
      await rtPage.evaluate(() => {
        globalThis.__qeRenderRecovered = true
      })
      await dlg.getByRole('button', { name: 'Retry loading' }).click()
      await dlg
        .getByRole('tab', { name: 'Overview', exact: true })
        .waitFor({ timeout: 2500 })
      assert.equal(
        await dlg.locator('.qe-status-note[role="status"]').count(),
        0,
      )
      assert(
        (await dlg.locator('.qe-headline').innerText()).includes(
          expectedHeadline,
        ),
        `${entryRoute}: recovered Overview headline mismatch`,
      )

      await rtPage.keyboard.press('Escape')
      await dlg.waitFor({ state: 'detached' })
      assert(
        await trigger.evaluate((el) => el === document.activeElement),
        `${entryRoute}: focus did not return to trigger after runtime render recovery`,
      )
    } finally {
      await rtCtx.close()
    }
  }

  // 2. Catalog filtering, metadata hierarchy, and filter/scroll preservation
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto(`${origin}/projects`)
  await page.locator('html[data-enhanced]').waitFor()
  assert.equal(await page.locator('.collection-card').count(), 6)
  assert.equal(await page.locator('video, iframe').count(), 0)
  assert.equal(await page.locator('.collection-capability').count(), 6)

  await page.getByRole('button', { name: 'Web 2', exact: true }).click()
  assert.equal(await page.locator('.collection-card').count(), 2)
  const procuraTrigger = page.locator(
    '.collection-card.procura .quick-explore-trigger',
  )
  await procuraTrigger.scrollIntoViewIfNeeded()
  const scrollBefore = await page.evaluate(() => window.scrollY)
  await procuraTrigger.click()

  let dialog = await waitForLoadedQuickExplore(page)
  await dialog.getByRole('tab', { name: 'Watch', exact: true }).click()
  await dialog.locator('video').waitFor({ state: 'visible' })
  assert.equal(
    await dialog.locator('video').getAttribute('preload'),
    'metadata',
  )
  assert(
    (await dialog.locator('.qe-badge-row').innerText()).includes(
      'English WebVTT captions',
    ),
  )
  await dialog.getByRole('tab', { name: 'Try', exact: true }).click()
  assert(
    (await dialog.locator('.qe-warning-note').innerText()).includes(
      'Shared demo boundary:',
    ),
  )
  await page.keyboard.press('Escape')
  await dialog.waitFor({ state: 'detached' })
  assert.equal(
    await page
      .getByRole('button', { name: 'Web 2', exact: true })
      .getAttribute('aria-pressed'),
    'true',
  )
  assert.equal(await page.locator('.collection-card').count(), 2)
  assert(
    Math.abs((await page.evaluate(() => window.scrollY)) - scrollBefore) <= 8,
    'Catalog scroll position drifted after Quick Explore closed',
  )
  assert(
    await procuraTrigger.evaluate((el) => el === document.activeElement),
    'Focus did not return to catalog trigger after Escape',
  )

  // 3. Desktop Quick Explore panel geometry, keyboard nav, lazy video & PCOSina fallback
  await page.goto(origin)
  await page.locator('html[data-enhanced]').waitFor()
  assert.equal(await page.locator('video, iframe').count(), 0)

  const pcosinaTrigger = page.locator(
    '#showcase-pcosina .quick-explore-trigger',
  )
  const assertDesktopSidePanel = async (targetDialog, phaseLabel) => {
    const desktopPanel = await targetDialog.evaluate((el) => {
      const r = el.getBoundingClientRect()
      return {
        connected: el.isConnected,
        ariaBusy: el.getAttribute('aria-busy'),
        width: r.width,
        height: r.height,
        rightGap: Math.abs(window.innerWidth - r.right),
        innerHeight: window.innerHeight,
      }
    })
    assert(
      desktopPanel.connected &&
        desktopPanel.ariaBusy !== 'true' &&
        desktopPanel.width >= 420 &&
        desktopPanel.width < 760 &&
        desktopPanel.rightGap <= 2 &&
        desktopPanel.height >= desktopPanel.innerHeight - 2,
      `Desktop Quick Explore is not anchored as a right side panel (${phaseLabel}): ${JSON.stringify(desktopPanel)}`,
    )
  }
  await pcosinaTrigger.click()
  dialog = await waitForLoadedQuickExplore(page)
  await assertDesktopSidePanel(dialog, 'cold-open')
  assert.equal(await dialog.locator('video, iframe').count(), 0)

  const overviewTab = dialog.getByRole('tab', { name: 'Overview', exact: true })
  const watchTab = dialog.getByRole('tab', { name: 'Watch', exact: true })
  const tryTab = dialog.getByRole('tab', { name: 'Try', exact: true })
  await overviewTab.focus()
  await page.keyboard.press('ArrowRight')
  assert.equal(await watchTab.getAttribute('aria-selected'), 'true')
  const pcosinaVideo = dialog.locator('video')
  await pcosinaVideo.waitFor()
  assert.equal(await pcosinaVideo.getAttribute('preload'), 'metadata')
  assert.equal(await pcosinaVideo.getAttribute('autoplay'), null)
  assert((await pcosinaVideo.getAttribute('controls')) !== null)

  await page.keyboard.press('ArrowRight')
  assert.equal(await tryTab.getAttribute('aria-selected'), 'true')
  assert.equal(await dialog.locator('video').count(), 0)
  if ((await dialog.locator('iframe').count()) === 0) {
    assert(
      (await dialog.locator('.qe-recovery-banner').innerText()).includes(
        'origin is not configured in this build',
      ),
    )
  }
  await page.keyboard.press('Home')
  assert.equal(await overviewTab.getAttribute('aria-selected'), 'true')
  await page.keyboard.press('End')
  assert.equal(await tryTab.getAttribute('aria-selected'), 'true')
  await page.keyboard.press('ArrowLeft')
  assert.equal(await watchTab.getAttribute('aria-selected'), 'true')
  await page.keyboard.press('Escape')
  await dialog.waitFor({ state: 'detached' })

  // Subsequent open (cached module path) must also pass right-side panel geometry.
  await pcosinaTrigger.click()
  dialog = await waitForLoadedQuickExplore(page)
  await assertDesktopSidePanel(dialog, 'subsequent-open')
  await page.keyboard.press('Escape')
  await dialog.waitFor({ state: 'detached' })

  // 4. P2-M01: Quick Explore video & caption failure + REAL readiness/cue recovery
  {
    const mediaCtx = await page
      .context()
      .browser()
      .newContext({ viewport: { width: 1440, height: 900 } })
    try {
      const recoveryPage = await mediaCtx.newPage()
      let failVideo = true
      let failCaptions = false
      await recoveryPage.route('**/barion-avp.mp4', (route) => {
        if (failVideo) return route.abort()
        return route.continue()
      })
      await recoveryPage.route(
        '**/demos/barion/media/walkthrough.vtt',
        (route) => {
          if (failCaptions) return route.abort()
          return route.continue()
        },
      )
      await recoveryPage.goto(origin)
      await recoveryPage
        .locator('#showcase-barion .quick-explore-trigger')
        .click()
      const rd = recoveryPage.locator('.quick-explore-dialog[open]')
      await rd.waitFor()
      await rd.getByRole('tab', { name: 'Watch', exact: true }).click()
      await rd.locator('.qe-recovery-banner[role="alert"]').waitFor()
      failVideo = false
      await rd.getByRole('button', { name: 'Retry video' }).click()
      await recoveryPage.waitForFunction(() => {
        const video = document.querySelector(
          '.quick-explore-dialog[open] video',
        )
        const alerts = document.querySelectorAll(
          '.quick-explore-dialog[open] .qe-recovery-banner[role="alert"]',
        ).length
        return Boolean(video && video.readyState >= 2 && alerts === 0)
      })
      await rd.locator('video').evaluate(async (v) => {
        v.muted = true
        await v.play()
      })
      await recoveryPage.waitForFunction(
        () =>
          (document.querySelector('.quick-explore-dialog[open] video')
            ?.currentTime ?? 0) > 0.1,
      )
      await recoveryPage.keyboard.press('Escape')
      await rd.waitFor({ state: 'detached' })

      // Caption failure in Quick Explore Watch: accurate badge + transcript + Retry captions
      failCaptions = true
      await recoveryPage
        .locator('#showcase-barion .quick-explore-trigger')
        .click()
      await rd.waitFor()
      await rd.getByRole('tab', { name: 'Watch', exact: true }).click()
      await rd.locator('video').evaluate((v) => {
        v.muted = true
        v.play().catch(() => {})
      })
      await rd
        .locator('.qe-recovery-banner[role="alert"]')
        .filter({ hasText: 'Captions failed to load' })
        .waitFor()
      const watchBadges = await rd.locator('.qe-badge-row').innerText()
      assert(
        watchBadges.includes('Captions unavailable') &&
          !watchBadges.includes('English WebVTT captions'),
        'Quick Explore still advertised loaded captions after VTT failure',
      )
      assert(
        (await rd
          .getByRole('link', { name: 'Read full transcript' })
          .count()) >= 1,
      )
      failCaptions = false
      await rd.getByRole('button', { name: 'Retry captions' }).click()
      await recoveryPage.waitForFunction(() => {
        const video = document.querySelector(
          '.quick-explore-dialog[open] video',
        )
        const track = video?.textTracks?.[0]
        const alerts = document.querySelectorAll(
          '.quick-explore-dialog[open] .qe-recovery-banner[role="alert"]',
        ).length
        return Boolean(
          track && track.cues && track.cues.length > 0 && alerts === 0,
        )
      })
      assert(
        (await rd.locator('.qe-badge-row').innerText()).includes(
          'English WebVTT captions',
        ),
        'Caption badge did not restore after successful Retry captions',
      )
      await recoveryPage.keyboard.press('Escape')
      await rd.waitFor({ state: 'detached' })
    } finally {
      await mediaCtx.close()
    }
  }

  // 5. P2-M01 Case-study MP4 & VTT failure + retry recovery (Web Barion & Native FocusLoop)
  {
    const csMediaCtx = await page
      .context()
      .browser()
      .newContext({ viewport: { width: 1440, height: 900 } })
    try {
      const mpPage = await csMediaCtx.newPage()
      let failBarionMp4 = true
      let failBarionVtt = false
      let failFocusloopMp4 = true

      await csMediaCtx.route('**/barion-avp.mp4', (route) =>
        failBarionMp4 ? route.abort() : route.continue(),
      )
      await csMediaCtx.route(
        '**/demos/barion/media/walkthrough.vtt',
        (route) => (failBarionVtt ? route.abort() : route.continue()),
      )
      await csMediaCtx.route(
        '**/demos/focusloop/media/walkthrough.mp4',
        (route) => (failFocusloopMp4 ? route.abort() : route.continue()),
      )

      // Barion case-study MP4 error -> Retry video -> real playback
      await mpPage.goto(`${origin}/projects/barion#product`)
      await mpPage.locator('html[data-enhanced]').waitFor()
      await mpPage.locator('.recording-disclosure > summary').click()
      await mpPage.locator('.recording-disclosure video').evaluate((v) => {
        v.load()
      })
      await mpPage
        .locator('.barion-showcase .qe-recovery-banner[role="alert"]')
        .filter({ hasText: 'Could not load the walkthrough video' })
        .waitFor()
      failBarionMp4 = false
      await mpPage.getByRole('button', { name: 'Retry video' }).click()
      await mpPage.waitForFunction(() => {
        const v = document.querySelector('.recording-disclosure video')
        const alerts = document.querySelectorAll(
          '.barion-showcase .qe-recovery-banner[role="alert"]',
        ).length
        return Boolean(v && v.readyState >= 2 && alerts === 0)
      })
      await mpPage
        .locator('.recording-disclosure video')
        .evaluate(async (v) => {
          v.muted = true
          await v.play()
        })
      await mpPage.waitForFunction(
        () =>
          (document.querySelector('.recording-disclosure video')?.currentTime ??
            0) > 0.1,
      )

      // FocusLoop native presenter MP4 error -> Retry video -> real playback
      await mpPage.goto(`${origin}/projects/focusloop#product`)
      await mpPage.locator('html[data-enhanced]').waitFor()
      await mpPage.locator('.focusloop-video-disclosure > summary').click()
      await mpPage.locator('.focusloop-video-body video').evaluate((v) => {
        v.load()
      })
      await mpPage
        .locator('.focusloop-video-body .qe-recovery-banner[role="alert"]')
        .filter({ hasText: 'Could not load the walkthrough video' })
        .waitFor()
      failFocusloopMp4 = false
      await mpPage.getByRole('button', { name: 'Retry video' }).click()
      await mpPage.waitForFunction(() => {
        const v = document.querySelector('.focusloop-video-body video')
        const alerts = document.querySelectorAll(
          '.focusloop-video-body .qe-recovery-banner[role="alert"]',
        ).length
        return Boolean(v && v.readyState >= 2 && alerts === 0)
      })
      await mpPage
        .locator('.focusloop-video-body video')
        .evaluate(async (v) => {
          v.muted = true
          await v.play()
        })
      await mpPage.waitForFunction(
        () =>
          (document.querySelector('.focusloop-video-body video')?.currentTime ??
            0) > 0.1,
      )

      // Fresh Barion case-study page with failed VTT -> Retry captions -> cues populated
      const capPage = await csMediaCtx.newPage()
      failBarionVtt = true
      await capPage.goto(`${origin}/projects/barion#product`)
      await capPage.locator('html[data-enhanced]').waitFor()
      await capPage.locator('.recording-disclosure > summary').click()
      await capPage.locator('.recording-disclosure video').evaluate((v) => {
        v.muted = true
        v.play().catch(() => {})
      })
      await capPage
        .locator('.barion-showcase .qe-recovery-banner[role="alert"]')
        .filter({ hasText: 'Captions failed to load' })
        .waitFor()
      failBarionVtt = false
      await capPage.getByRole('button', { name: 'Retry captions' }).click()
      await capPage.waitForFunction(() => {
        const v = document.querySelector('.recording-disclosure video')
        const track = v?.textTracks?.[0]
        const alerts = document.querySelectorAll(
          '.barion-showcase .qe-recovery-banner[role="alert"]',
        ).length
        return Boolean(
          track && track.cues && track.cues.length > 0 && alerts === 0,
        )
      })
      await capPage.close()
    } finally {
      await csMediaCtx.close()
    }
  }

  // 6. P2-M02 & Outcome-based Reset & Timeout Recovery (FocusLoop + FreshKeep)
  // Mutate FocusLoop app state -> Reset preview restores baseline -> iframe Escape closes dialog
  {
    const focusTrigger = page.locator(
      '#showcase-focusloop .quick-explore-trigger',
    )
    await focusTrigger.click()
    await dialog.waitFor()
    await dialog.getByRole('tab', { name: 'Try', exact: true }).click()
    const frame = page.frameLocator('iframe.quick-explore-frame')
    await frame.getByRole('button', { name: 'Create an intention →' }).click()
    await frame.getByLabel('I want to…').fill('Phase 2 outcome verification')
    await frame.getByRole('button', { name: 'Start session →' }).click()
    await frame.locator('#remaining-time').waitFor()
    await dialog.getByRole('button', { name: 'Reset preview' }).click()
    assert.equal(
      (
        await dialog.locator('.qe-status-note[role="status"]').innerText()
      ).trim(),
      'FocusLoop preview reset to initial sample state.',
    )
    await frame.getByRole('button', { name: 'Create an intention →' }).waitFor()
    assert.equal(await frame.locator('#remaining-time').count(), 0)
    await frame.getByRole('button', { name: 'Create an intention →' }).focus()
    await page.keyboard.press('Escape')
    await dialog.waitFor({ state: 'detached' })
    assert(
      await focusTrigger.evaluate((el) => el === document.activeElement),
      'Escape inside FocusLoop iframe did not close Quick Explore and restore focus',
    )
  }

  // Mutate FreshKeep inventory -> Reset preview restores Eggs & removes added item -> inner dialog Escape priority
  {
    const freshTrigger = page.locator(
      '#showcase-freshkeep .quick-explore-trigger',
    )
    await freshTrigger.click()
    await dialog.waitFor()
    await dialog.getByRole('tab', { name: 'Try', exact: true }).click()
    await dialog.locator('iframe.quick-explore-frame').scrollIntoViewIfNeeded()
    const frame = page.frameLocator('iframe.quick-explore-frame')
    await frame
      .getByRole('button', { name: 'Add food', exact: true })
      .first()
      .click()
    await frame.getByLabel('Food name *', { exact: true }).fill('Phase2 Quinoa')
    await frame.getByLabel('Quantity *', { exact: true }).fill('3')
    await frame
      .getByRole('button', { name: 'Save food', exact: true })
      .scrollIntoViewIfNeeded()
    await frame.getByRole('button', { name: 'Save food', exact: true }).click()
    await frame.getByRole('button', { name: 'Inventory', exact: true }).click()
    await frame.getByRole('button', { name: /Phase2 Quinoa/ }).waitFor()
    await dialog.getByRole('button', { name: 'Reset preview' }).click()
    assert.equal(
      (
        await dialog.locator('.qe-status-note[role="status"]').innerText()
      ).trim(),
      'FreshKeep preview reset to initial sample state.',
    )
    await frame.getByRole('heading', { name: 'A calmer kitchen' }).waitFor()
    await frame.getByRole('button', { name: 'Inventory', exact: true }).click()
    assert.equal(
      await frame.getByRole('button', { name: /Phase2 Quinoa/ }).count(),
      0,
    )
    await frame.getByRole('button', { name: /Eggs/ }).waitFor()
    // Inner modal Escape keeps Quick Explore open; second Escape closes Quick Explore
    await frame
      .getByRole('button', { name: 'Add food', exact: true })
      .first()
      .click()
    await frame.locator('dialog[open]').waitFor()
    await page.keyboard.press('Escape')
    await frame.locator('dialog[open]').waitFor({ state: 'detached' })
    assert.equal(await page.locator('.quick-explore-dialog[open]').count(), 1)
    await frame.getByRole('button', { name: 'Inventory', exact: true }).focus()
    await page.keyboard.press('Escape')
    await dialog.waitFor({ state: 'detached' })
    assert(
      await freshTrigger.evaluate((el) => el === document.activeElement),
      'Second Escape inside FreshKeep iframe did not close Quick Explore',
    )
  }

  // Real held-response >12s timeout + Retry recovery on FocusLoop Try
  {
    const timeoutCtx = await page
      .context()
      .browser()
      .newContext({ viewport: { width: 1440, height: 900 } })
    try {
      const tPage = await timeoutCtx.newPage()
      let holdDemo = true
      let releaseRoute = null
      await tPage.route('**/demos/focusloop/demo.html', async (route) => {
        if (holdDemo) {
          await new Promise((resolve) => {
            releaseRoute = () => {
              resolve()
            }
          })
          return route.abort()
        }
        return route.continue()
      })
      await tPage.goto(origin)
      await tPage.locator('#showcase-focusloop .quick-explore-trigger').click()
      const td = tPage.locator('.quick-explore-dialog[open]')
      await td.waitFor()
      await td.getByRole('tab', { name: 'Try', exact: true }).click()
      await td
        .locator('.qe-embed-toolbar')
        .getByText(/taking longer than expected/i)
        .waitFor({ timeout: 16000 })
      holdDemo = false
      releaseRoute?.()
      await td.getByRole('button', { name: 'Retry', exact: true }).click()
      await td
        .locator('.qe-embed-toolbar')
        .getByText('Preview frame loaded')
        .waitFor()
      await tPage.keyboard.press('Escape')
      await td.waitFor({ state: 'detached' })
    } finally {
      await timeoutCtx.close()
    }
  }

  // ResolveOps Quick Explore wake notice
  await page.locator('#showcase-resolveops .quick-explore-trigger').click()
  dialog = await waitForLoadedQuickExplore(page)
  await dialog.getByRole('tab', { name: 'Try', exact: true }).click()
  assert(
    (await dialog.innerText()).includes(
      'Free hosting can sleep between visits',
    ),
  )
  await page.keyboard.press('Escape')
  await dialog.waitFor({ state: 'detached' })

  // Mobile 390x844 full-screen Quick Explore presentation
  await page.setViewportSize({ width: 390, height: 844 })
  await page.locator('#showcase-barion .quick-explore-trigger').click()
  dialog = await waitForLoadedQuickExplore(page)
  const mobileSheet = await dialog.evaluate((el) => {
    const r = el.getBoundingClientRect()
    return {
      connected: el.isConnected,
      ariaBusy: el.getAttribute('aria-busy'),
      width: r.width,
      height: r.height,
      innerWidth: window.innerWidth,
      innerHeight: window.innerHeight,
      overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
    }
  })
  assert(
    mobileSheet.connected &&
      mobileSheet.ariaBusy !== 'true' &&
      !mobileSheet.overflow &&
      mobileSheet.width >= mobileSheet.innerWidth - 2 &&
      mobileSheet.height >= mobileSheet.innerHeight - 2,
    `Mobile Quick Explore did not render as a full-screen dialog: ${JSON.stringify(mobileSheet)}`,
  )
  await page
    .getByRole('button', { name: 'Close Barion quick explore', exact: true })
    .click()
  await dialog.waitFor({ state: 'detached' })

  // 7. Case Study 3-destination navigation, deep links, popstate, P2-M03, P2-M04, P2-M05
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto(`${origin}/projects/barion`)
  await page.locator('html[data-enhanced]').waitFor()

  const csOverview = page.getByRole('tab', { name: 'Overview', exact: true })
  const csExperience = page.getByRole('tab', {
    name: 'Experience',
    exact: true,
  })
  const csEngineering = page.getByRole('tab', {
    name: 'Engineering',
    exact: true,
  })
  assert.equal(await csOverview.getAttribute('aria-selected'), 'true')
  assert.equal(
    await page
      .locator('[data-case-panel="experience"]')
      .evaluate((el) => getComputedStyle(el).display),
    'none',
  )

  await csOverview.focus()
  await page.keyboard.press('ArrowRight')
  assert.equal(await csExperience.getAttribute('aria-selected'), 'true')
  assert(page.url().endsWith('#experience'))

  await page.keyboard.press('ArrowRight')
  assert.equal(await csEngineering.getAttribute('aria-selected'), 'true')
  assert(page.url().endsWith('#engineering'))

  // P2-M04: Honest unavailable observed deployed revision on Barion + separated ResolveOps SHAs
  const revisionBox = await page
    .locator('#validation .case-revision-box')
    .innerText()
  assert(
    revisionBox.includes('Tested revision') &&
      revisionBox.includes('Showcase media') &&
      revisionBox.includes('Unavailable / not separately verified') &&
      !revisionBox.includes('barion-lemon.vercel.app (live 200 OK)'),
    'Barion revision attribution leaked reachability as deployed revision',
  )

  await page.goBack()
  await page.waitForFunction(() =>
    document
      .querySelector('[role="tab"][aria-selected="true"]')
      ?.textContent?.includes('Experience'),
  )

  await page.goto(`${origin}/projects/resolveops#validation`)
  await page.locator('html[data-enhanced]').waitFor()
  const resolveRevisionBox = await page
    .locator('#validation .case-revision-box')
    .innerText()
  assert(
    resolveRevisionBox.includes('a52efee') &&
      resolveRevisionBox.includes('23e28a7'),
    'ResolveOps lost separated historical tested vs observed deployed revision',
  )

  await page.goto(`${origin}/projects/barion#product`)
  await page.locator('html[data-enhanced]').waitFor()
  await page.waitForFunction(() =>
    document
      .querySelector('[role="tab"][aria-selected="true"]')
      ?.textContent?.includes('Experience'),
  )
  assert.equal(await csExperience.getAttribute('aria-selected'), 'true')

  await page.goto(`${origin}/projects/barion#walkthrough`)
  await page.locator('html[data-enhanced]').waitFor()
  await page.waitForFunction(() =>
    document
      .querySelector('[role="tab"][aria-selected="true"]')
      ?.textContent?.includes('Engineering'),
  )
  await page
    .locator('.scenario-disclosure[open]')
    .waitFor({ state: 'attached' })
  assert.equal(await csEngineering.getAttribute('aria-selected'), 'true')
  assert(
    (await page.locator('.scenario-disclosure').getAttribute('open')) !== null,
  )

  await page.goto(`${origin}/projects/barion#unknown-fragment`)
  await page.locator('html[data-enhanced]').waitFor()
  await page.waitForFunction(() =>
    document
      .querySelector('[role="tab"][aria-selected="true"]')
      ?.textContent?.includes('Overview'),
  )
  assert.equal(await csOverview.getAttribute('aria-selected'), 'true')

  // P2-M03: Print mode keeps closed disclosures AND all Engineering walkthrough descendants visible
  for (const printSlug of ['barion', 'pcosina']) {
    await page.goto(`${origin}/projects/${printSlug}`)
    await page.locator('html[data-enhanced]').waitFor()
    assert.equal(
      await page.locator('.scenario-disclosure').getAttribute('open'),
      null,
    )
    await page.emulateMedia({ media: 'print' })
    const printDisplays = await page
      .locator('.case-panel')
      .evaluateAll((els) => els.map((el) => getComputedStyle(el).display))
    assert(
      printDisplays.every((d) => d !== 'none'),
      `Print hid case panels: ${JSON.stringify(printDisplays)}`,
    )
    assert.equal(
      await page
        .locator('.case-destinations-bar')
        .evaluate((el) => getComputedStyle(el).display),
      'none',
    )
    assert.equal(
      await page
        .locator('.scenario-controls')
        .evaluate((el) => getComputedStyle(el).display),
      'none',
    )
    for (const sel of [
      '.scenario-disclosure',
      '#walkthrough',
      '.scenario-map',
      '.scenario-result',
      '.scenario-notes',
      '.scenario-notes p',
      '#walkthrough a[target="_blank"]',
    ]) {
      assert(
        await page.locator(sel).first().isVisible(),
        `${printSlug}: print hid substantive engineering content (${sel})`,
      )
    }
    await page.emulateMedia({ media: 'screen' })
    await page.waitForFunction(
      () =>
        document.querySelector('.scenario-disclosure')?.getAttribute('open') ===
        null,
      null,
      { timeout: 2000 },
    )
  }

  // P2-M05: Mobile case-study compact initial position, sticky persistence, deep links & 32px root
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(`${origin}/projects/barion`)
  await page.locator('html[data-enhanced]').waitFor()
  const mobileBarInitial = await page
    .locator('.case-destinations-bar')
    .evaluate((el) => {
      const r = el.getBoundingClientRect()
      return { top: r.top, bottom: r.bottom }
    })
  assert(
    mobileBarInitial.top >= 70 && mobileBarInitial.bottom < 420,
    `Mobile destination bar not discoverable above fold: ${JSON.stringify(mobileBarInitial)}`,
  )
  await csEngineering.click()
  await page.evaluate(() => window.scrollBy(0, 1400))
  const mobileBarStuck = await page
    .locator('.case-destinations-bar')
    .evaluate((el) => {
      const r = el.getBoundingClientRect()
      return {
        top: r.top,
        bottom: r.bottom,
        overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
      }
    })
  assert(
    !mobileBarStuck.overflow &&
      mobileBarStuck.top >= 70 &&
      mobileBarStuck.top <= 76,
    `Mobile destination bar failed to stick below site header: ${JSON.stringify(mobileBarStuck)}`,
  )
  await csExperience.click()
  const experienceTop = await page
    .locator('#product h2')
    .evaluate((el) => el.getBoundingClientRect().top)
  assert(
    experienceTop >= 115 && experienceTop <= 360,
    `Switching tabs while scrolled did not bring Experience content cleanly below sticky bars: ${experienceTop}`,
  )

  await page.goto(`${origin}/projects/barion#engineering`)
  await page.locator('html[data-enhanced]').waitFor()
  const anchoredHeadingTop = await page
    .locator('#engineering h2')
    .evaluate((el) => el.getBoundingClientRect().top)
  assert(
    anchoredHeadingTop >= 115,
    `Deep-link heading occluded behind mobile sticky bars: ${anchoredHeadingTop}`,
  )

  await page.setViewportSize({ width: 667, height: 320 })
  assert.equal(
    await page
      .locator('.case-destinations-bar')
      .evaluate((el) => getComputedStyle(el).position),
    'static',
    'Short landscape kept sticky bar',
  )

  // Enlarged 32px root on mobile must wrap cleanly without horizontal overflow
  await page.setViewportSize({ width: 390, height: 844 })
  await page.evaluate(() => {
    document.documentElement.style.fontSize = '32px'
  })
  const enlargedOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth + 1,
  )
  assert(
    !enlargedOverflow,
    '32px root mobile case study overflowed horizontally',
  )
  await page.evaluate(() => {
    document.documentElement.style.fontSize = ''
  })

  // No-JS keeps all 3 case study panels readable and shows nojs jump links
  const noJsCtx = await page
    .context()
    .browser()
    .newContext({ javaScriptEnabled: false })
  try {
    const noJsPage = await noJsCtx.newPage()
    await noJsPage.goto(`${origin}/projects/barion`)
    const noJsDisplays = await noJsPage
      .locator('.case-panel')
      .evaluateAll((els) => els.map((el) => getComputedStyle(el).display))
    assert(
      noJsDisplays.every((d) => d !== 'none'),
      `No-JS hid case panels: ${JSON.stringify(noJsDisplays)}`,
    )
    assert(await noJsPage.locator('.case-nojs-jumps').isVisible())
    assert(await noJsPage.locator('.revision-ledger').isVisible())
  } finally {
    await noJsCtx.close()
  }

  assert.deepEqual(errors, [])
  assert.deepEqual(failures, [])

  return {
    explorerChunkFailureAndRetry: 'pass',
    runtimeRenderFailureAndRetry: 'pass',
    catalogFilteringAndScrollPreservation: 'pass',
    quickExploreDesktopAndMobile: 'pass',
    quickExploreAndCaseMediaCaptionRecovery: 'pass',
    resetOutcomesAndTimeoutRecovery: 'pass',
    iframeEscapeAndInnerModalPriority: 'pass',
    printEngineeringPreservation: 'pass',
    deploymentRevisionHonesty: 'pass',
    mobileStickyNavigationAndDeepLinks: 'pass',
    errors: 0,
    failures: 0,
  }
}
