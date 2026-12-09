/* eslint-disable @typescript-eslint/no-unused-expressions */
;async (page) => {
  const results = []
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 })
    for (const slug of ['pcosina', 'barion']) {
      await page.goto('http://127.0.0.1:4173/projects/' + slug)
      await page.locator('html[data-enhanced]').waitFor()
      await page.evaluate(async () => {
        await document.fonts.ready
        await new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(resolve)),
        )
      })
      const ownership = await page
        .getByRole('heading', {
          name:
            slug === 'pcosina' ? 'Sole software developer' : 'Sole developer',
          exact: true,
        })
        .boundingBox()
      const opening = await page.locator('.case-opening-media').boundingBox()
      const maxOpeningY = width < 1024 ? 650 : 550
      const maxOwnershipY = width < 1024 ? 1320 : 1200
      const failures = []
      if (!opening) failures.push('missing .case-opening-media')
      else if (opening.y > maxOpeningY)
        failures.push(`opening.y (${opening.y}) > maxOpeningY (${maxOpeningY})`)
      if (!ownership) failures.push('missing ownership heading')
      else if (ownership.y > maxOwnershipY)
        failures.push(
          `ownership.y (${ownership.y}) > maxOwnershipY (${maxOwnershipY})`,
        )
      if (opening && ownership && opening.y >= ownership.y)
        failures.push(
          `opening.y (${opening.y}) >= ownership.y (${ownership.y})`,
        )
      if (failures.length)
        throw new Error(
          `Expected early application evidence followed by ownership (${slug}@${width}: ${failures.join('; ')}; opening.y=${opening ? opening.y : 'null'}, ownership.y=${ownership ? ownership.y : 'null'})`,
        )
      const words = await page.locator('.case-body').innerText()
      const record = await page.request.get(
        'http://127.0.0.1:4173/evidence/' + slug + '-verification.json',
      )
      const evidence = await record.json()
      if (
        record.status() !== 200 ||
        !/^\d{4}-\d{2}-\d{2}$/.test(evidence.executedOn)
      )
        throw new Error('Verification unavailable')
      if (slug === 'pcosina' && evidence.executedOn !== '2026-11-15')
        throw new Error('PCOSina verification date mismatch')
      if (slug === 'barion' && !words.includes(evidence.baseCommit.slice(0, 7)))
        throw new Error(
          'Barion case study revision disagrees with verification record',
        )
      for (const hash of Object.values(evidence.sha256))
        if (!/^[a-f\d]{64}$/i.test(hash))
          throw new Error('Invalid evidence hash')
      await page.getByRole('tab', { name: 'Engineering', exact: true }).click()
      if (
        width < 1024 &&
        (await page.locator('.case-contents-mobile').getAttribute('open')) !==
          null
      )
        throw new Error('Mobile contents should start compact')
      if ((await page.locator('.system-branch').count()) !== 2)
        throw new Error('Data boundaries missing')
      await page.screenshot({
        path: `output/playwright/refined-${slug}-${width}.png`,
        fullPage: true,
      })
      await page
        .locator('.case-hero')
        .screenshot({ path: `output/playwright/brief-${slug}-${width}.png` })
      await page
        .locator('.system-map')
        .screenshot({ path: `output/playwright/map-${slug}-${width}.png` })
      results.push({
        slug,
        width,
        openingTop: opening.y,
        ownershipTop: ownership.y,
        pageHeight: await page.evaluate(
          () => document.documentElement.scrollHeight,
        ),
        bodyWords: words.trim().split(/\s+/).length,
      })
      await page.goto('http://127.0.0.1:4173/projects/' + slug + '#walkthrough')
      await page.locator('.scenario-controls button').first().waitFor()
      if (
        (await page.locator('.scenario-disclosure').getAttribute('open')) ===
        null
      )
        throw new Error('Scenario deep link stayed closed')
      if (slug === 'barion') {
        await page.addScriptTag({ path: 'node_modules/axe-core/axe.min.js' })
        await page.getByRole('tab', { name: 'Experience', exact: true }).click()
        await page.locator('.recording-disclosure > summary').click()
        const video = page.locator('video')
        if (
          (await video.getAttribute('preload')) !== 'none' ||
          (await video.getAttribute('autoplay')) !== null
        )
          throw new Error('Video must be opt-in')
        await video.evaluate(async (element) => {
          await element.play()
        })
        await page.waitForFunction(
          () => document.querySelector('video').currentTime > 0.2,
        )
        await video.evaluate((element) => {
          element.pause()
          element.currentTime = 10
        })
        await page.waitForFunction(
          () =>
            !document.querySelector('video').seeking &&
            document.querySelector('video').readyState >= 2,
        )
        await page
          .locator('.recording-disclosure .exp-watch-body')
          .screenshot({ path: `output/playwright/recording-${width}.png` })
        const violations = await page.evaluate(async () =>
          (
            await window.axe.run(document, {
              runOnly: {
                type: 'tag',
                values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'],
              },
            })
          ).violations.map((v) => v.id),
        )
        if (violations.length)
          throw new Error('Recording accessibility: ' + violations)
        const pending = page.waitForEvent('download')
        await page
          .getByRole('link', { name: 'Download recording', exact: false })
          .click()
        if (await (await pending).failure())
          throw new Error('Video download failed')
      }
    }
    await page.goto('http://127.0.0.1:4173/')
    await page.screenshot({
      path: `output/playwright/refined-home-${width}.png`,
      fullPage: true,
    })
    if (
      (await page.locator('.portfolio-sidebar .sidebar-links a').count()) !==
        8 ||
      (await page.locator('.portfolio-sidebar .sidebar-group').count()) !== 2 ||
      (await page
        .locator('.portfolio-sidebar .sidebar-links a[href="/contact"]')
        .count()) !== 1 ||
      (await page
        .locator('.portfolio-sidebar .sidebar-bottom a[href="/contact"]')
        .count()) !== 0 ||
      (await page.locator('.portfolio-sidebar .sidebar-socials').count()) !== 0
    )
      throw new Error('Grouped navigation regression')
    if ((await page.locator('footer a[href="/contact"]').count()) !== 1)
      throw new Error('Footer contact action missing')
    for (const href of ['/achievements', '/certifications']) {
      if (
        (await page.locator(`.portfolio-sidebar a[href="${href}"]`).count()) !==
        1
      )
        throw new Error('Background route lost from navigation')
    }
  }
  return results
}
