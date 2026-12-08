/* eslint-disable @typescript-eslint/no-unused-expressions */
;async (page, configuration) => {
  const live = process.argv.includes('--live')
  const origin = live
    ? 'https://joshuasalvacion.dev'
    : `http://127.0.0.1:${process.env.PORTFOLIO_PREVIEW_PORT ?? '4173'}`
  const demo = 'https://procura-mauve.vercel.app'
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
    window.procuraPolicyViolations = []
    document.addEventListener('securitypolicyviolation', (event) => {
      window.procuraPolicyViolations.push(event.violatedDirective)
    })
  })
  // Enforce the exact vercel.json CSP & security headers in local mode; live checks use production responses unchanged.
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

  const noOverflow = () =>
    page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)
  async function verifyLink(link, label) {
    await link.waitFor({ state: 'visible' })
    const attributes = await link.evaluate((element) => ({
      href: element.getAttribute('href'),
      target: element.getAttribute('target'),
      rel: element.getAttribute('rel')?.split(/\s+/) ?? [],
      name: element.textContent?.trim(),
    }))
    check(
      attributes.href === demo &&
        attributes.target === '_blank' &&
        attributes.rel.includes('noopener') &&
        attributes.rel.includes('noreferrer') &&
        /demo/i.test(attributes.name),
      label,
    )
  }
  async function verifyCase(width) {
    await page.setViewportSize({ width, height: 1000 })
    await page.goto(`${origin}/projects/procura`)
    await page.getByRole('heading', { name: 'Procura', exact: true }).waitFor()
    await page.evaluate(() => document.fonts.ready)
    const introduction = page.locator('.case-actions')
    await verifyLink(
      introduction.locator(`a[href="${demo}"]`),
      `Case-study demo link preserves the verified external destination and new-tab safety at ${width}px`,
    )
    const obsoletePattern =
      /not a completed receiving|receiving and inventory are outside|suppliers, orders, receiving, the inventory ledger and full reporting need persisted implementation/i
    const overviewText = (await page.locator('main').innerText()).toLowerCase()
    check(
      ['receiving', 'inventory', 'audit', 'report'].every((word) =>
        overviewText.includes(word),
      ) && !obsoletePattern.test(overviewText),
      `Current persisted workflow replaces obsolete request-only implementation claims at ${width}px`,
    )
    await page.getByRole('tab', { name: 'Engineering', exact: true }).click()
    const engineeringText = (
      await page.locator('main').innerText()
    ).toLowerCase()
    check(
      !obsoletePattern.test(engineeringText),
      `Engineering tab contains no obsolete request-only implementation claims at ${width}px`,
    )
    await page.getByRole('tab', { name: 'Experience', exact: true }).click()
    await page
      .getByRole('heading', {
        name: 'Try the procurement workflow',
        exact: true,
      })
      .waitFor()
    await verifyLink(
      page.getByRole('link', { name: /^Try live demo/ }),
      `Visitor walkthrough exposes an accessible launch action at ${width}px`,
    )
    const text = (await page.locator('main').innerText()).toLowerCase()
    check(
      !obsoletePattern.test(text) &&
        /no signup|no sign-up|no registration/.test(text) &&
        /password entry/.test(text) &&
        /shared/.test(text) &&
        /fictional|synthetic/.test(text),
      `Case study explains credential-free access and the shared fictional-data boundary at ${width}px`,
    )
    check(
      (await page
        .locator('a[href*="github.com/slvcn-jsh/procura" i]')
        .count()) === 0 &&
        /repository (?:is |remains )?private|private source/.test(text),
      `Private source boundaries remain visible and no private repository link is exposed at ${width}px`,
    )

    // Verify lazy AVP disclosure mounts on open, loads captions, plays, and pauses on close.
    check(
      (await page.locator('.procura-showcase video').count()) === 0,
      `Procura AVP lazy before disclosure open at ${width}px`,
    )
    const summary = page.locator('.procura-avp-disclosure > summary')
    await summary.click()
    const video = page.locator('.procura-showcase video')
    await video.waitFor({ state: 'visible' })
    check(
      (await video.getAttribute('preload')) === 'none' &&
        (await video.getAttribute('autoplay')) === null &&
        (await video.locator('track[kind="captions"]').count()) === 1,
      `Procura AVP opt-in + captions present at ${width}px`,
    )
    await video.evaluate(async (el) => {
      el.muted = true
      await el.play()
    })
    await page.waitForFunction(
      () =>
        (document.querySelector('.procura-showcase video')?.currentTime ?? 0) >
        0.2,
    )
    await summary.click()
    await page.waitForFunction(
      () => document.querySelector('.procura-showcase video')?.paused,
    )

    const gallery = page.locator('.project-gallery')
    await gallery.scrollIntoViewIfNeeded()
    const captures = gallery.locator('img')
    check(
      (await captures.count()) === 2,
      `Two reviewed Procura captures are available at ${width}px`,
    )
    for (const image of await captures.all()) {
      await image.scrollIntoViewIfNeeded()
      const state = await image.evaluate(async (element) => {
        await element.decode()
        return {
          source: element.getAttribute('src'),
          alt: element.getAttribute('alt'),
          width: element.naturalWidth,
          height: element.naturalHeight,
          declaredWidth: Number(element.getAttribute('width')),
          declaredHeight: Number(element.getAttribute('height')),
        }
      })
      check(
        [
          '/images/projects/procura-workspace.webp',
          '/images/projects/procura-demo-mobile.webp',
        ].includes(state.source) &&
          Boolean(state.alt) &&
          state.width > 0 &&
          state.height > 0 &&
          state.width === state.declaredWidth &&
          state.height === state.declaredHeight,
        `Reviewed ${state.source} loads with descriptive text and correct intrinsic dimensions at ${width}px`,
      )
    }
    check(
      await noOverflow(),
      `Procura case study has no page-level horizontal overflow at ${width}px`,
    )
  }
  try {
    for (const width of [320, 390, 768, 1440]) await verifyCase(width)

    phase = 'transcript'
    await page.goto(`${origin}/demos/procura/transcript.html`)
    await page
      .getByRole('heading', { name: 'Procura walkthrough', exact: true })
      .waitFor()
    check(
      (await page.locator('a[href="/projects/procura"]').count()) === 1,
      'Procura transcript back-link present',
    )

    phase = 'image-viewer'
    await page.goto(`${origin}/projects/procura`)
    await page.getByRole('tab', { name: 'Experience', exact: true }).click()
    const imageLink = page.locator('.project-gallery .gallery-capture').first()
    await imageLink.click()
    await page
      .getByRole('dialog', { name: 'Procura capture 1', exact: true })
      .waitFor()
    await page.keyboard.press('Escape')
    await page
      .getByRole('dialog', { name: 'Procura capture 1', exact: true })
      .waitFor({ state: 'hidden' })
    check(
      await imageLink.evaluate((element) => element === document.activeElement),
      'Enlarged capture closes with Escape and restores its trigger focus',
    )

    const launch = page.getByRole('link', { name: /^Try live demo/ })
    await launch.focus()
    await page.keyboard.press('Shift+Tab')
    await page.keyboard.press('Tab')
    check(
      await launch.evaluate((element) => element === document.activeElement),
      'The demo launch action participates in native keyboard navigation',
    )

    phase = 'verification-record'
    const canonicalEvResp = await page.request.get(
      `${origin}/evidence/procura-showcase-verification.json`,
    )
    check(
      canonicalEvResp.status() === 200,
      'Canonical Procura showcase verification record is downloadable',
    )
    const canonicalEv = await canonicalEvResp.json()
    check(
      canonicalEv.projectSlug === 'procura' &&
        canonicalEv.publishedSourceCommitVerified === false &&
        canonicalEv.privateSource === true,
      'Canonical Procura verification record preserves unpublished-tree and private-source boundaries',
    )

    const response = await page.request.get(
      `${origin}/evidence/procura-verification.json`,
    )
    check(
      response.status() === 200,
      'A sanitized historical public verification record is downloadable',
    )
    const record = await response.json()
    const values = []
    const collect = (value) => {
      if (value && typeof value === 'object')
        Object.values(value).forEach(collect)
      else values.push(value)
    }
    collect(record)
    check(
      [168, 245, 27].every((value) => values.includes(value)) &&
        values.some(
          (value) => typeof value === 'string' && value.includes('2026-12-05'),
        ),
      'Verification counts are attributed to the December5 application checks, not invented new executions',
    )
    check(
      !/passwordHash|DATABASE_URL|procura_session|postgresql:\/\/|C:\\\\Users/i.test(
        JSON.stringify(record),
      ),
      'Public verification evidence contains no credentials, session material or local filesystem paths',
    )

    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: 1000 })
      phase = 'project-collection'
      await page.goto(`${origin}/projects`)
      const card = page.locator('.collection-card.procura')
      await verifyLink(
        card.locator(`a[href="${demo}"]`),
        `Procura project card offers the live demo at ${width}px`,
      )
      check(
        await noOverflow(),
        `Project collection remains within the ${width}px viewport`,
      )

      phase = 'home-showcase'
      await page.goto(origin)
      await page.locator('html[data-enhanced]').waitFor()
      const slide = page.locator('#showcase-procura')
      await verifyLink(
        slide.locator(`a[href="${demo}"]`),
        `The Procura home card offers the live demo at ${width}px`,
      )
      check(
        await noOverflow(),
        `The Procura home slide remains within the ${width}px viewport`,
      )
    }

    phase = 'quick-explore'
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto(`${origin}/projects`)
    await page.locator('html[data-enhanced]').waitFor()
    const qeTrigger = page
      .locator('.collection-card.procura')
      .getByRole('button', { name: /Quick explore Procura/i })
    await qeTrigger.click()
    const qeDialog = page.locator('dialog.quick-explore-dialog[open]')
    await qeDialog.waitFor()
    await qeDialog.locator('.qe-provenance').waitFor()
    const qeOverviewText = await qeDialog.innerText()
    check(
      qeOverviewText.includes('9e83d7c') &&
        qeOverviewText.includes('publishedSourceCommitVerified: false'),
      'Procura Quick Explore Overview discloses unpublished dirty baseline 9e83d7c',
    )
    await qeDialog.getByRole('tab', { name: 'Watch', exact: true }).click()
    const qeVideo = qeDialog.locator('video')
    await qeVideo.waitFor({ state: 'visible' })
    check(
      (await qeVideo.getAttribute('preload')) === 'metadata' &&
        (await qeDialog
          .locator('a[href="/demos/procura/transcript.html"]')
          .count()) === 1,
      'Procura Quick Explore Watch mounts lazy AVP and transcript link',
    )
    await qeDialog.getByRole('tab', { name: 'Try', exact: true }).click()
    check(
      (await qeDialog.locator('.qe-warning-note').innerText()).includes(
        'Shared demo boundary:',
      ),
      'Procura Quick Explore Try preserves shared fictional DB warning',
    )
    await page.keyboard.press('Escape')
    await qeDialog.waitFor({ state: 'detached' })
    check(
      await qeTrigger.evaluate((el) => el === document.activeElement),
      'Procura Quick Explore restores exact trigger focus on Escape',
    )

    if (!live) {
      phase = 'quick-explore-caption-recovery'
      const capCtx = await page
        .context()
        .browser()
        .newContext({ viewport: { width: 390, height: 844 } })
      try {
        const capPage = await capCtx.newPage()
        let failVtt = true
        await capPage.route(
          '**/demos/procura/media/walkthrough.vtt',
          (route) => {
            if (failVtt)
              return route.fulfill({ status: 500, body: 'VTT fault' })
            return route.continue()
          },
        )
        await capPage.goto(`${origin}/`)
        await capPage.locator('html[data-enhanced]').waitFor()
        await capPage
          .locator('#showcase-procura')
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
          return Boolean(track?.cues && track.cues.length === 16)
        })
        check(
          true,
          'Procura Quick Explore Watch recovers 16 WebVTT caption cues on retry',
        )
      } finally {
        await capCtx.close()
      }
    }

    phase = 'nojs'
    const plain = await page
      .context()
      .browser()
      .newContext({ javaScriptEnabled: false })
    try {
      const fallback = await plain.newPage()
      await fallback.goto(`${origin}/projects/procura`)
      await verifyLink(
        fallback.getByRole('link', { name: /^Try live demo/ }),
        'Procura Try live demo works without JavaScript',
      )
      await fallback.locator('.procura-avp-disclosure > summary').click()
      check(
        await fallback.locator('.procura-showcase video[controls]').isVisible(),
        'Procura no-JS AVP fallback video visible inside opened disclosure',
      )
      check(
        await fallback
          .getByRole('link', { name: 'Read full transcript', exact: true })
          .isVisible(),
        'Procura no-JS transcript link visible',
      )
    } finally {
      await plain.close()
    }

    // Validate actual new-tab behavior without making CI depend on another app.
    if (!live) {
      phase = 'new-tab-launch'
      await page.goto(origin)
      await page.locator('html[data-enhanced]').waitFor()
      await page.context().route(`${demo}/**`, (route) =>
        route.fulfill({
          contentType: 'text/html',
          body: '<!doctype html><html lang="en"><title>Procura destination check</title><body><h1>Procura demo destination</h1></body></html>',
        }),
      )
      const [popup] = await Promise.all([
        page.waitForEvent('popup'),
        page
          .locator('#showcase-procura')
          .getByRole('link', { name: /^Live demo/ })
          .click(),
      ])
      try {
        await popup
          .getByRole('heading', { name: 'Procura demo destination' })
          .waitFor()
        check(
          new URL(popup.url()).origin === demo,
          'The live-demo action opens the verified app origin in a new tab (controlled destination response)',
        )
        check(
          await popup.evaluate(() => window.opener === null),
          'The external demo cannot access its portfolio opener',
        )
      } finally {
        await popup.close()
      }
    }
    check(
      (await page.evaluate(() => window.procuraPolicyViolations)).length === 0,
      'Procura integration requires no CSP exceptions or embedded frame',
    )
    check(
      errors.length === 0 && failures.length === 0,
      'Portfolio integration has no uncaught page errors or failed resources',
    )
    return {
      assertions: checks.length,
      checks,
      caseViewports: [320, 390, 768, 1440],
      collectionAndHomeViewports: [390, 1440],
      externalDemo: demo,
      policy: live
        ? 'Actual public responses; no interception or remote authentication'
        : 'Existing vercel.json CSP headers; popup destination response controlled only in local checks',
      errors: 0,
      failedResources: 0,
    }
  } catch (error) {
    await page
      .screenshot({
        path: `output/playwright/${live ? 'live-' : ''}procura-failure.png`,
        fullPage: true,
      })
      .catch(() => {})
    throw new Error(`Procura ${phase}: ${error.message}`, { cause: error })
  }
}
