/** Preserve the native-project bundle while mounting HTML under Vercel clean URLs. */
export function mountFreshKeepHtml(html) {
  return html.replace(
    /\b(href|src|poster)="([^"]+)"/g,
    (original, attribute, url) => {
      if (/^(?:#|\/|[a-z][a-z0-9+.-]*:)/i.test(url)) return original
      return `${attribute}="/demos/freshkeep/${url}"`
    },
  )
}
