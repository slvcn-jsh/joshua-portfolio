/* eslint-disable @typescript-eslint/no-unused-expressions */
;async (page) => {
  const origin = 'http://127.0.0.1:4173'
  const assert = (condition, message) => {
    if (!condition) throw new Error(message)
  }
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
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
  let layouts = 0
  for (const width of [320, 360, 390, 768, 1024, 1280, 1366, 1440, 1920]) {
    await page.setViewportSize({ width, height: 1000 })
    await page.goto(origin)
    await page.locator('html[data-enhanced]').waitFor()
    const layout = await page.evaluate(() => {
      const rect = (selector) =>
        document.querySelector(selector).getBoundingClientRect().toJSON()
      return {
        intro: rect('.home-introduction'),
        name: rect('#intro-title'),
        info: rect('.intro-context'),
        work: rect('.showcase'),
        overflow: document.documentElement.scrollWidth > innerWidth,
        rightGutter: innerWidth - rect('.showcase').right,
      }
    })
    assert(
      !layout.overflow && layout.info.top >= layout.name.bottom,
      'Intro order/overflow: ' + width,
    )
    assert(
      width >= 1280
        ? layout.work.left >= layout.intro.right &&
            Math.abs(layout.work.top - layout.intro.top) < 2
        : layout.work.top >= layout.intro.bottom,
      'Home grid: ' + JSON.stringify({ width, layout }),
    )
    if (width === 1366 || width === 1440) {
      assert(
        layout.rightGutter >= 24,
        `Right gutter below 24px at ${width}px: ${layout.rightGutter}`,
      )
    }
    const density = await page.evaluate(() => ({
      cardCount: document.querySelectorAll('.showcase-card').length,
      retiredControls: document.querySelectorAll(
        '.showcase-selector, .showcase-slide, [data-rotating], .showcase-detail',
      ).length,
      supportingColumns: getComputedStyle(
        document.querySelector('.showcase-supporting'),
      ).gridTemplateColumns.split(' ').length,
      compactColumns: getComputedStyle(
        document.querySelector('.showcase-compact'),
      ).gridTemplateColumns.split(' ').length,
    }))
    assert(
      density.cardCount === 6 && density.retiredControls === 0,
      'Home density: ' + JSON.stringify({ width, density }),
    )
    if (width >= 768) {
      assert(
        density.supportingColumns === 2 && density.compactColumns === 3,
        'Home 1+2+3 tier columns mismatch at ' +
          width +
          ': ' +
          JSON.stringify(density),
      )
    } else {
      assert(
        density.supportingColumns === 1 && density.compactColumns === 1,
        'Home mobile stack mismatch at ' +
          width +
          ': ' +
          JSON.stringify(density),
      )
    }
    if (width === 390 || width === 1440 || width === 1920)
      await page.screenshot({
        path: `output/playwright/layout-home-${width}.png`,
        fullPage: true,
      })
    layouts++
  }

  // Verify exact target desktop viewports (1366x768, 1440x900) keep all 6 identities
  // and primary actions visible inside the initial fold across themes and sidebar states.
  const desktopStates = []
  for (const [w, h] of [
    [1366, 768],
    [1440, 900],
  ]) {
    for (const [theme, sidebar] of [
      ['light', 'expanded'],
      ['dark', 'expanded'],
      ['light', 'collapsed'],
    ]) {
      await page.setViewportSize({ width: w, height: h })
      await page.goto(origin)
      await page.locator('html[data-enhanced]').waitFor()
      await page.evaluate((t) => {
        localStorage.setItem('portfolio-theme', t)
        window.dispatchEvent(
          new CustomEvent('portfolio-theme-change', { detail: t }),
        )
      }, theme)
      await page.locator(`html[data-theme="${theme}"]`).waitFor()
      const collapsedNow = await page.evaluate(
        () => document.documentElement.dataset.sidebar === 'collapsed',
      )
      if (sidebar === 'collapsed' && !collapsedNow) {
        await page
          .getByRole('button', { name: 'Collapse sidebar', exact: true })
          .click()
        await page.waitForFunction(
          () =>
            document.querySelector('.portfolio-sidebar').getBoundingClientRect()
              .width === 80,
        )
      } else if (sidebar === 'expanded' && collapsedNow) {
        await page
          .getByRole('button', { name: 'Expand sidebar', exact: true })
          .click()
        await page.waitForFunction(
          () =>
            document.querySelector('.portfolio-sidebar').getBoundingClientRect()
              .width === 240,
        )
      }
      const composition = await page.evaluate(async () => {
        await document.fonts.ready
        await Promise.all(
          [...document.querySelectorAll('.showcase-capture img')]
            .filter((img) => img.loading === 'eager' || img.complete)
            .map((img) => img.decode().catch(() => {})),
        )
        window.scrollTo({ top: 0, behavior: 'instant' })
        const vh = window.innerHeight
        const vw = window.innerWidth
        const intro = document
          .querySelector('.home-introduction')
          .getBoundingClientRect()
        const showcase = document
          .querySelector('.showcase')
          .getBoundingClientRect()
        const sidebarRect = document
          .querySelector('.portfolio-sidebar')
          .getBoundingClientRect()
        const sidebarBottom = document
          .querySelector('.sidebar-bottom')
          .getBoundingClientRect()
        const items = [
          'pcosina',
          'barion',
          'procura',
          'focusloop',
          'freshkeep',
          'resolveops',
        ].map((slug) => {
          const card = document.querySelector(`#showcase-${slug}`)
          const h3 = card.querySelector('h3')
          const action = card.querySelector(
            slug === 'pcosina'
              ? '.showcase-explore-cta'
              : 'a[href^="/projects/"]',
          )
          const hRect = h3.getBoundingClientRect()
          const aRect = action.getBoundingClientRect()
          const style = getComputedStyle(card)
          return {
            slug,
            visible:
              style.visibility !== 'hidden' &&
              parseFloat(style.opacity) > 0 &&
              !card.hasAttribute('inert'),
            fontPx: parseFloat(getComputedStyle(h3).fontSize),
            headingBottom: hRect.bottom,
            actionBottom: aRect.bottom,
            headingInViewport:
              hRect.top >= 0 &&
              hRect.bottom <= vh &&
              hRect.left >= 0 &&
              hRect.right <= vw,
            actionInViewport:
              aRect.top >= 0 &&
              aRect.bottom <= vh &&
              aRect.left >= 0 &&
              aRect.right <= vw &&
              aRect.width > 0 &&
              aRect.height > 0,
            nestedScroll: card.scrollHeight > card.clientHeight + 2,
          }
        })
        return {
          overflow: document.documentElement.scrollWidth > vw,
          introLeft: intro.left - sidebarRect.right,
          rightGutter: vw - showcase.right,
          sidebarFits: sidebarBottom.bottom <= vh,
          items,
        }
      })
      assert(
        !composition.overflow &&
          composition.introLeft >= 24 &&
          composition.rightGutter >= 24 &&
          composition.sidebarFits,
        `Desktop shell/gutter regression (${w}x${h} ${theme}/${sidebar}): ${JSON.stringify(composition)}`,
      )
      for (const item of composition.items) {
        assert(
          item.visible &&
            item.fontPx >= 14 &&
            item.headingInViewport &&
            item.actionInViewport &&
            !item.nestedScroll,
          `First-viewport composition failure for ${item.slug} at ${w}x${h} (${theme}/${sidebar}): ${JSON.stringify(item)}`,
        )
      }
      desktopStates.push({ viewport: `${w}x${h}`, theme, sidebar })
    }
  }
  await page.evaluate(() => {
    localStorage.setItem('portfolio-theme', 'light')
    window.dispatchEvent(
      new CustomEvent('portfolio-theme-change', { detail: 'light' }),
    )
    if (document.documentElement.dataset.sidebar === 'collapsed') {
      document.documentElement.dataset.sidebar = 'expanded'
      localStorage.setItem('portfolio-sidebar', 'expanded')
      window.dispatchEvent(new Event('portfolio-sidebar-change'))
    }
  })

  // Large root text reflow check on narrow mobile (390x844 at 32px root).
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(origin)
  await page.locator('html[data-enhanced]').waitFor()
  const enlargedMobile = await page.evaluate(() => {
    document.documentElement.style.fontSize = '32px'
    const langLinks = [...document.querySelectorAll('.primary-technologies a')]
    return {
      overflow: document.documentElement.scrollWidth > window.innerWidth,
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
      maxLangRight: Math.max(
        ...langLinks.map((a) => a.getBoundingClientRect().right),
      ),
    }
  })
  assert(
    !enlargedMobile.overflow && enlargedMobile.maxLangRight <= 390,
    `Mobile 32px-root overflow: ${JSON.stringify(enlargedMobile)}`,
  )

  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.goto(origin)
  await page.locator('html[data-enhanced]').waitFor()
  const trigger = page.locator('#showcase-pcosina .quick-explore-trigger')
  await trigger.click()
  let dialog = await waitForLoadedQuickExplore(page)
  await page.addScriptTag({ path: 'node_modules/axe-core/axe.min.js' })
  const previewViolations = await page.evaluate(async () =>
    (
      await window.axe.run(
        document.querySelector(
          'dialog.quick-explore-dialog[open]:not([aria-busy="true"])',
        ),
      )
    ).violations.map((v) => v.id),
  )
  assert(
    !previewViolations.length,
    'Quick explore dialog accessibility: ' + previewViolations,
  )
  await dialog.getByRole('tab', { name: 'Watch', exact: true }).click()
  await dialog.locator('video').waitFor()
  await dialog.getByRole('tab', { name: 'Try', exact: true }).click()
  assert(
    (await dialog.locator('video').count()) === 0,
    'Quick explore video stays unmounted outside Watch tab',
  )
  await page.keyboard.press('Escape')
  await dialog.waitFor({ state: 'detached' })
  assert(
    await trigger.evaluate((el) => el === document.activeElement),
    'Quick explore focus return failed',
  )
  await page.keyboard.press('Enter')
  dialog = await waitForLoadedQuickExplore(page)
  await page.screenshot({ path: 'output/playwright/quick-explore-desktop.png' })
  await page.keyboard.press('Escape')
  await dialog.waitFor({ state: 'detached' })
  const barion = page.locator('#showcase-barion .quick-explore-trigger')
  await barion.click()
  dialog = await waitForLoadedQuickExplore(page)
  await dialog.getByRole('tab', { name: 'Watch', exact: true }).click()
  await dialog.locator('video').evaluate(async (el) => {
    el.muted = true
    await el.play()
  })
  await page.waitForFunction(
    () =>
      document.querySelector('.quick-explore-dialog[open] video')?.currentTime >
      0.1,
  )
  await page.keyboard.press('Escape')
  await dialog.waitFor({ state: 'detached' })
  assert(
    (await page.locator('.quick-explore-dialog[open] video').count()) === 0,
    'Quick explore recording remains mounted after Escape',
  )
  for (const verifiedSlug of ['barion', 'procura', 'resolveops']) {
    const demoLink = page
      .locator(`#showcase-${verifiedSlug}`)
      .getByRole('link', { name: /Live demo/ })
    assert(
      (await demoLink.count()) === 1 &&
        (await demoLink.getAttribute('target')) === '_blank' &&
        (await demoLink.getAttribute('rel'))?.includes('noopener'),
      'Verified live demo link missing on Home: ' + verifiedSlug,
    )
  }
  for (const unverifiedSlug of ['pcosina', 'focusloop', 'freshkeep']) {
    assert(
      (await page
        .locator(`#showcase-${unverifiedSlug}`)
        .getByRole('link', { name: /Live demo/ })
        .count()) === 0,
      'Unverified live demo link appeared on Home: ' + unverifiedSlug,
    )
  }

  await page.goto(origin + '/projects')
  await page.locator('html[data-enhanced]').waitFor()
  const card = page.locator('.collection-card.pcosina')
  const cardTrigger = card.locator('.quick-explore-trigger')
  const assertCollectionDialogGeometry = async (targetDialog, phaseLabel) => {
    const geom = await targetDialog.evaluate((el) => {
      const r = el.getBoundingClientRect()
      return {
        connected: el.isConnected,
        ariaBusy: el.getAttribute('aria-busy'),
        width: r.width,
        height: r.height,
        left: r.left,
        top: r.top,
        right: r.right,
        bottom: r.bottom,
        innerWidth,
        innerHeight,
      }
    })
    assert(
      geom.connected &&
        geom.ariaBusy !== 'true' &&
        geom.width > 300 &&
        geom.height > 400 &&
        geom.left >= 0 &&
        geom.top >= 0 &&
        geom.right <= geom.innerWidth + 1 &&
        geom.bottom <= geom.innerHeight + 1,
      `Collection quick explore outside viewport (${phaseLabel}): ${JSON.stringify(geom)}`,
    )
  }
  await cardTrigger.click()
  dialog = await waitForLoadedQuickExplore(page)
  await assertCollectionDialogGeometry(dialog, 'cold-open')
  await page.screenshot({
    path: 'output/playwright/collection-quick-explore.png',
  })
  await page.keyboard.press('Escape')
  await dialog.waitFor({ state: 'detached' })
  // Subsequent open (cached module path) must also stay connected inside viewport and restore focus.
  await cardTrigger.click()
  dialog = await waitForLoadedQuickExplore(page)
  await assertCollectionDialogGeometry(dialog, 'subsequent-open')
  await page.keyboard.press('Escape')
  await dialog.waitFor({ state: 'detached' })
  assert(
    await cardTrigger.evaluate((el) => el === document.activeElement),
    'Collection quick explore focus return failed',
  )
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(origin)
  await page.locator('html[data-enhanced]').waitFor()
  await barion.click()
  dialog = await waitForLoadedQuickExplore(page)
  await dialog.getByRole('tab', { name: 'Watch', exact: true }).click()
  await dialog.locator('video').waitFor()
  assert(
    await dialog.locator('video').evaluate((el) => el.paused),
    'Reduced-motion recording autoplays',
  )
  await page.keyboard.press('Escape')
  await dialog.waitFor({ state: 'detached' })
  await page.emulateMedia({ reducedMotion: 'no-preference' })

  const mobile = await page
    .context()
    .browser()
    .newContext({ hasTouch: true, viewport: { width: 390, height: 844 } })
  try {
    const touchPage = await mobile.newPage()
    await touchPage.goto(origin)
    await touchPage.locator('html[data-enhanced]').waitFor()
    const touchButton = touchPage.locator(
      '#showcase-pcosina .quick-explore-trigger',
    )
    await touchButton.scrollIntoViewIfNeeded()
    await touchButton.tap()
    const touchDialog = await waitForLoadedQuickExplore(touchPage)
    await touchDialog
      .getByRole('button', { name: 'Close PCOSina quick explore', exact: true })
      .tap()
    await touchDialog.waitFor({
      state: 'detached',
    })
  } finally {
    await mobile.close()
  }

  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 1000 })
    await page.goto(origin + '/skills')
    const grid = await page.locator('.skills-list').evaluate((el) => ({
      columns: getComputedStyle(el).gridTemplateColumns.split(' ').length,
      overflow: document.documentElement.scrollWidth > innerWidth,
    }))
    assert(
      !grid.overflow && grid.columns === (width < 768 ? 1 : 2),
      'Skills grid: ' + width,
    )
    await page.screenshot({
      path: `output/playwright/layout-skills-${width}.png`,
      fullPage: true,
    })
    await page.goto(origin + '/resume')
    assert(
      (await page.locator('.resume-obscured').count()) === 0 &&
        (await page.locator('.resume-preview img').count()) === 1,
      'Readable resume preview missing or obscured overlay remains',
    )
    assert(
      await page
        .locator('.resume-preview img')
        .evaluate((img) => img.complete && img.naturalWidth > 0),
      'Resume preview image did not decode cleanly',
    )
    assert(
      (await page.locator('main a[download]').count()) === 1,
      'Expected exactly one download button on /resume',
    )
    await page.screenshot({
      path: `output/playwright/layout-resume-${width}.png`,
      fullPage: true,
    })
  }

  let sent = 0
  let mode = 'error'
  let payload
  await page.route('https://formsubmit.co/**', async (route) => {
    assert(
      route.request().url().includes('/ajax/'),
      'JS submission navigated away',
    )
    sent++
    payload = route.request().postDataJSON()
    if (mode === 'offline') return route.abort('failed')
    if (mode === 'invalid')
      return route.fulfill({
        status: 502,
        contentType: 'text/html',
        body: 'Bad gateway',
      })
    if (mode === 'rate') return route.fulfill({ status: 429, body: '' })
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(
        mode === 'success'
          ? { success: 'true', message: 'The form was submitted successfully.' }
          : mode === 'activation'
            ? { success: 'true', message: 'Please activate your form.' }
            : { success: 'false', message: 'Service unavailable' },
      ),
    })
  })
  await page.goto(origin + '/contact')
  assert(
    (await page.locator('main form').count()) === 0,
    'Duplicate contact composer remains',
  )
  assert(
    (await page.locator('.message-form').count()) === 0,
    'Feedback mounted before first use',
  )
  await page
    .getByRole('button', { name: 'Send a message', exact: true })
    .click()
  const form = page.locator('.feedback-dialog .message-form')
  const draft = 'Please keep the project previews easy to find and accessible.'
  await form.getByLabel('Your message', { exact: true }).fill(draft)
  await form.getByLabel(/Your email/).fill('visitor@example.com')
  await page.keyboard.press('Escape')
  await page
    .getByRole('button', { name: 'Send a message', exact: true })
    .click()
  assert(
    (await form.getByLabel('Your message', { exact: true }).inputValue()) ===
      draft,
    'Closing feedback discarded draft',
  )
  assert(
    (await page.locator('.message-form').count()) === 1,
    'More than one message composer mounted',
  )
  for (const nextMode of [
    'error',
    'invalid',
    'offline',
    'rate',
    'activation',
  ]) {
    mode = nextMode
    await form
      .getByRole('button', { name: 'Send message', exact: true })
      .click()
    await form.getByRole('alert').filter({ hasText: /./ }).waitFor()
    assert(
      (await form.getByLabel('Your message', { exact: true }).inputValue()) ===
        draft,
      'Error lost the draft: ' + mode,
    )
    assert(
      (await page
        .getByRole('heading', { name: 'Thanks for the thought.' })
        .count()) === 0,
      'False success: ' + mode,
    )
  }
  mode = 'success'
  await form.getByRole('button', { name: 'Send message', exact: true }).click()
  await page.getByRole('heading', { name: 'Thanks for the thought.' }).waitFor()
  assert(
    payload.message === draft &&
      payload.email === 'visitor@example.com' &&
      payload._replyto === payload.email,
    'Feedback payload changed',
  )
  assert(page.url() === origin + '/contact', 'Feedback left the site')
  await page.getByRole('button', { name: /Send another message/ }).click()
  assert(
    (await form.getByLabel('Your message', { exact: true }).inputValue()) ===
      '',
    'Send another does not reset',
  )
  await page.keyboard.press('Escape')
  await page
    .getByRole('button', { name: 'Send a message', exact: true })
    .click()
  const modal = page.locator('.feedback-dialog')
  await modal.getByLabel('Your message', { exact: true }).fill(draft)
  await modal.getByRole('button', { name: 'Send message', exact: true }).click()
  await modal
    .getByRole('heading', { name: 'Thanks for the thought.' })
    .waitFor()
  assert(
    !payload.email && !payload._replyto,
    'Optional reply address not optional',
  )
  await page.keyboard.press('Escape')
  assert(!errors.length, errors.join('\n'))
  return {
    layouts,
    desktopFirstFoldStates: desktopStates.length,
    enlargedMobileReflow: 'pass',
    holdKeyboardAndTouchPreview: 'pass',
    recordingAndReducedMotion: 'pass',
    skillsAndObscuredResume: 'pass',
    feedbackSuccessAndFiveFailureModes: 'pass',
    singleLazyComposer: 'pass',
    mockedSubmissions: sent,
    realEmailsSent: 0,
    errors,
  }
}
