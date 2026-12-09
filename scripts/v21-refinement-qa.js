/* eslint-disable @typescript-eslint/no-unused-expressions */
;async (page) => {
  const assert = (cond, msg) => {
    if (!cond) throw new Error(msg)
  }
  const origin = 'http://127.0.0.1:4173'
  const errors = []
  page.on('pageerror', (err) => errors.push(err.message))

  const slugs = [
    'pcosina',
    'barion',
    'procura',
    'focusloop',
    'freshkeep',
    'resolveops',
  ]

  // 1. Batch A & Zero-eager-video network contract on Home and Projects
  const initialVideoRequests = []
  page.on('request', (req) => {
    if (/\.mp4(?:$|\?)/i.test(req.url())) {
      initialVideoRequests.push(req.url())
    }
  })

  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto(origin + '/')
  await page.locator('html[data-enhanced]').waitFor()

  assert(
    (await page.locator('#intro-title').innerText()).trim() ===
      'Joshua Salvacion',
    'Home H1 must be Joshua Salvacion',
  )
  assert(
    (await page.locator('.intro-links').count()) === 0,
    'Redundant .intro-links row must be removed on Home',
  )
  assert(
    (await page.locator('footer a.footer-name[href="/"]').count()) === 1 &&
      (await page.locator('footer .footer-links a').count()) === 4 &&
      JSON.stringify(
        await page.locator('footer .footer-links a').evaluateAll((els) =>
          els.map((el) => ({
            text: el.textContent
              .replace(/\s*\(opens in a new tab\)/i, '')
              .trim(),
            href: el.getAttribute('href'),
            target: el.getAttribute('target'),
            rel: el.getAttribute('rel'),
            iconHidden: [...el.querySelectorAll('svg, img.brand-icon')].every(
              (icon) => icon.getAttribute('aria-hidden') === 'true',
            ),
          })),
        ),
      ) ===
        JSON.stringify([
          {
            text: 'Email',
            href: 'mailto:salvacion.jsh@gmail.com',
            target: null,
            rel: null,
            iconHidden: true,
          },
          {
            text: 'GitHub',
            href: 'https://github.com/slvcn-jsh',
            target: '_blank',
            rel: 'noopener noreferrer',
            iconHidden: true,
          },
          {
            text: 'LinkedIn',
            href: 'https://www.linkedin.com/in/joshua-salvacion/',
            target: '_blank',
            rel: 'noopener noreferrer',
            iconHidden: true,
          },
          {
            text: 'Contact',
            href: '/contact',
            target: null,
            rel: null,
            iconHidden: true,
          },
        ]),
    'Footer must expose compact identity and single Email, GitHub, LinkedIn, Contact link group',
  )
  assert(
    (await page.locator('footer .feedback-trigger').count()) === 0,
    'Feedback trigger must not be in footer',
  )
  assert(
    initialVideoRequests.length === 0 &&
      (await page.locator('video, iframe').count()) === 0,
    'Home initial load mounted eager video/iframe or requested .mp4',
  )
  for (const compactSlug of ['focusloop', 'freshkeep', 'resolveops']) {
    assert(
      (await page
        .locator(`#showcase-${compactSlug} .showcase-teaser`)
        .count()) === 0,
      `Compact Home card ${compactSlug} must stay compact without teaser`,
    )
  }

  // Every card has exactly one .card-primary-link
  for (const slug of slugs) {
    const primaryLinks = page.locator(`#showcase-${slug} .card-primary-link`)
    assert(
      (await primaryLinks.count()) === 1,
      `Home ${slug} must have 1 primary link`,
    )
    assert(
      (await primaryLinks.getAttribute('href')) === `/projects/${slug}`,
      `Home ${slug} primary href mismatch`,
    )
  }

  // Click card surface (at summary coordinates) -> navigates natively via stretched .card-primary-link::after
  for (const slug of ['pcosina', 'focusloop']) {
    await page.goto(origin + '/')
    await page.locator('html[data-enhanced]').waitFor()
    const box = await page
      .locator(`#showcase-${slug} .showcase-summary`)
      .boundingBox()
    assert(box, `Missing boundingBox for ${slug} summary`)
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
    await page.waitForURL(`${origin}/projects/${slug}`)
  }

  // Secondary actions do not trigger primary navigation
  await page.goto(origin + '/')
  await page.locator('html[data-enhanced]').waitFor()
  await page.locator('#showcase-barion .quick-explore-trigger').click()
  await page.locator('.quick-explore-dialog[open]').waitFor()
  assert(
    new URL(page.url()).pathname === '/',
    'Quick explore secondary button navigated away from Home',
  )
  await page.keyboard.press('Escape')

  // Modifier click on primary link opens new tab cleanly without altering current page URL
  const [popup] = await Promise.all([
    page.context().waitForEvent('page'),
    page
      .locator('#showcase-barion .card-primary-link')
      .click({ modifiers: ['Control'] }),
  ])
  await popup.waitForLoadState('domcontentloaded')
  assert(
    new URL(popup.url()).pathname === '/projects/barion',
    'Ctrl+Click primary link failed to open case study tab',
  )
  await popup.close()
  assert(
    new URL(page.url()).pathname === '/',
    'Current tab navigated on Ctrl+Click',
  )

  // 2. Contact modal interactions + mocked submission
  await page.goto(origin + '/contact')
  await page.locator('html[data-enhanced]').waitFor()
  assert(
    (await page.locator('a[href="mailto:salvacion.jsh@gmail.com"]').count()) >=
      1 &&
      (await page.getByRole('button', { name: /Copy email/ }).count()) === 1,
    'Contact direct actions missing',
  )
  const trigger = page.getByRole('button', {
    name: 'Send a message',
    exact: true,
  })
  await trigger.click()
  await page.locator('dialog.feedback-dialog[open]').waitFor()
  await page.getByLabel('Your message', { exact: true }).fill('hi')
  await page.getByRole('button', { name: 'Send message', exact: true }).click()
  await page.locator('.feedback-dialog [role="alert"]').waitFor()
  await page.route('https://formsubmit.co/ajax/**', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ success: 'true', message: 'Sent' }),
    }),
  )
  await page
    .getByLabel('Your message', { exact: true })
    .fill('Checking V2.1 contact form modal delivery path.')
  await page.getByRole('button', { name: 'Send message', exact: true }).click()
  await page.getByRole('heading', { name: 'Thanks for the thought.' }).waitFor()
  await page.keyboard.press('Escape')
  assert(
    await trigger.evaluate((el) => el === document.activeElement),
    'Escape did not restore focus to Send a message button',
  )

  // 3. Batch C Motion Teaser playback, concurrency, QuickExplore stop, offscreen pause & error recovery
  await page.goto(origin + '/')
  await page.locator('html[data-enhanced]').waitFor()

  // PCOSina historical preview badge
  assert(
    (await page.locator('#showcase-pcosina .teaser-badge').innerText()) ===
      'Historical preview · 7.5s',
    'PCOSina historical badge missing',
  )

  // Play PCOSina -> starts lazily without navigating
  const pcosinaToggle = page.locator('#showcase-pcosina .teaser-toggle')
  await pcosinaToggle.click()
  await page.locator('#showcase-pcosina video').waitFor()
  assert(
    (await pcosinaToggle.getAttribute('aria-pressed')) === 'true' &&
      new URL(page.url()).pathname === '/',
    'Play preview navigated or failed to mark aria-pressed',
  )

  // Start Barion -> automatically pauses PCOSina (single active teaser)
  const barionToggle = page.locator('#showcase-barion .teaser-toggle')
  await barionToggle.click()
  await page.locator('#showcase-barion video').waitFor()
  assert(
    (await page.locator('video').count()) === 1 &&
      (await pcosinaToggle.getAttribute('aria-pressed')) === 'false' &&
      (await barionToggle.getAttribute('aria-pressed')) === 'true',
    'Starting second teaser did not enforce single active playback',
  )

  // Opening Quick explore stops active teaser
  await page.locator('#showcase-procura .quick-explore-trigger').click()
  await page.locator('.quick-explore-dialog[open]').waitFor()
  assert(
    (await barionToggle.getAttribute('aria-pressed')) === 'false' &&
      (await page.locator('#showcase-barion video').count()) === 0,
    'Quick explore did not stop active teaser',
  )
  await page.keyboard.press('Escape')

  // Projects catalog: zero initial .mp4, filter clears playback, offscreen pause, card click
  const catalogCtx = await page.context().browser().newContext()
  try {
    const cPage = await catalogCtx.newPage()
    const catalogMp4s = []
    cPage.on('request', (req) => {
      if (/\.mp4(?:$|\?)/i.test(req.url())) catalogMp4s.push(req.url())
    })
    await cPage.setViewportSize({ width: 1280, height: 800 })
    await cPage.goto(origin + '/projects')
    await cPage.locator('html[data-enhanced]').waitFor()
    assert(
      catalogMp4s.length === 0 &&
        (await cPage.locator('video').count()) === 0 &&
        (await cPage.locator('.collection-card .showcase-teaser').count()) ===
          6,
      'Projects page failed lazy poster initialization for 6 teasers',
    )
    for (const slug of slugs) {
      const links = cPage.locator(`.collection-card.${slug} .card-primary-link`)
      assert(
        (await links.count()) === 1,
        `Projects ${slug} must have 1 primary link`,
      )
    }

    // Play PCOSina on Projects, then scroll down offscreen -> IntersectionObserver stops it
    const projPcosina = cPage.locator('.collection-card.pcosina .teaser-toggle')
    await projPcosina.click()
    await cPage.locator('.collection-card.pcosina video').waitFor()
    await cPage.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
    await cPage.waitForFunction(
      () =>
        document
          .querySelector('.collection-card.pcosina .showcase-teaser')
          ?.getAttribute('data-playing') === 'false',
    )

    // Filter stops active playback cleanly
    await cPage.evaluate(() => window.scrollTo(0, 0))
    const projProcura = cPage.locator('.collection-card.procura .teaser-toggle')
    await projProcura.click()
    await cPage.locator('.collection-card.procura video').waitFor()
    await cPage.getByRole('button', { name: 'Android 3', exact: true }).click()
    assert(
      (await cPage.locator('.collection-card').count()) === 3 &&
        (await cPage.locator('video').count()) === 0,
      'Platform filter transition left stale video active',
    )
    await cPage.getByRole('button', { name: 'All 6', exact: true }).click()
    assert(
      (await cPage.locator('.collection-card').count()) === 6,
      'Reset to All filter failed',
    )

    // Media error fallback retains poster + Case study navigation
    await cPage.route('**/showcase-teasers/barion/teaser.mp4', (route) =>
      route.abort('failed'),
    )
    await cPage.locator('.collection-card.barion .teaser-toggle').click()
    await cPage.locator('.collection-card.barion .teaser-status').waitFor()
    assert(
      (await cPage
        .locator('.collection-card.barion .teaser-poster')
        .isVisible()) &&
        (await cPage
          .locator('.collection-card.barion .card-primary-link')
          .isVisible()),
      'Teaser error recovery hid poster or broke primary link',
    )
  } finally {
    await catalogCtx.close()
  }

  // 4. Responsive overflow + 1366x768 & 1440x900 first viewport in Light & Dark
  for (const [w, h] of [
    [320, 568],
    [360, 800],
    [390, 844],
    [768, 1024],
    [1024, 768],
    [1366, 768],
    [1440, 900],
  ]) {
    await page.setViewportSize({ width: w, height: h })
    for (const theme of ['light', 'dark']) {
      await page.goto(origin + '/')
      await page.locator('html[data-enhanced]').waitFor()
      await page.evaluate(
        (detail) =>
          window.dispatchEvent(
            new CustomEvent('portfolio-theme-change', { detail }),
          ),
        theme,
      )
      await page.locator(`html[data-theme="${theme}"]`).waitFor()
      const check = await page.evaluate((checkFold) => {
        const overflow =
          document.documentElement.scrollWidth > window.innerWidth
        if (!checkFold) return { overflow, items: [] }
        const items = [
          'pcosina',
          'barion',
          'procura',
          'focusloop',
          'freshkeep',
          'resolveops',
        ].map((slug) => {
          const card = document.querySelector(`#showcase-${slug}`)
          const h3 = card.querySelector('h3').getBoundingClientRect()
          const cta = card
            .querySelector('.card-primary-link')
            .getBoundingClientRect()
          return {
            slug,
            inFold:
              h3.bottom <= window.innerHeight &&
              cta.bottom <= window.innerHeight,
          }
        })
        return { overflow, items }
      }, w >= 1366)
      assert(!check.overflow, `Horizontal overflow at ${w}x${h} (${theme})`)
      for (const item of check.items) {
        assert(
          item.inFold,
          `${item.slug} fell below first desktop viewport at ${w}x${h} (${theme})`,
        )
      }
    }
  }

  // 5. Reduced motion starts static & permits explicit opt-in play
  const rmCtx = await page
    .context()
    .browser()
    .newContext({
      reducedMotion: 'reduce',
      viewport: { width: 1280, height: 800 },
    })
  try {
    const rmPage = await rmCtx.newPage()
    await rmPage.goto(origin + '/')
    await rmPage.locator('html[data-enhanced]').waitFor()
    assert(
      (await rmPage.locator('video').count()) === 0,
      'Reduced motion loaded eager video',
    )
    await rmPage.locator('#showcase-barion .teaser-toggle').click()
    await rmPage.locator('#showcase-barion video').waitFor()
  } finally {
    await rmCtx.close()
  }

  // 6. No-JS: poster & primary links intact, dead teaser toggle hidden
  const noJsCtx = await page
    .context()
    .browser()
    .newContext({
      javaScriptEnabled: false,
      viewport: { width: 1280, height: 800 },
    })
  try {
    const njPage = await noJsCtx.newPage()
    await njPage.goto(origin + '/')
    assert(
      (await njPage.locator('#showcase-pcosina .teaser-poster').isVisible()) &&
        (await njPage.locator('#showcase-pcosina .teaser-toggle').isHidden()),
      'No-JS exposed dead teaser button or hid poster',
    )
    await njPage.locator('#showcase-barion .card-primary-link').click()
    await njPage.waitForURL(`${origin}/projects/barion`)
  } finally {
    await noJsCtx.close()
  }

  // 7. Batch D — CS Expo 2026 Best Poster recognition, cross-links & strict separation
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto(origin + '/')
  await page.locator('html[data-enhanced]').waitFor()
  assert(
    (await page.locator('.intro-recognition-item').count()) === 2 &&
      (await page
        .locator('a.intro-recognition-item[href="/achievements#cs-expo-2026"]')
        .count()) === 1 &&
      (await page
        .locator(
          'a.intro-recognition-item[href="/achievements#feu-design-thinking-2025"]',
        )
        .count()) === 1,
    'Home must feature both CS Expo 2026 Best Poster and Design Thinking awards',
  )

  await page.goto(origin + '/achievements#cs-expo-2026')
  await page.locator('html[data-enhanced]').waitFor()
  const csExpoSection = page.locator('#cs-expo-2026')
  await csExpoSection.waitFor()
  const csExpoText = await csExpoSection.innerText()
  assert(
    /Best Poster\s*—\s*3rd Place/i.test(csExpoText) &&
      /FEU Tech CS Expo 2026:\s*NEOSTALGIA/i.test(csExpoText) &&
      /November 12, 2026/i.test(csExpoText) &&
      /Team Quadrant/i.test(csExpoText) &&
      /90\+ capstone projects/i.test(csExpoText) &&
      /20\+ industry panelists/i.test(csExpoText) &&
      !/\b(?:96\s*(?:research\s+)?teams|363\s*(?:expected\s+)?(?:student\s+)?participants|top\s+\d+%|out\s+of\s+\d+)\b/i.test(
        csExpoText,
      ),
    'CS Expo 2026 achievement copy or verified scale facts invalid',
  )
  assert(
    (await csExpoSection
      .locator('a[href="https://fit-cs-expo.vercel.app/"][rel*="noopener"]')
      .count()) === 1 &&
      (await csExpoSection.locator('a[href="/projects/pcosina"]').count()) ===
        1,
    'CS Expo achievement missing official URL or PCOSina cross-link',
  )
  const csPhotos = csExpoSection.locator('.event-image-link')
  assert(
    (await csPhotos.count()) === 3,
    'Expected primary cover, secondary portrait poster photo, and secondary corrected certificate',
  )
  assert(
    (await csExpoSection.locator('.achievement-provenance-note').count()) === 0,
    'CS Expo card must not carry a prominent warning or lengthy disclaimer',
  )
  for (let i = 0; i < 3; i++) {
    const img = csPhotos.nth(i).locator('img')
    await img.scrollIntoViewIfNeeded()
    await img.evaluate(async (el) => {
      if (!el.complete) await el.decode()
      if (el.naturalWidth <= 0) throw new Error('Broken CS Expo event image')
    })
    await csPhotos.nth(i).click()
    await page.locator('dialog.image-dialog[open] img').waitFor()
    if (i === 2) {
      const cap = await page
        .locator('dialog.image-dialog[open] figcaption')
        .innerText()
      assert(
        cap.includes('3ND') && cap.includes('3RD'),
        'Certificate modal caption missing minimal typo-correction note',
      )
    }
    await page.keyboard.press('Escape')
    assert(
      await csPhotos.nth(i).evaluate((el) => el === document.activeElement),
      `CS Expo gallery photo ${i} failed focus restoration`,
    )
  }

  // PCOSina case study links back to CS Expo recognition
  await page.goto(origin + '/projects/pcosina')
  await page.locator('html[data-enhanced]').waitFor()
  assert(
    (await page
      .locator('.case-recognition-note a[href="/achievements#cs-expo-2026"]')
      .count()) === 1,
    'PCOSina case study missing CS Expo recognition link',
  )

  // Certifications must remain free of competitive CS Expo award
  await page.goto(origin + '/certifications')
  assert(
    !/\b(?:cs\s*expo|neostalgia|best\s+poster)\b/i.test(
      await page.locator('main').innerText(),
    ),
    'CS Expo award leaked onto Certifications page',
  )

  // Mobile overflow check on /achievements in light & dark
  for (const theme of ['light', 'dark']) {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto(origin + '/achievements')
    await page.locator('html[data-enhanced]').waitFor()
    await page.evaluate(
      (detail) =>
        window.dispatchEvent(
          new CustomEvent('portfolio-theme-change', { detail }),
        ),
      theme,
    )
    await page.locator(`html[data-theme="${theme}"]`).waitFor()
    assert(
      !(await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      )),
      `Horizontal overflow on /achievements at 390px (${theme})`,
    )
  }

  // 8. Batch E — Resume alignment, readable preview, metadata accuracy & no lock/censorship overlays
  await page.goto(origin + '/')
  assert(
    (await page
      .locator('a[href="/Joshua-Salvacion-Resume.pdf"][download]')
      .count()) === 1,
    'Homepage Download resume must target /Joshua-Salvacion-Resume.pdf',
  )
  for (const [w, h] of [
    [390, 844],
    [1440, 900],
  ]) {
    await page.setViewportSize({ width: w, height: h })
    for (const theme of ['light', 'dark']) {
      await page.goto(origin + '/resume')
      await page.locator('html[data-enhanced]').waitFor()
      await page.evaluate(
        (detail) =>
          window.dispatchEvent(
            new CustomEvent('portfolio-theme-change', { detail }),
          ),
        theme,
      )
      await page.locator(`html[data-theme="${theme}"]`).waitFor()
      const rState = await page.evaluate(() => {
        const text = document.querySelector('main')?.innerText ?? ''
        const img = document.querySelector('.resume-preview img')
        return {
          overflow: document.documentElement.scrollWidth > window.innerWidth,
          obscuredCount: document.querySelectorAll(
            '.resume-obscured, .resume-silhouette, .resume-download-cover',
          ).length,
          downloadLinks: document.querySelectorAll(
            'main a[href="/Joshua-Salvacion-Resume.pdf"][download]',
          ).length,
          hasExpectedFacts:
            /PDF document/i.test(text) &&
            /1 page/i.test(text) &&
            /62 KB/i.test(text),
          previewLoaded: Boolean(img && img.complete && img.naturalWidth > 0),
        }
      })
      assert(
        !rState.overflow &&
          rState.obscuredCount === 0 &&
          rState.downloadLinks === 1 &&
          rState.hasExpectedFacts &&
          rState.previewLoaded,
        `Resume Batch E invariant failed (${w}x${h} ${theme}): ${JSON.stringify(rState)}`,
      )
    }
  }
  const resumeTrigger = page.locator('.resume-preview-link')
  await resumeTrigger.click()
  await page.locator('dialog.image-dialog[open] img').waitFor()
  await page.keyboard.press('Escape')
  assert(
    await resumeTrigger.evaluate((el) => el === document.activeElement),
    'Resume lightbox Escape did not restore trigger focus',
  )

  // 9. Batch F — Navigation, Compact Footer, Untouched ThemeControl (F6), & Case Study Experience Refinement
  // 9a. F1 & F6: Sidebar/Drawer navigation consolidation + untouched ThemeControl
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto(origin + '/')
  await page.locator('html[data-enhanced]').waitFor()
  await page.evaluate(() =>
    window.dispatchEvent(
      new CustomEvent('portfolio-theme-change', { detail: 'system' }),
    ),
  )
  await page.locator('html[data-theme="light"]').waitFor()
  const sidebarCheck = await page.evaluate(() => {
    const portfolioHrefs = [
      ...document.querySelectorAll(
        '.portfolio-sidebar [data-group="portfolio"] a',
      ),
    ].map((el) => el.getAttribute('href'))
    const activeLink = document.querySelector(
      '.portfolio-sidebar .sidebar-links a[aria-current="page"]',
    )
    const activeBefore = activeLink
      ? getComputedStyle(activeLink, '::before')
      : null
    return {
      portfolioHrefs,
      allSidebarLinks: document.querySelectorAll(
        '.portfolio-sidebar .sidebar-links a',
      ).length,
      bottomContactLinks: document.querySelectorAll(
        '.portfolio-sidebar .sidebar-bottom a[href="/contact"]',
      ).length,
      sidebarSocials: document.querySelectorAll(
        '.portfolio-sidebar .sidebar-socials, .portfolio-sidebar .sidebar-contact-link, .sidebar-active-dot',
      ).length,
      activeBarWidth: activeBefore?.width ?? '',
      activeBorderColor: activeLink
        ? getComputedStyle(activeLink).borderTopColor
        : '',
      themeLabel:
        document
          .querySelector(
            '.portfolio-sidebar .theme-scene-button .theme-copy > span',
          )
          ?.textContent?.trim() ?? '',
      systemAriaLabel:
        document
          .querySelector('.portfolio-sidebar .theme-system')
          ?.getAttribute('aria-label') ?? '',
    }
  })
  assert(
    JSON.stringify(sidebarCheck.portfolioHrefs) ===
      JSON.stringify(['/', '/projects', '/skills', '/about', '/contact']) &&
      sidebarCheck.allSidebarLinks === 8 &&
      sidebarCheck.bottomContactLinks === 0 &&
      sidebarCheck.sidebarSocials === 0 &&
      sidebarCheck.activeBarWidth === '3px' &&
      (sidebarCheck.activeBorderColor === 'rgba(0, 0, 0, 0)' ||
        sidebarCheck.activeBorderColor === 'transparent') &&
      sidebarCheck.themeLabel === 'A little daylight' &&
      sidebarCheck.systemAriaLabel === 'Use system theme',
    `Batch F1/F6/F12 desktop sidebar check failed: ${JSON.stringify(sidebarCheck)}`,
  )
  // F6 Theme toggle preserves original labels & switches light <-> dark <-> system cleanly
  await page.locator('.portfolio-sidebar .theme-scene-button').click()
  await page.locator('html[data-theme="dark"]').waitFor()
  assert(
    (
      await page
        .locator('.portfolio-sidebar .theme-scene-button .theme-copy > span')
        .innerText()
    ).trim() === 'After hours',
    'Untouched ThemeControl night label After hours missing',
  )
  await page.locator('.portfolio-sidebar .theme-system').click()
  await page.locator('html[data-theme="light"]').waitFor()

  // Mobile drawer check
  await page.setViewportSize({ width: 390, height: 844 })
  await page.locator('.mobile-nav summary').click()
  const drawerCheck = await page.evaluate(() => ({
    portfolioHrefs: [
      ...document.querySelectorAll('.mobile-nav [data-group="portfolio"] a'),
    ].map((el) => el.getAttribute('href')),
    connectGroupCount: document.querySelectorAll(
      '.mobile-nav [data-group="contact"]',
    ).length,
    drawerSocials: document.querySelectorAll('.mobile-nav .drawer-socials')
      .length,
    contactLinks: document.querySelectorAll(
      '.mobile-nav .sidebar-drawer a[href="/contact"]',
    ).length,
  }))
  assert(
    JSON.stringify(drawerCheck.portfolioHrefs) ===
      JSON.stringify(['/', '/projects', '/skills', '/about', '/contact']) &&
      drawerCheck.connectGroupCount === 0 &&
      drawerCheck.drawerSocials === 0 &&
      drawerCheck.contactLinks === 1,
    `Batch F1 mobile drawer check failed: ${JSON.stringify(drawerCheck)}`,
  )
  await page.keyboard.press('Escape')

  // 9b. F2–F5 across all 6 projects × 3 views at 1366x768 & 1440x900 + zero initial full-AVP/iframe
  for (const slug of slugs) {
    for (const [w, h] of [
      [1366, 768],
      [1440, 900],
    ]) {
      const ctx = await page
        .context()
        .browser()
        .newContext({
          viewport: { width: w, height: h },
        })
      try {
        const cPage = await ctx.newPage()
        const mediaReqs = []
        const frameReqs = []
        cPage.on('request', (req) => {
          if (/\.mp4(?:$|\?)/i.test(req.url())) mediaReqs.push(req.url())
          if (req.isNavigationRequest() && req.frame() !== cPage.mainFrame()) {
            frameReqs.push(req.url())
          }
        })

        await cPage.goto(`${origin}/projects/${slug}`)
        await cPage.locator('html[data-enhanced]').waitFor()
        assert(
          mediaReqs.length === 0 && frameReqs.length === 0,
          `${slug} (${w}x${h}) loaded eager AVP/iframe on initial Overview: mp4=${mediaReqs.length}, iframe=${frameReqs.length}`,
        )
        assert(
          (await cPage.locator('.case-intro-band').count()) === 0,
          `${slug}: removed .case-intro-band still rendered`,
        )

        const overviewGeo = await cPage.evaluate(() => {
          const bar = document
            .querySelector('.case-destinations-bar')
            ?.getBoundingClientRect()
          const panel = document.querySelector(
            '[data-case-panel="overview"][data-active="true"]',
          )
          const h2 = panel?.querySelector('h2')?.getBoundingClientRect()
          const media = panel
            ?.querySelector('.case-opening-media')
            ?.getBoundingClientRect()
          const asideVisible = [
            ...document.querySelectorAll('.case-aside'),
          ].some((el) => el.offsetParent !== null)
          return {
            overflow: document.documentElement.scrollWidth > window.innerWidth,
            barBottom: bar ? bar.bottom : 9999,
            h2Top: h2 ? h2.top : 9999,
            mediaTop: media ? media.top : 9999,
            asideVisible,
          }
        })
        assert(
          !overviewGeo.overflow &&
            overviewGeo.barBottom < 260 &&
            overviewGeo.h2Top < 420 &&
            overviewGeo.mediaTop < h &&
            !overviewGeo.asideVisible,
          `${slug} Overview geometry failed at ${w}x${h}: ${JSON.stringify(overviewGeo)}`,
        )

        // Experience view (F8-F11 Experience Addendum)
        await cPage
          .getByRole('tab', { name: 'Experience', exact: true })
          .click()
        assert(
          mediaReqs.length === 0 && frameReqs.length === 0,
          `${slug} (${w}x${h}) loaded eager AVP/iframe on default collapsed Experience: mp4=${mediaReqs.length}, iframe=${frameReqs.length}`,
        )
        const expGeo = await cPage.evaluate((currentSlug) => {
          const panel = document.querySelector(
            '[data-case-panel="experience"][data-active="true"]',
          )
          const h2 = panel?.querySelector('h2')?.getBoundingClientRect()
          const asideVisible = [
            ...document.querySelectorAll('.case-aside'),
          ].some((el) => el.offsetParent !== null)
          const watchCard = panel?.querySelector('details.exp-watch-card')
          const watchRect = watchCard?.getBoundingClientRect()
          const poster = watchCard?.querySelector('.exp-watch-poster')
          const posterRect = poster?.getBoundingClientRect()
          const posterImg = poster?.querySelector('img')
          const tryCard = panel?.querySelector('.exp-try-card')
          const tryRect = tryCard?.getBoundingClientRect()
          const watchMeta =
            watchCard?.querySelector('.exp-watch-meta')?.textContent ?? ''
          const expText = panel?.textContent ?? ''
          const highlightCount =
            panel?.querySelectorAll('.exp-highlight-card, .product-explorer')
              .length ?? 0
          const capturesDisclosureCount =
            panel?.querySelectorAll('.exp-captures-disclosure').length ?? 0
          const additionalCapturesCount =
            panel?.querySelectorAll('.additional-captures').length ?? 0
          const fallbackCount =
            panel?.querySelectorAll('.android-showcase-fallback').length ?? 0
          const annotationControlsCount =
            panel?.querySelectorAll('.annotation-controls').length ?? 0
          const provenanceBoxCount =
            panel?.querySelectorAll('.case-revision-box').length ?? 0
          const projectGalleryCount =
            panel?.querySelectorAll('.project-gallery').length ?? 0
          return {
            overflow: document.documentElement.scrollWidth > window.innerWidth,
            h2Top: h2 ? h2.top : 9999,
            watchTop: watchRect ? watchRect.top : 9999,
            watchOpen: watchCard?.hasAttribute('open') ?? true,
            posterWidth: posterRect ? Math.round(posterRect.width) : 0,
            posterLoaded: Boolean(
              posterImg && posterImg.complete && posterImg.naturalWidth > 0,
            ),
            watchVideosMounted:
              watchCard?.querySelectorAll('video').length ?? 99,
            tryCount: tryCard ? 1 : 0,
            tryTop: tryRect ? tryRect.top : 9999,
            watchMeta,
            highlightCount,
            capturesDisclosureCount,
            additionalCapturesCount,
            fallbackCount,
            annotationControlsCount,
            provenanceBoxCount,
            projectGalleryCount,
            hasEnvVarLeak: expText.includes('PCOSINA_PREVIEW_URL'),
            hasRemovedLabels:
              /Saved captures|More application captures|Read the interface/i.test(
                expText,
              ),
            isFreshkeepSilent:
              currentSlug !== 'freshkeep' || /silent/i.test(watchMeta),
            asideVisible,
          }
        }, slug)
        assert(
          !expGeo.overflow &&
            expGeo.h2Top < 360 &&
            expGeo.watchTop < h &&
            !expGeo.watchOpen &&
            expGeo.posterWidth >= 144 &&
            expGeo.posterWidth <= 176 &&
            expGeo.posterLoaded &&
            expGeo.watchVideosMounted === 0 &&
            (slug === 'pcosina' ? expGeo.tryCount === 0 : expGeo.tryTop < h) &&
            expGeo.highlightCount === 0 &&
            expGeo.capturesDisclosureCount === 0 &&
            expGeo.additionalCapturesCount === 0 &&
            expGeo.fallbackCount === 0 &&
            expGeo.annotationControlsCount === 0 &&
            expGeo.provenanceBoxCount === 0 &&
            expGeo.projectGalleryCount === 0 &&
            !expGeo.hasEnvVarLeak &&
            !expGeo.hasRemovedLabels &&
            expGeo.isFreshkeepSilent &&
            !expGeo.asideVisible,
          `${slug} Experience final owner correction check failed at ${w}x${h}: ${JSON.stringify(expGeo)}`,
        )

        // Engineering view + 4-item contextual navigation
        await cPage
          .getByRole('tab', { name: 'Engineering', exact: true })
          .click()
        const engGeo = await cPage.evaluate(() => {
          const panel = document.querySelector(
            '[data-case-panel="engineering"][data-active="true"]',
          )
          const h2 = panel?.querySelector('h2')?.getBoundingClientRect()
          const navLinks = [
            ...document.querySelectorAll(
              '.case-aside .case-contents-desktop a',
            ),
          ]
          return {
            overflow: document.documentElement.scrollWidth > window.innerWidth,
            h2Top: h2 ? h2.top : 9999,
            navCount: navLinks.length,
            asideVisible: [...document.querySelectorAll('.case-aside')].some(
              (el) => el.offsetParent !== null,
            ),
          }
        })
        assert(
          !engGeo.overflow &&
            engGeo.h2Top < 420 &&
            engGeo.navCount === 4 &&
            engGeo.asideVisible,
          `${slug} Engineering geometry failed at ${w}x${h}: ${JSON.stringify(engGeo)}`,
        )
      } finally {
        await ctx.close()
      }
    }
  }

  // 9c. F9/F4 Media activation, collapse pause + tab-leave pause cleanup (PCOSina AVP)
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto(`${origin}/projects/pcosina#experience`)
  await page.locator('html[data-enhanced]').waitFor()
  const pcosinaWatch = page.locator(
    '[data-case-panel="experience"] .exp-watch-card',
  )
  const pcosinaSummary = pcosinaWatch.locator('> summary')
  assert(
    (await pcosinaWatch.getAttribute('open')) === null &&
      (await pcosinaWatch.locator('video').count()) === 0,
    'PCOSina Watch card must start collapsed with no mounted video element',
  )
  await pcosinaSummary.click()
  const pcosinaVideo = pcosinaWatch.locator('video')
  await pcosinaVideo.waitFor()
  await pcosinaVideo.scrollIntoViewIfNeeded()
  await pcosinaVideo.evaluate(async (el) => {
    el.muted = true
    await el.play()
  })
  assert(
    !(await pcosinaVideo.evaluate((el) => el.paused)) &&
      (await pcosinaWatch.getAttribute('open')) !== null,
    'PCOSina AVP failed to activate inside opened Experience disclosure',
  )
  await pcosinaSummary.click()
  await page.waitForFunction(
    () =>
      document.querySelector(
        '[data-case-panel="experience"] .exp-watch-card video',
      )?.paused === true,
  )
  assert(
    (await pcosinaWatch.getAttribute('open')) === null &&
      (await pcosinaVideo.evaluate((el) => el.paused)),
    'Collapsing PCOSina Watch card did not pause video',
  )
  await pcosinaSummary.click()
  await pcosinaVideo.evaluate(async (el) => {
    el.muted = true
    await el.play()
  })
  await page.getByRole('tab', { name: 'Engineering', exact: true }).click()
  await page.waitForFunction(
    () =>
      document.querySelector(
        '[data-case-panel="experience"] .exp-watch-card video',
      )?.paused === true,
  )
  assert(
    await pcosinaVideo.evaluate((el) => el.paused),
    'PCOSina AVP kept playing after leaving Experience view',
  )

  // 9d. F4 All 10 legacy/canonical fragments + invalid fragment + Back/Forward history
  const fragmentExpectations = [
    ['#overview', 'Overview'],
    ['#contributions', 'Overview'],
    ['#workflow', 'Overview'],
    ['#product', 'Experience'],
    ['#experience', 'Experience'],
    ['#architecture', 'Engineering'],
    ['#engineering', 'Engineering'],
    ['#walkthrough', 'Engineering'],
    ['#validation', 'Engineering'],
    ['#learnings', 'Engineering'],
    ['#captures', 'Overview'],
    ['#invalid-batch-f-fragment', 'Overview'],
  ]
  for (const [hash, expectedTab] of fragmentExpectations) {
    await page.goto(`${origin}/projects/pcosina${hash}`)
    await page.locator('html[data-enhanced]').waitFor()
    await page.waitForFunction(
      (label) =>
        document
          .querySelector('.case-destinations [aria-selected="true"]')
          ?.textContent?.trim() === label,
      expectedTab,
    )
    if (hash === '#walkthrough') {
      assert(
        (await page.locator('.scenario-disclosure').getAttribute('open')) !==
          null,
        '#walkthrough did not open scenario disclosure',
      )
    }
  }

  // Back/Forward across tab transitions
  await page.goto(`${origin}/projects/procura`)
  await page.locator('html[data-enhanced]').waitFor()
  await page.getByRole('tab', { name: 'Experience', exact: true }).click()
  await page.getByRole('tab', { name: 'Engineering', exact: true }).click()
  await page.goBack()
  await page.waitForFunction(
    () =>
      document
        .querySelector('.case-destinations [aria-selected="true"]')
        ?.textContent?.trim() === 'Experience',
  )
  await page.goForward()
  await page.waitForFunction(
    () =>
      document
        .querySelector('.case-destinations [aria-selected="true"]')
        ?.textContent?.trim() === 'Engineering',
  )

  // 9e. Mobile overflow across case studies & footer in Light/Dark (320, 360, 390)
  for (const [w, h] of [
    [320, 568],
    [360, 800],
    [390, 844],
  ]) {
    await page.setViewportSize({ width: w, height: h })
    for (const theme of ['light', 'dark']) {
      await page.goto(`${origin}/projects/pcosina`)
      await page.locator('html[data-enhanced]').waitFor()
      await page.evaluate(
        (detail) =>
          window.dispatchEvent(
            new CustomEvent('portfolio-theme-change', { detail }),
          ),
        theme,
      )
      await page.locator(`html[data-theme="${theme}"]`).waitFor()
      assert(
        !(await page.evaluate(
          () => document.documentElement.scrollWidth > window.innerWidth,
        )),
        `Case study overflowed at ${w}x${h} (${theme})`,
      )
    }
  }

  assert(errors.length === 0, errors.join('\n'))
  return {
    batchA: 'pass',
    batchBCardLinksAndViewports: 'pass',
    batchCLazyTeasersAndControls: 'pass',
    batchDCSExpoRecognition: 'pass',
    batchEResumeRefinement: 'pass',
    batchFNavigationAndCaseStudies: 'pass',
    reducedMotionAndNoJs: 'pass',
  }
}
