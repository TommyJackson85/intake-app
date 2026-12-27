/**
 * Folder URLs for the static marketing pages in `public/`.
 * GitHub Pages serves these as directories. The Next.js app otherwise strips the
 * trailing slash and returns 404 because there is no App Router page at that path.
 */

export const MARKETING_STATIC_FOLDERS = [
  '/insights',
  '/insights/why-email-client-intake-causes-transaction-delays',
  '/insights/real-estate-file-ready-checklist',
  '/insights/making-condo-due-diligence-easier-to-track',
  '/insights/assets/email-intake-linkedin-graphic',
  '/insights/assets/file-ready-linkedin-graphic',
  '/product/sample-workspace',
  '/product/sample-workspace/workspace',
] as const

const MARKETING_STATIC_FOLDER_SET = new Set<string>(MARKETING_STATIC_FOLDERS)

/** Path without a trailing slash, or null when the request is not a marketing folder. */
export function marketingStaticFolder(pathname: string): string | null {
  if (!pathname || pathname === '/') return null
  const normalized = pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname
  return MARKETING_STATIC_FOLDER_SET.has(normalized) ? normalized : null
}

/** `index.html` path that should be served for a marketing folder request. */
export function marketingStaticIndexPath(pathname: string): string | null {
  const folder = marketingStaticFolder(pathname)
  return folder ? `${folder}/index.html` : null
}
