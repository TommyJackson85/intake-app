'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

/**
 * App-wide not-found. Demo-matter recovery is shown only on /demo routes.
 * Other missing pages get generic copy.
 */
export default function RootNotFound() {
  const pathname = usePathname() || ''
  const isDemoRoute = pathname === '/demo' || pathname.startsWith('/demo/')

  return (
    <main
      style={{
        minHeight: '60vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
        background: '#fcfcf9',
      }}
    >
      <section
        role="status"
        aria-live="polite"
        data-testid={isDemoRoute ? 'demo-page-not-found' : 'page-not-found'}
        style={{
          background: 'white',
          border: '1px solid rgba(94,82,64,0.2)',
          borderRadius: 8,
          padding: 24,
          maxWidth: 560,
          width: '100%',
        }}
      >
        <h1 style={{ marginTop: 0, marginBottom: 8, fontSize: 22, fontWeight: 900, color: '#134252' }}>
          Page not found
        </h1>
        <p style={{ marginTop: 0, marginBottom: 18, color: '#627c71', fontSize: 14, lineHeight: 1.45 }}>
          {isDemoRoute
            ? 'We couldn’t find that page. If you were looking for a demo matter, it may have been removed or the link may be incorrect.'
            : 'We couldn’t find that page. The link may be incorrect.'}
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          {isDemoRoute ? (
            <Link
              href="/demo/matters"
              data-testid="demo-matters-recovery-link"
              style={{
                display: 'inline-flex',
                background: '#208096',
                color: 'white',
                padding: '10px 16px',
                borderRadius: 6,
                fontWeight: 800,
                fontSize: 14,
                textDecoration: 'none',
              }}
            >
              Back to matters
            </Link>
          ) : null}
          <Link
            href="/"
            style={{
              display: 'inline-flex',
              background: isDemoRoute ? '#fff' : '#208096',
              color: isDemoRoute ? '#134252' : 'white',
              padding: '10px 16px',
              borderRadius: 6,
              fontWeight: 800,
              fontSize: 14,
              textDecoration: 'none',
              border: isDemoRoute ? '1px solid rgba(94,82,64,0.3)' : 'none',
            }}
          >
            Go home
          </Link>
        </div>
      </section>
    </main>
  )
}
