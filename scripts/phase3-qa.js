/* eslint-disable @typescript-eslint/no-unused-expressions */
;async (page) => {
  const origin = 'http://127.0.0.1:4173'
  const assert = (condition, message) => {
    if (!condition) throw new Error(message)
  }
  const routes = [
    '/skills',
    '/about',
    '/achievements',
    '/certifications',
    '/resume',
    '/contact',
  ]
  const pageErrors = []
  page.on('pageerror', (error) => pageErrors.push(error.message))

  // Install fail-closed FormSubmit interception BEFORE any navigation or form interaction.
  let transportMode = 'forbid'
  let blockedUnexpectedRequests = 0
  let mockedSubmissions = 0
  let releasePendingRoute = null
  let capturedPayload = null

  await page.context().route('https://formsubmit.co/**', async (route) => {
    if (transportMode === 'forbid') {
      blockedUnexpectedRequests++
      return route.abort('blockedbyclient')
    }
    mockedSubmissions++
    capturedPayload = route.request().postDataJSON()
    if (transportMode === 'hold-fail') {
      await new Promise((resolve) => {
        releasePendingRoute = resolve
      })
      return route.fulfill({
        status: 503,
        contentType: 'application/json',
        body: JSON.stringify({ success: 'false', message: 'Gateway down' }),
      })
    }
    if (transportMode === 'fail-again') {
      return route.fulfill({ status: 502, body: 'Bad gateway' })
    }
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        success: 'true',
        message: 'The form was submitted successfully.',
      }),
    })
  })

  // 1. Responsive geometry, first-viewport discoverability, and light/dark accessibility
  const layoutSummary = []
  for (const theme of ['light', 'dark']) {
    for (const viewport of [
      { width: 1440, height: 900, label: 'desktop-1440' },
      { width: 1366, height: 768, label: 'desktop-1366' },
      { width: 768, height: 1024, label: 'tablet-768' },
      { width: 390, height: 844, label: 'mobile-390' },
      { width: 360, height: 780, label: 'mobile-360' },
      { width: 320, height: 568, label: 'mobile-320' },
    ]) {
      // Test full route matrix on desktop-1440 & mobile-390, plus width-boundary checks on 1366/768/360/320
      const targetRoutes =
        viewport.width === 1440 || viewport.width === 390
          ? routes
          : ['/skills', '/achievements', '/certifications', '/contact']
      for (const route of targetRoutes) {
        await page.setViewportSize({
          width: viewport.width,
          height: viewport.height,
        })
        await page.goto(origin + route)
        await page.locator('html[data-enhanced]').waitFor()
        await page.evaluate((nextTheme) => {
          window.dispatchEvent(
            new CustomEvent('portfolio-theme-change', { detail: nextTheme }),
          )
        }, theme)
        await page.locator(`html[data-theme="${theme}"]`).waitFor()
        await page.evaluate(async () => {
          await Promise.all(
            document
              .getAnimations({ subtree: true })
              .map((animation) => animation.finished.catch(() => {})),
          )
        })
        const metrics = await page.evaluate(() => {
          const h1 = document.querySelector('main h1')
          const firstSection = document.querySelector(
            'main section, main article, .resume-layout, .about-layout, .certificate-list, .contact-grid',
          )
          return {
            overflow: document.documentElement.scrollWidth > window.innerWidth,
            scrollWidth: document.documentElement.scrollWidth,
            innerWidth: window.innerWidth,
            h1Top: h1 ? h1.getBoundingClientRect().top : null,
            contentTop: firstSection
              ? firstSection.getBoundingClientRect().top
              : null,
          }
        })
        assert(
          !metrics.overflow,
          `Horizontal overflow on ${route} at ${viewport.label}/${theme}: ${metrics.scrollWidth} > ${metrics.innerWidth}`,
        )
        if (viewport.width >= 1366) {
          assert(
            metrics.h1Top !== null &&
              metrics.h1Top < 260 &&
              metrics.contentTop !== null &&
              metrics.contentTop < 480,
            `First-viewport discovery regression on ${route} at ${viewport.label}/${theme}: ${JSON.stringify(metrics)}`,
          )
        }
        if (
          (viewport.width === 1440 || viewport.width === 390) &&
          (route === '/skills' ||
            route === '/about' ||
            route === '/achievements' ||
            route === '/certifications' ||
            route === '/resume' ||
            route === '/contact')
        ) {
          await page.addScriptTag({ path: 'node_modules/axe-core/axe.min.js' })
          const violations = await page.evaluate(async () =>
            (
              await window.axe.run(document, {
                runOnly: {
                  type: 'tag',
                  values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'],
                },
              })
            ).violations.map((v) => ({
              id: v.id,
              nodes: v.nodes.map((n) => n.target),
            })),
          )
          assert(
            violations.length === 0,
            `Axe violations on ${route} (${viewport.label}/${theme}): ${JSON.stringify(violations)}`,
          )
        }
        layoutSummary.push({
          route,
          viewport: viewport.label,
          theme,
        })
      }
    }
  }
  await page.evaluate(() => {
    window.dispatchEvent(
      new CustomEvent('portfolio-theme-change', { detail: 'light' }),
    )
  })

  // 2. Skills structure, evidence navigation, ecosystem separation & zero fabricated percentages
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto(origin + '/skills')
  await page.locator('html[data-enhanced]').waitFor()
  const skillsInfo = await page.evaluate(() => {
    const mainText = document.querySelector('main')?.innerText ?? ''
    return {
      capabilityCount: document.querySelectorAll('.skills-list .skill-row')
        .length,
      evidenceLinkCount: document.querySelectorAll('.skill-evidence-link')
        .length,
      hasPercentages: /\b\d{1,3}\s*%/.test(mainText),
      hasInfra:
        mainText.includes('Infrastructure & service integrations') &&
        ['Vercel', 'Render', 'Neon', 'Firebase', 'Supabase', 'Docker'].every(
          (name) => mainText.includes(name),
        ),
      hasToolingAndAi:
        mainText.includes('Development tools & AI-assisted workflow') &&
        [
          'Git',
          'GitHub',
          'Android Studio',
          'Android SDK & Gradle',
          'Orca',
          'Codex',
          'Antigravity',
        ].every((name) => mainText.includes(name)),
      hasAdditional:
        mainText.includes('Additional familiarity') &&
        mainText.includes('Java'),
      missingIcons:
        document.querySelectorAll('.technology-list li').length -
        document.querySelectorAll('.technology-list .brand-icon').length,
    }
  })
  assert(
    skillsInfo.capabilityCount === 6 &&
      skillsInfo.evidenceLinkCount >= 14 &&
      !skillsInfo.hasPercentages &&
      skillsInfo.hasInfra &&
      skillsInfo.hasToolingAndAi &&
      skillsInfo.hasAdditional &&
      skillsInfo.missingIcons === 0,
    `Skills contract mismatch: ${JSON.stringify(skillsInfo)}`,
  )
  await page.locator('.skill-evidence-link').first().click()
  await page.waitForURL('**/projects/pcosina#architecture')
  await page.locator('#architecture').waitFor({ state: 'visible' })

  // 3. About contribution separation & education deep link
  await page.goto(origin + '/about#education')
  await page.locator('html[data-enhanced]').waitFor()
  const aboutText = await page.locator('main').innerText()
  assert(
    aboutText.includes('Individual software engineering') &&
      aboutText.includes('Collaborative academic research') &&
      aboutText.includes('AI-assisted development workflow') &&
      aboutText.includes('Seeking a software engineering internship.'),
    'About missing attribution distinctions or centralized availability',
  )
  assert(
    await page.locator('#education').isVisible(),
    'About #education anchor panel not visible',
  )

  // 4. Achievements separation, CS Expo 2026 recognition, and on-demand photo modals
  await page.goto(origin + '/achievements')
  await page.locator('html[data-enhanced]').waitFor()
  const achievementCheck = await page.evaluate(() => {
    const mainText = document.querySelector('main')?.innerText ?? ''
    const sections = Array.from(
      document.querySelectorAll('.achievement-section'),
    )
    return {
      awardSectionCount:
        sections[0]?.querySelectorAll('.achievement').length ?? 0,
      participationSectionCount:
        sections[1]?.querySelectorAll('.achievement').length ?? 0,
      hasCsExpoBestPoster:
        /Best Poster\s*—\s*3rd Place/i.test(mainText) &&
        /Team Quadrant/i.test(mainText) &&
        /PCOSina/i.test(mainText),
      hasUnsupportedClaim:
        /\b(?:96\s*(?:research\s+)?teams|363\s*(?:expected\s+)?(?:student\s+)?participants|top\s+\d+%|out\s+of\s+\d+|placeholder)\b/i.test(
          mainText,
        ),
      triggers: document.querySelectorAll('.event-image-link').length,
    }
  })
  assert(
    achievementCheck.awardSectionCount === 2 &&
      achievementCheck.participationSectionCount === 2 &&
      achievementCheck.hasCsExpoBestPoster &&
      !achievementCheck.hasUnsupportedClaim &&
      achievementCheck.triggers === 6,
    `Achievements contract mismatch: ${JSON.stringify(achievementCheck)}`,
  )
  const firstEventTrigger = page.locator('.event-image-link').first()
  await firstEventTrigger.click()
  await page.locator('dialog.image-dialog[open]').waitFor()
  await page.keyboard.press('Escape')
  assert(
    await firstEventTrigger.evaluate((el) => el === document.activeElement),
    'Achievements modal did not restore trigger focus',
  )

  // 5. Certifications structured metadata, PDF downloads, and enlarged previews (must exclude competitive awards)
  await page.goto(origin + '/certifications')
  await page.locator('html[data-enhanced]').waitFor()
  const certText = await page.locator('main').innerText()
  assert(
    certText.includes('Assessed certification') &&
      certText.includes('Professional certification') &&
      certText.includes('2rNW-XMzH') &&
      certText.includes('July 31, 2025') &&
      certText.includes('July 18, 2026') &&
      !/\b(?:cs\s*expo|neostalgia|best\s+poster)\b/i.test(certText),
    'Certifications missing structured metadata or leaked competitive CS Expo award',
  )
  const firstCertTrigger = page.locator('.certificate-image-link').first()
  await firstCertTrigger.click()
  await page.locator('dialog.image-dialog[open]').waitFor()
  await page.keyboard.press('Escape')
  assert(
    await firstCertTrigger.evaluate((el) => el === document.activeElement),
    'Certificate preview dialog did not restore focus',
  )

  // 6. Resume refined readable preview, accessible inspection, and direct download
  await page.goto(origin + '/resume')
  await page.locator('html[data-enhanced]').waitFor()
  const resumePreviewTrigger = page.locator('.resume-preview-link')
  assert(
    (await page.locator('.resume-obscured').count()) === 0 &&
      (await page.locator('.resume-preview img').count()) === 1 &&
      (await page.locator('main a[download]').count()) === 1 &&
      (await page.locator('main form').count()) === 0,
    'Refined resume layout or single-download invariant broken',
  )
  await resumePreviewTrigger.click()
  await page.locator('dialog.image-dialog[open] img').waitFor()
  await page.keyboard.press('Escape')
  assert(
    await resumePreviewTrigger.evaluate((el) => el === document.activeElement),
    'Closing resume preview dialog did not restore trigger focus',
  )
  const resumeDownloadPromise = page.waitForEvent('download')
  await page.getByRole('link', { name: 'Download resume', exact: true }).click()
  const resumeDownload = await resumeDownloadPromise
  assert(
    resumeDownload.suggestedFilename() === 'Joshua-Salvacion-Resume.pdf' &&
      !(await resumeDownload.failure()),
    'Resume direct PDF download failed',
  )

  // 7. Contact channels, shared Feedback launch/focus return, validation, loading, persistent failure & recovery (0 real emails)
  await page.goto(origin + '/contact')
  await page.locator('html[data-enhanced]').waitFor()
  assert(
    (await page.locator('.contact-availability').innerText()).includes(
      'Open to opportunities',
    ),
    'Contact missing centralized availability badge',
  )

  // Contact page Feedback trigger opens the single shared modal & restores focus to itself on Escape
  const contactFeedbackBtn = page.getByRole('button', {
    name: 'Send a message',
    exact: true,
  })
  await contactFeedbackBtn.click()
  await page.locator('dialog.feedback-dialog[open]').waitFor()
  await page.keyboard.press('Escape')
  assert(
    await contactFeedbackBtn.evaluate((el) => el === document.activeElement),
    'Closing Feedback did not restore focus to Contact Send a message button',
  )

  // Validation under upfront fail-closed transport guard: short message & native-invalid emails must make ZERO requests
  await contactFeedbackBtn.click()
  const feedbackForm = page.locator('.feedback-dialog .message-form')
  const emailInput = feedbackForm.getByLabel(/Your email/)
  const messageInput = feedbackForm.getByLabel('Your message', { exact: true })
  const sendButton = feedbackForm.getByRole('button', {
    name: 'Send message',
    exact: true,
  })

  await messageInput.fill('Too short')
  await sendButton.click()
  await feedbackForm.getByRole('alert').waitFor()
  assert(
    (await messageInput.getAttribute('aria-invalid')) === 'true' &&
      (await messageInput.evaluate((el) => el === document.activeElement)),
    'Short message validation failed to mark invalid or move focus',
  )

  const validDraft =
    'Reviewing Phase 3 contact validation, loading indicator, persistent failure recovery, and retry.'
  await messageInput.fill(validDraft)

  const invalidEmails = [
    'invalid-email',
    'a,b@example.com',
    'reviewer@-example.com',
    'reviewer@example..com',
  ]
  for (const badEmail of invalidEmails) {
    await emailInput.fill(badEmail)
    await sendButton.click()
    await feedbackForm.getByRole('alert').waitFor()
    assert(
      (await emailInput.getAttribute('aria-invalid')) === 'true' &&
        (await emailInput.evaluate((el) => el === document.activeElement)),
      `Invalid reply email validation failed for ${badEmail}`,
    )
    assert(
      (await messageInput.inputValue()) === validDraft,
      `Draft lost during email validation for ${badEmail}`,
    )
  }
  assert(
    blockedUnexpectedRequests === 0 && mockedSubmissions === 0,
    `Invalid input triggered provider request (blocked=${blockedUnexpectedRequests}, mocked=${mockedSubmissions})`,
  )

  // Loading state + transient failure + persistent failure fallback + cleared retry recovery
  await emailInput.fill('reviewer@example.com')
  transportMode = 'hold-fail'

  // Trigger 1st submission & assert visible accessible loading state while held
  await sendButton.click()
  await page
    .locator('.feedback-dialog .message-form[aria-busy="true"]')
    .waitFor()
  assert(
    (await feedbackForm.locator('button[type="submit"]').isDisabled()) &&
      (
        await feedbackForm.locator('button[type="submit"]').innerText()
      ).includes('Sending'),
    'Feedback submit loading state missing disabled indicator',
  )
  releasePendingRoute()
  await feedbackForm.getByRole('alert').waitFor()
  assert(
    mockedSubmissions === 1 &&
      (await messageInput.inputValue()) === validDraft &&
      (await feedbackForm.locator('.feedback-recovery').count()) === 0,
    'First transient failure did not preserve draft cleanly',
  )

  // Trigger 2nd consecutive failure -> persistent failure recovery path appears
  transportMode = 'fail-again'
  await sendButton.click()
  await feedbackForm.locator('.feedback-recovery').waitFor()
  assert(
    mockedSubmissions === 2 &&
      (await feedbackForm
        .locator('.feedback-recovery a[href="mailto:salvacion.jsh@gmail.com"]')
        .count()) === 1 &&
      (await messageInput.inputValue()) === validDraft,
    'Persistent failure did not surface direct email recovery while retaining draft',
  )

  // Clear fault -> Retry recovers cleanly without reopening
  transportMode = 'succeed'
  await sendButton.click()
  await page
    .locator('.feedback-dialog')
    .getByRole('heading', { name: 'Thanks for the thought.', exact: true })
    .waitFor()
  assert(
    mockedSubmissions === 3 &&
      capturedPayload?.message === validDraft &&
      capturedPayload?.email === 'reviewer@example.com',
    'Cleared retry recovery did not deliver expected mocked payload',
  )

  // Positive edge cases: plus-addressed subdomain email and omitted optional email
  for (const positiveCase of [
    { email: 'josh.salvacion+review@sub.example.co.uk', expectEmail: true },
    { email: '', expectEmail: false },
  ]) {
    await page
      .locator('.feedback-dialog')
      .getByRole('button', { name: /Send another message/ })
      .click()
    await feedbackForm
      .getByLabel('Your message', { exact: true })
      .fill(validDraft)
    await feedbackForm.getByLabel(/Your email/).fill(positiveCase.email)
    await feedbackForm
      .getByRole('button', { name: 'Send message', exact: true })
      .click()
    await page
      .locator('.feedback-dialog')
      .getByRole('heading', { name: 'Thanks for the thought.', exact: true })
      .waitFor()
    if (positiveCase.expectEmail) {
      assert(
        capturedPayload?.email === positiveCase.email,
        `Valid reply email payload mismatch: ${positiveCase.email}`,
      )
    } else {
      assert(
        !capturedPayload?.email && !capturedPayload?._replyto,
        'Omitted optional email should not send email/_replyto keys',
      )
    }
  }
  transportMode = 'forbid'
  assert(
    blockedUnexpectedRequests === 0 && mockedSubmissions === 5,
    `Unexpected FormSubmit traffic counts (blocked=${blockedUnexpectedRequests}, mocked=${mockedSubmissions})`,
  )
  await page.keyboard.press('Escape')

  // 8. 32px root text-enlargement mobile reflow + No-JS + Print checks
  const enlarged = await page
    .context()
    .browser()
    .newContext({
      viewport: { width: 390, height: 844 },
    })
  try {
    const ep = await enlarged.newPage()
    for (const route of routes) {
      await ep.goto(origin + route)
      await ep.locator('html[data-enhanced]').waitFor()
      await ep.addStyleTag({ content: 'html { font-size: 32px !important; }' })
      const overflow = await ep.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      )
      assert(!overflow, `32px enlarged text overflow on ${route} at 390px`)
    }
  } finally {
    await enlarged.close()
  }

  const nojs = await page
    .context()
    .browser()
    .newContext({
      javaScriptEnabled: false,
      viewport: { width: 390, height: 844 },
    })
  try {
    const np = await nojs.newPage()
    for (const route of routes) {
      const resp = await np.goto(origin + route)
      assert(resp.status() === 200, `No-JS status failure on ${route}`)
      assert(
        (await np.locator('main h1').count()) === 1,
        `No-JS heading missing on ${route}`,
      )
      if (route === '/contact') {
        assert(
          !(await np.locator('.contact-feedback-action').isVisible()) &&
            (await np.locator('.contact-nojs-note').isVisible()),
          'No-JS Contact feedback progressive fallback incorrect',
        )
      }
    }
  } finally {
    await nojs.close()
  }

  // Print mode hides interactive-only feedback triggers cleanly
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.emulateMedia({ media: 'print' })
  await page.goto(origin + '/contact')
  await page.locator('html[data-enhanced]').waitFor()
  assert(
    !(await page.locator('.contact-feedback-action').isVisible()) &&
      !(await page.locator('.feedback-trigger').isVisible()),
    'Interactive feedback controls remained visible in print media',
  )
  await page.emulateMedia({ media: 'screen' })

  assert(
    pageErrors.length === 0,
    `Uncaught page errors: ${pageErrors.join('; ')}`,
  )
  return {
    responsiveAccessibilityChecks: layoutSummary.length,
    skillsEvidenceAndIcons: 'pass',
    aboutAttributionAndDeepLink: 'pass',
    achievementsSplitAndCsExpoGate: 'pass',
    certificationsMetadataAndPreviews: 'pass',
    resumeObscuredAndUngatedDownload: 'pass',
    contactAndFeedbackRecovery: {
      rejectedBeforeNetworkCases: 1 + invalidEmails.length,
      mockedSubmissions,
      blockedUnexpectedRequests,
      validationLoadingPersistentFallbackRecovery: 'pass',
    },
    enlargedTextNoJsAndPrint: 'pass',
    pageErrors: 0,
  }
}
