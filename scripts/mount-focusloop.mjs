/** Root-relative asset URLs survive the host's directory-index/clean-URL redirects. */
export function mountFocusLoopHtml(html) {
  return html.replace(
    /\b(href|src|poster)="([^"]+)"/g,
    (original, attribute, url) => {
      if (/^(?:#|\/|[a-z][a-z0-9+.-]*:)/i.test(url)) return original
      return `${attribute}="/demos/focusloop/${url}"`
    },
  )
}
