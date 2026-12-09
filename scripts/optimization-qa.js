/* eslint-disable @typescript-eslint/no-unused-expressions */
;async (page) => {
  const origin = 'http://127.0.0.1:4173'
  const assert = (condition, message) => {
    if (!condition) throw new Error(message)
  }
  const auditTokenRules = [
    {
      name: 'sourceInputs',
      pattern: /\bsourceInputs\b/,
    },
    {
      name: 'manifestSha256',
      pattern: /\bmanifestSha256\b/,
    },
    {
      name: 'changesSha256',
      pattern: /\bchangesSha256\b/,
    },
    {
      name: 'packageSource',
      pattern: /\bpackageSource\b/,
    },
    {
      name: 'sourceAnchor',
      pattern: /\bsourceAnchor\b/,
    },
    {
      name: 'contentCompatibleAncestor',
      pattern: /\bcontentCompatibleAncestor\b/,
    },
    {
      name: 'mvp-results-anchor',
      pattern: /docs\/verification\/mvp-results\.json/,
    },
    {
      name: 'native-ui-anchor',
      pattern: /docs\/qa\/evidence\/native-ui-verification\.json/,
    },
    {
      name: 'barion-manifest-sha256',
      pattern:
        /93dd058c462f868ac615e6149b21b99990daf499f72ab77156e511bc53201813/,
    },
    {
      name: 'freshkeep-manifest-sha256',
      pattern:
        /770b72cd3f7fdf7217550e169171fb0e267188125c6826c652b73e19d0f0633c/,
    },
    {
      name: 'barion-changes-sha256',
      pattern:
        /a57ec7f4dcbeb91ceb6ff05c309a43c4dc5d3654b4742f62475dc754ea701ea6/,
    },
    {
      name: 'freshkeep-changes-sha256',
      pattern:
        /25f6f2dcd1d6b4b37c1b4dc4190f9724ed61d5ee31d0314741cb05cbc44ef759/,
    },
    {
      name: 'pcosina-manifest-sha256',
      pattern:
        /5b8dca73bcba18f0cb349497b8df825f08f5ee8fb62fda52c250865ce8ffdd01/,
    },
    {
      name: 'pcosina-changes-sha256',
      pattern:
        /edc1b0f9641ba21d9992614f50d4a3d4140b9caa6c21e369bea2d6b80ebfaa93/,
    },
    {
      name: 'resolveops-manifest-sha256',
      pattern:
        /4be30ef14ae70a0078b80cfd247aee8a629cf681636cc54b4db45e97f35fbbc2/,
    },
    {
      name: 'resolveops-changes-sha256',
      pattern:
        /1dc03f3339804181ed0802c08832baaf559a5510f11be0bdcdf02eb94bb41ae3/,
    },
    {
      name: 'procura-manifest-sha256',
      pattern:
        /d96d25f4b0fff45f13fc6ac1680bac716a0c47262f68c65021cb3af290323727/,
    },
    {
      name: 'procura-changes-sha256',
      pattern:
        /0926b72e31b10feaec92adc83af957fcf3d39c20d95124a77c3714a38e1ac079/,
    },
    {
      name: 'procura-dirty-inputs-sha256',
      pattern:
        /60b8d1d6bfd2d31570430b1c554d587baf2cfa813a89997bc351f38d43735d83/,
    },
  ]
  const findAuditLeakage = (jsText) =>
    auditTokenRules
      .filter((rule) => rule.pattern.test(jsText))
      .map((rule) => rule.name)

  // Positive regression fixture: prove leakage detector catches each core audit token and ignores clean code.
  assert(
    findAuditLeakage('export const x={demoUrl:"https://example.test"};')
      .length === 0,
    'Audit leakage scanner flagged a clean JS snippet',
  )
  for (const [token, sample] of [
    ['sourceInputs', 'const a={sourceInputs:["docs/a.md"]};'],
    [
      'manifestSha256',
      'const b={manifestSha256:"0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef"};',
    ],
    [
      'changesSha256',
      'const c={changesSha256:"fedcba9876543210fedcba9876543210fedcba9876543210fedcba9876543210"};',
    ],
  ]) {
    const detected = findAuditLeakage(sample)
    assert(
      detected.includes(token),
      `Positive audit leakage fixture failed to detect ${token}`,
    )
  }

  const contexts = []
  const measurements = {}
  try {
    for (const path of ['/contact', '/']) {
      const context = await page
        .context()
        .browser()
        .newContext({
          viewport: { width: 1366, height: 768 },
          reducedMotion: 'reduce',
        })
      contexts.push(context)
      const p = await context.newPage()
      await p.goto(origin + path)
      await p.locator('html[data-enhanced]').waitFor()
      const assets = await p.evaluate(() =>
        performance
          .getEntriesByType('resource')
          .filter((r) => r.name.endsWith('.js'))
          .map((r) => ({ url: r.name, decoded: r.decodedBodySize })),
      )
      assert(
        !assets.some((a) => /\/assets\/(CaseStudy|projects)-/.test(a.url)),
        path + ': full cases loaded unnecessarily',
      )
      if (path === '/contact')
        assert(
          !assets.some((a) =>
            /\/assets\/(Home|project-index|QuickExploreBoundary|QuickExplore|ShowcaseVideoPlayer|showcase-contract|catalog-meta)-/.test(
              a.url,
            ),
          ),
          'Contact downloads project UI/data',
        )
      const chunkBreakdown = []
      for (const asset of assets) {
        const response = await p.request.get(asset.url)
        assert(
          response.status() === 200,
          `${path}: failed to fetch loaded JS asset ${asset.url}`,
        )
        const body = await response.text()
        const leaked = findAuditLeakage(body)
        assert(
          leaked.length === 0,
          `${path}: transitive JS chunk ${new URL(asset.url).pathname} leaked audit metadata (${leaked.join(', ')})`,
        )
        chunkBreakdown.push({
          path: new URL(asset.url).pathname,
          decoded: asset.decoded,
        })
      }
      measurements[path] = {
        decodedJavaScript: assets.reduce((sum, a) => sum + a.decoded, 0),
        chunks: assets.length,
        chunkBreakdown,
      }
      assert(
        measurements[path].decodedJavaScript < 325000,
        path + ': initial JavaScript budget exceeded',
      )
      if (path === '/') {
        await p
          .getByText('Seeking a software engineering internship.', {
            exact: true,
          })
          .waitFor()
        const logo = p.locator('.education-mini-mark img')
        assert(
          (await logo.evaluate((img) => img.currentSrc)).includes(
            'feu-tech-64.webp',
          ),
          'Oversized education badge',
        )
        assert(
          !(await p.evaluate(() =>
            performance
              .getEntriesByType('resource')
              .some((r) => r.name.endsWith('/brands/feu-tech.webp')),
          )),
          'Original logo still requested',
        )
        await p
          .locator('#showcase-pcosina .teaser-poster')
          .evaluate(async (img) => {
            if (!img.complete) await img.decode()
          })
        assert(
          await p
            .locator('#showcase-pcosina .teaser-poster')
            .evaluate((img) => img.naturalWidth > 0),
          'Flagship teaser poster did not load',
        )
        assert(
          !(await p.evaluate(() =>
            performance
              .getEntriesByType('resource')
              .some((r) => /\.mp4(?:$|\?)/i.test(r.name)),
          )),
          'Initial load requested .mp4 before playback',
        )
        await p.screenshot({
          path: 'output/playwright/optimized-home-1366.png',
          animations: 'disabled',
        })
      }
    }
    await page.goto(origin + '/projects')
    await page.locator('html[data-enhanced]').waitFor()
    assert(
      (await page.locator('.collection-card[data-featured="true"]').count()) ===
        2,
      'Expected two featured case studies',
    )
    assert(
      (await page.locator('.collection-card').count()) === 6,
      'A project was removed',
    )
    assert(
      (await page.locator('video, iframe').count()) === 0,
      'Catalog mounted eager video or iframe before Quick Explore',
    )
    await page.goto(origin + '/projects/barion')
    await page.locator('html[data-enhanced]').waitFor()
    await page.getByRole('tab', { name: 'Experience', exact: true }).click()
    assert(
      (await page.locator('video').count()) === 0,
      'Recording player mounted before opening',
    )
    const recording = page.locator('.recording-disclosure > summary')
    await recording.click()
    await page.locator('video').evaluate((video) => video.play())
    await page.waitForFunction(() => !document.querySelector('video').paused)
    await recording.click()
    await page.waitForFunction(() => document.querySelector('video').paused)
    const fallback = await page.context().browser().newContext()
    contexts.push(fallback)
    const p = await fallback.newPage()
    await p.route('**/assets/Contact-*.js', (route) => route.abort())
    await p.goto(origin + '/contact')
    await p
      .getByRole('heading', {
        name: 'Contact',
        exact: true,
      })
      .waitFor()
    assert(
      (await p.locator('a[href="mailto:salvacion.jsh@gmail.com"]').count()) > 0,
      'Chunk failure removed native contact path',
    )
    return {
      measurements,
      auditLeakCheck: 'passed (transitive graph + positive fixture)',
      featuredProjects: 2,
      allProjects: 6,
      chunkFailureFallback: 'static contact preserved',
      recording: 'mounts on opening and pauses on closing',
    }
  } finally {
    await Promise.all(contexts.map((context) => context.close()))
  }
}
