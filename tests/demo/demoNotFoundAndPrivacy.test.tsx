/** @vitest-environment jsdom */
import React from 'react'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'

const pathname = vi.hoisted(() => ({ current: '/' }))

vi.mock('next/navigation', () => ({
  usePathname: () => pathname.current,
}))

import RootNotFound from '@/app/not-found'
import DemoNotFound from '@/app/demo/not-found'
import PrivacyPage from '@/app/privacy/page'

afterEach(() => {
  cleanup()
  pathname.current = '/'
})

describe('not-found copy', () => {
  it('mentions demo matters on a /demo route', () => {
    pathname.current = '/demo/missing-page'
    render(<RootNotFound />)
    expect(screen.getByText(/demo matter/i)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Back to matters' })).toHaveAttribute('href', '/demo/matters')
  })

  it('does not mention demo matters outside /demo routes', () => {
    pathname.current = '/missing-page'
    render(<RootNotFound />)
    expect(screen.queryByText(/demo matter/i)).toBeNull()
    expect(screen.queryByRole('link', { name: 'Back to matters' })).toBeNull()
    expect(screen.getByRole('link', { name: 'Go home' })).toHaveAttribute('href', '/')
  })

  it('keeps demo-matter copy on the demo not-found page', () => {
    render(<DemoNotFound />)
    expect(screen.getByText(/demo matter/i)).toBeInTheDocument()
    expect(screen.getByTestId('demo-page-not-found')).toBeInTheDocument()
  })
})

describe('privacy page date', () => {
  it('shows a fixed last-updated date', () => {
    const source = readFileSync(path.join(process.cwd(), 'app/privacy/page.tsx'), 'utf8')
    expect(source).toContain('Last updated: February 16, 2026')
    expect(source).not.toContain('new Date()')

    render(<PrivacyPage />)
    expect(screen.getByText('Last updated: February 16, 2026')).toBeInTheDocument()
  })
})

describe('terms and portal agreement dates', () => {
  it('use a fixed last-updated date instead of today', () => {
    for (const file of ['app/terms/page.tsx', 'app/portal-agreement/page.tsx']) {
      const source = readFileSync(path.join(process.cwd(), file), 'utf8')
      expect(source, file).toContain('Last updated: February 16, 2026')
      expect(source, file).not.toContain('new Date()')
    }
  })
})
