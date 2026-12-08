import assert from 'node:assert/strict'
import { posix } from 'node:path'

/** Root-relative asset URLs survive the host's directory-index/clean-URL redirects. */
export function mountFocusLoopHtml(html, sourcePath = 'index.html') {
  const sourceDir = posix.dirname(sourcePath)
  return html.replace(
    /\b(href|src|poster)="([^"]+)"/g,
    (original, attribute, url) => {
      if (/^(?:#|\/|[a-z][a-z0-9+.-]*:)/i.test(url)) return original
      const hashIndex = url.indexOf('#')
      const pathPart = hashIndex === -1 ? url : url.slice(0, hashIndex)
      const fragment = hashIndex === -1 ? '' : url.slice(hashIndex)
      const resolved = posix.normalize(
        sourceDir === '.' ? pathPart : posix.join(sourceDir, pathPart),
      )
      assert(
        resolved.length > 0 &&
          resolved !== '.' &&
          !resolved.startsWith('..') &&
          !resolved.startsWith('/'),
        `Invalid FocusLoop HTML relative URL ${url} in ${sourcePath}`,
      )
      return `${attribute}="/demos/focusloop/${resolved}${fragment}"`
    },
  )
}

export function unmountFocusLoopHtml(html, sourcePath = 'index.html') {
  const sourceDir = posix.dirname(sourcePath)
  return html.replace(
    /\b(href|src|poster)="\/demos\/focusloop\/([^"]+)"/g,
    (_, attribute, rest) => {
      const hashIndex = rest.indexOf('#')
      const mountedPath = hashIndex === -1 ? rest : rest.slice(0, hashIndex)
      const fragment = hashIndex === -1 ? '' : rest.slice(hashIndex)
      const rel =
        sourceDir === '.' ? mountedPath : posix.relative(sourceDir, mountedPath)
      return `${attribute}="${rel}${fragment}"`
    },
  )
}
