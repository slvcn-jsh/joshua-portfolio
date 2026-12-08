/* eslint-disable @typescript-eslint/no-unused-expressions */
// Reproduce the current vercel.json policy on local preview responses.
async (page, configuration) => {
  if (!configuration?.headers)
    throw new Error('Pass the current vercel.json policy for local CSP QA.')
  const context = await page
    .context()
    .browser()
    .newContext({ viewport: { width: 390, height: 844 } })
  const secure = await context.newPage()
  try {
    await secure.addInitScript(() => {
      window.policyViolations = []
      document.addEventListener('securitypolicyviolation', (event) =>
        window.policyViolations.push(event.violatedDirective),
      )
    })
    await secure.route('http://127.0.0.1:4173/**', async (route) => {
      const response = await route.fetch()
      const path = new URL(route.request().url()).pathname
      const headers = { ...response.headers() }
      for (const rule of configuration.headers) {
        if (
          rule.source === '/(.*)' ||
          rule.source === path ||
          (rule.source.endsWith('/(.*)') &&
            path.startsWith(rule.source.slice(0, -4)))
        )
          for (const header of rule.headers)
            headers[header.key.toLowerCase()] = header.value
      }
      await route.fulfill({
        response,
        headers,
      })
    })
    for (const slug of ['pcosina', 'barion']) {
      await secure.goto('http://127.0.0.1:4173/projects/' + slug)
      await secure.locator('html[data-enhanced]').waitFor()
      await secure.getByRole('tab', { name: 'Experience', exact: true }).click()
      if (slug === 'barion') {
        await secure.locator('.annotation-controls button').nth(1).click()
        const width = await secure
          .locator('.capture-highlight')
          .evaluate((el) => el.getBoundingClientRect().width)
        if (width < 100) throw new Error('Highlight styles blocked')
      } else {
        const panel = secure.locator('.pcosina-preview')
        const background = await panel.evaluate((el) => getComputedStyle(el).backgroundColor)
        if (background !== 'rgb(255, 246, 248)')
          throw new Error('Shared PCOSina showcase theme blocked')
        const overview = await panel.getByRole('link', { name: 'Read the narration transcript', exact: true }).getAttribute('href')
        if (overview !== '/demos/pcosina/transcript.html')
          throw new Error('Shared PCOSina narration transcript missing')
      }
      await secure.locator(slug === 'pcosina' ? '.case-opening-capture' : '.capture-link').click()
      await secure.getByRole('dialog').waitFor()
      await secure.getByRole('button', { name: 'Close image' }).click()
      await secure.getByRole('tab', { name: 'Engineering', exact: true }).click()
      await secure.locator('.scenario-disclosure > summary').click()
      await secure.locator('.scenario-controls button').nth(1).click()
      const violations = await secure.evaluate(() => window.policyViolations)
      if (violations.length)
        throw new Error(JSON.stringify({ slug, violations }))
    }
    for (const [path, selector] of [['/certifications', '.certificate-image-link'], ['/achievements', '.event-image-link']]) {
      await secure.goto('http://127.0.0.1:4173' + path)
      await secure.locator(selector).first().click()
      await secure.locator('dialog[open]').waitFor()
      await secure.getByRole('button', { name: 'Close image' }).click()
      const violations = await secure.evaluate(() => window.policyViolations)
      if (violations.length) throw new Error(JSON.stringify({ path, violations }))
    }
    await secure.goto('http://127.0.0.1:4173/')
    await secure.locator('.mobile-nav summary').click()
    await secure.getByRole('button', { name: 'Switch to night theme' }).click()
    await secure.locator('html[data-theme="dark"]').waitFor()
    await secure.keyboard.press('Escape')
    await secure.locator('#showcase-procura .showcase-capture').click()
    await secure.getByRole('button', { name: 'Close image' }).click()
    await secure.getByRole('button', { name: 'Leave a thought' }).click()
    await secure.getByLabel('Your message').fill('A private suggestion under the current policy.')
    await secure.route('https://formsubmit.co/ajax/**', route => route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ success: 'true', message: 'The form was submitted successfully.' }),
    }))
    await secure.getByRole('button', { name: 'Send message', exact: true }).click()
    await secure.getByRole('heading', { name: 'Thanks for the thought.' }).waitFor()
    await secure.keyboard.press('Escape')
    if ((await secure.evaluate(() => window.policyViolations)).length) throw new Error('Theme/showcase CSP violation')
    return {
      policy: 'vercel.json policy applied to local responses',
      pages: 5,
      violations: 0,
      feedback: 'mock provider acknowledgment under production CSP; no email sent',
    }
  } finally {
    await context.close()
  }
}
