const UNPUBLISHED_AWARD_RULE = {
  code: 'UNPUBLISHED_CS_EXPO',
  reason:
    'Unpublished CS Expo recognition identifier present in production output',
  pattern: /\b(?:cs\s*expo|neostalgia|cs-expo)\b/gi,
}

const RECOGNITION_CLAIM_RULES = [
  {
    code: 'UNSUPPORTED_COMPETITION_DENOMINATOR',
    reason:
      'Unsupported competition team/entry denominator or ranking count in recognition text',
    pattern:
      /\b(?:(?:out\s+of|among|from)\s+\d+\s+(?:competing\s+)?(?:teams?|entries|groups?|finalists?|participants?|applicants?)|(?:1st|first|2nd|second|3rd|third)\s+(?:place\s+)?(?:out\s+)?of\s+\d+(?:\s+(?:teams?|entries|groups?|finalists?|participants?))?|placed\s+#?\d+\s+(?:out\s+)?of\s+\d+|\d+\s+competing\s+(?:teams?|entries|projects?|groups?|finalists?)\b|\b96\s*(?:teams?|entries|projects?|groups?|finalists?))\b/gi,
  },
  {
    code: 'UNSUPPORTED_COMPETITION_PERCENTILE',
    reason: 'Unsupported competition percentile claim in recognition text',
    pattern: /(?:^|[^\w])(top\s+\d+(?:\.\d+)?\s*%)(?=$|[\s.,;:!?)\]}"'<])/gi,
    group: 1,
  },
  {
    code: 'UNAPPROVED_RECOGNITION_PLACEHOLDER',
    reason: 'Unapproved placeholder copy in recognition or poster text',
    pattern:
      /\b(?:tbd|tba|placeholder|coming\s+soon|to\s+be\s+announced|to\s+be\s+determined|pending\s+(?:award|poster|result|verification))\b/gi,
  },
]

function stripTags(value) {
  return value
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Extract rendered HTML blocks belonging to recognition/achievement containers
 * using balanced tag depth so nested elements remain intact while unrelated
 * page copy (engineering benchmarks, srcset widths, etc.) is excluded.
 */
function extractRecognitionRegions(html, source) {
  if (/^(?:.*[/\\])?achievements\.html$/i.test(source)) {
    const mainMatch = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)
    return [stripTags(mainMatch ? mainMatch[1] : html)]
  }

  const regions = []
  const openTagPattern =
    /<(section|article|div|aside)\b([^>]*\b(?:recognition|achievement)[^>]*)>/gi
  for (const openMatch of html.matchAll(openTagPattern)) {
    const tagName = openMatch[1].toLowerCase()
    const startIndex = openMatch.index + openMatch[0].length
    const tagScanner = new RegExp(`</?${tagName}\\b[^>]*>`, 'gi')
    tagScanner.lastIndex = startIndex
    let depth = 1
    let endIndex = html.length
    let token
    while ((token = tagScanner.exec(html)) !== null) {
      if (token[0].startsWith('</')) depth--
      else depth++
      if (depth === 0) {
        endIndex = token.index
        break
      }
    }
    regions.push(stripTags(html.slice(startIndex, endIndex)))
  }
  return regions
}

/**
 * Validate production surfaces against:
 * 1. Global unpublished CS Expo identifier gate (`UNPUBLISHED_CS_EXPO`).
 * 2. Achievement-scoped recognition claim validation (`UNSUPPORTED_COMPETITION_DENOMINATOR`,
 *    `UNSUPPORTED_COMPETITION_PERCENTILE`, `UNAPPROVED_RECOGNITION_PLACEHOLDER`) restricted
 *    strictly to structured/rendered recognition contexts so unrelated technical content
 *    such as `960w` srcset descriptors or synthetic engineering metrics is never rejected.
 *
 * @param {{ source: string; text: string; scope?: 'recognition' | 'auto' }[]} surfaces
 * @returns {{ source: string; code: string; match: string; reason: string }[]}
 */
export function validateProductionRecognition(surfaces) {
  const violations = []
  for (const { source, text, scope = 'auto' } of surfaces) {
    UNPUBLISHED_AWARD_RULE.pattern.lastIndex = 0
    for (const match of text.matchAll(UNPUBLISHED_AWARD_RULE.pattern)) {
      violations.push({
        source,
        code: UNPUBLISHED_AWARD_RULE.code,
        match: match[0],
        reason: UNPUBLISHED_AWARD_RULE.reason,
      })
    }

    const regions =
      scope === 'recognition'
        ? [stripTags(text)]
        : extractRecognitionRegions(text, source)

    for (const regionText of regions) {
      if (!regionText) continue
      for (const rule of RECOGNITION_CLAIM_RULES) {
        rule.pattern.lastIndex = 0
        for (const match of regionText.matchAll(rule.pattern)) {
          violations.push({
            source,
            code: rule.code,
            match: rule.group ? match[rule.group] : match[0],
            reason: rule.reason,
          })
        }
      }
    }
  }
  return violations
}

/**
 * Validate structured recognition records and verify that any `published: false`
 * records are absent from rendered HTML/meta production surfaces.
 *
 * @param {{ id: string; title: string; type?: string; date?: string; summary?: string; description?: string; published?: boolean }[]} entries
 * @param {{ source: string; text: string }[]} renderedSurfaces
 */
export function validateStructuredRecognition(entries, renderedSurfaces) {
  const violations = []
  for (const entry of entries) {
    const published = entry.published !== false
    const copy = [
      entry.title,
      entry.type ?? '',
      entry.date ?? '',
      entry.summary ?? '',
      entry.description ?? '',
    ]
      .filter(Boolean)
      .join(' ')

    if (published) {
      violations.push(
        ...validateProductionRecognition([
          {
            source: `recognition:${entry.id || entry.title}`,
            text: copy,
            scope: 'recognition',
          },
        ]),
      )
    } else {
      for (const surface of renderedSurfaces) {
        const normalized = stripTags(surface.text).toLowerCase()
        if (entry.title && normalized.includes(entry.title.toLowerCase())) {
          violations.push({
            source: surface.source,
            code: 'UNPUBLISHED_RECOGNITION_LEAKED',
            match: entry.title,
            reason:
              'Recognition entry marked published:false appeared in production output',
          })
        }
      }
    }
  }
  return violations
}
