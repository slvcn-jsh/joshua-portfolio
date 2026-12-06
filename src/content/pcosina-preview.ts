export const pcosinaPreparedOrigin = 'https://pcosina.joshuasalvacion.dev'

/** The same explicit public setting is used by Vite and the static renderer. */
export function resolvePcosinaPreviewUrl(
  raw: string,
  allowLocal = false,
): string | undefined {
  if (!raw.trim()) return undefined
  const url = new URL(raw)
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
  if (
    url.username ||
    url.password ||
    url.pathname !== '/' ||
    url.search ||
    url.hash ||
    (url.origin !== pcosinaPreparedOrigin &&
      !(allowLocal && local && url.protocol === 'http:'))
  ) {
    throw new Error(
      'PCOSINA_PREVIEW_URL must be the prepared HTTPS origin, or an explicit loopback origin in development.',
    )
  }
  return url.origin
}

export function configuredPcosinaPreview():
  { embed: string; fullView: string } | undefined {
  const raw =
    typeof __PCOSINA_PREVIEW_URL__ === 'undefined'
      ? ''
      : __PCOSINA_PREVIEW_URL__
  const local =
    typeof __PCOSINA_PREVIEW_LOCAL__ !== 'undefined' &&
    __PCOSINA_PREVIEW_LOCAL__
  const origin = resolvePcosinaPreviewUrl(raw, local)
  if (!origin) return undefined
  return { embed: `${origin}/?demo=1&embed=1`, fullView: `${origin}/?demo=1` }
}
