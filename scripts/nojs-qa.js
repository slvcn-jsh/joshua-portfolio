/* eslint-disable @typescript-eslint/no-unused-expressions */
async (page) => {
  const context = await page.context().browser().newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } })
  const plain = await context.newPage()
  try {
    for (const route of ['/', '/projects', '/projects/pcosina', '/projects/barion', '/projects/focusloop', '/projects/resolveops', '/projects/procura', '/projects/freshkeep', '/skills', '/about', '/achievements', '/certifications', '/resume', '/contact']) {
      const response = await plain.goto('http://127.0.0.1:4173' + route)
      if (response.status() !== 200 || await plain.locator('h1').count() !== 1) throw new Error('Static page failed: ' + route)
    }
    for (const slug of ['pcosina', 'barion']) {
      await plain.goto('http://127.0.0.1:4173/projects/' + slug)
      if (await plain.getByRole('group', { name: 'Choose an illustrative scenario' }).isVisible()) throw new Error('Inactive controls exposed without JS')
      await plain.locator('.scenario-disclosure > summary').click()
      await plain.locator('.scenario-notes summary').click()
      if (!await plain.locator('.scenario-notes p').first().isVisible()) throw new Error('Scenario fallback missing')
      if (!await plain.locator('.static-annotations').isVisible()) throw new Error('Static annotation explanations missing')
      const href = await plain.locator('.capture-link').getAttribute('href')
      if (!href.endsWith('.webp')) throw new Error('Image fallback missing')
      if (slug === 'barion') {
        await plain.locator('.recording-disclosure > summary').click()
        if (!await plain.locator('video[controls]').isVisible()) throw new Error('No-JS recording unavailable')
        if (await plain.locator('.recording-layout li').count() !== 4) throw new Error('Video text alternative missing')
      }
    }
    await plain.goto('http://127.0.0.1:4173/')
    await plain.locator('summary').filter({ hasText: 'Menu' }).click()
    await plain.getByRole('navigation', { name: 'Mobile navigation' }).getByRole('link', { name: 'Projects', exact: true }).click()
    await plain.waitForURL('**/projects')
    if (await plain.locator('.collection-card').count() !== 6) throw new Error('No-JS project collection incomplete')
    if (await plain.locator('.collection-filters').isVisible()) throw new Error('Inactive filter controls shown without JS')
    for (const slug of ['focusloop', 'resolveops', 'procura', 'freshkeep']) {
      await plain.goto('http://127.0.0.1:4173/projects/' + slug)
      if (slug === 'freshkeep') {
        const demo = plain.locator('.freshkeep-preview iframe')
        await demo.scrollIntoViewIfNeeded()
        const fallback = plain.frameLocator('.freshkeep-preview iframe').locator('noscript p.notice')
        await fallback.waitFor()
        if (!(await fallback.innerText()).includes('needs JavaScript')) throw new Error('FreshKeep no-JS explanation missing')
        if (!await plain.locator('.freshkeep-preview video[controls]').isVisible()) throw new Error('FreshKeep no-JS video fallback missing')
        const transcript = await plain.getByRole('link', { name: 'Read the transcript', exact: true }).getAttribute('href')
        const response = await plain.request.get('http://127.0.0.1:4173' + transcript)
        if (response.status() !== 200 || !(await response.text()).includes('Native screen-state walkthrough')) throw new Error('FreshKeep no-JS transcript missing')
        continue
      }
      const href = await plain.locator('.gallery-capture').first().getAttribute('href')
      if (!href.endsWith('.webp')) throw new Error('Native gallery fallback missing')
    }
    await plain.goto('http://127.0.0.1:4173/contact')
    if (await plain.locator('main form').count()) throw new Error('Duplicate contact form remains')
    if (await plain.getByRole('link', { name: 'Send email', exact: true }).getAttribute('href') !== 'mailto:salvacion.jsh@gmail.com') throw new Error('No-JS email fallback missing')
    return { staticPages: 14, nativeMenuWithoutJavaScript: 'passed', allSixProjectsWithoutJavaScript: 'passed', walkthroughAndAnnotationFallbacks: 'passed' }
  } finally { await context.close() }
}
