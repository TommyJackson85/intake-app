'use client'

import { usePathname } from 'next/navigation'
import DemoAiConsentNotice from '@/components/demo/DemoAiConsentNotice'

/**
 * Client token routes (`/demo/portal`, `/demo/intake`, `/demo/fincen-cert`)
 * render without the staff sidebar, Reset control, or mobile staff nav.
 */
export default function DemoClientLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const isPortal = Boolean(pathname?.startsWith('/demo/portal'))

  return (
    <div
      data-testid="demo-client-shell"
      style={{
        minHeight: '100vh',
        background: isPortal ? '#f9fafb' : '#fcfcf9',
        boxSizing: 'border-box',
      }}
    >
      {isPortal ? (
        <>
          <DemoAiConsentNotice portal />
          {children}
        </>
      ) : (
        <div className="px-4 py-6 lg:px-10 lg:py-10" style={{ maxWidth: 880, margin: '0 auto' }}>
          <DemoAiConsentNotice />
          {children}
        </div>
      )}
    </div>
  )
}
