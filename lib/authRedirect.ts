const STABLE_APP_ORIGIN = 'https://intake-app-dun.vercel.app'
const UNIQUE_DEPLOYMENT_HOST = /^intake-[a-z0-9]+-tommyjackson85\.vercel\.app$/i

function normalizeOrigin(value: string): string | null {
  try {
    const url = new URL(value)
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null
    return url.origin
  } catch {
    return null
  }
}

/**
 * Auth emails must land on a durable site URL.
 * Unique Vercel deployment hosts are temporary and often return DEPLOYMENT_NOT_FOUND.
 */
export function stableAuthOrigin(currentOrigin: string): string {
  const origin = normalizeOrigin(currentOrigin)
  if (!origin) return STABLE_APP_ORIGIN

  const host = new URL(origin).hostname
  if (UNIQUE_DEPLOYMENT_HOST.test(host)) return STABLE_APP_ORIGIN
  return origin
}

export function authRedirectUrl(currentOrigin: string, path: string): string {
  const safePath = path.startsWith('/') ? path : `/${path}`
  return `${stableAuthOrigin(currentOrigin)}${safePath}`
}
