import { expect, test } from '@playwright/test'
import { DEMO_SEED_INTAKE_TOKENS } from '../lib/demo/demoData'

test.describe('Demo client-safe copy', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      try {
        for (const key of Object.keys(localStorage).filter((x) => x.startsWith('lawintake-demo-'))) {
          localStorage.removeItem(key)
        }
        for (const key of Object.keys(sessionStorage).filter((x) => x.startsWith('lawintake-demo-'))) {
          sessionStorage.removeItem(key)
        }
      } catch {
        /* ignore */
      }
    })
  })

  test('intake form does not show the internal file reference', async ({ page }) => {
    await page.goto(`/demo/intake/${DEMO_SEED_INTAKE_TOKENS.pendingClient}`)
    await expect(page.getByTestId('demo-intake-form')).toBeVisible()
    await expect(page.getByText('File reference (internal)')).toHaveCount(0)
  })

  test('intake form discloses the AI assistant and asks about an existing lawyer', async ({ page }) => {
    await page.goto(`/demo/intake/${DEMO_SEED_INTAKE_TOKENS.pendingClient}`)
    const notice = page.getByTestId('demo-intake-ai-notice')
    await expect(notice).toBeVisible()
    await expect(notice).toContainText('AI assistant')
    await expect(notice).toContainText('not a lawyer')
    await expect(notice).toContainText('Already have a lawyer?')
    await expect(notice).toContainText('A lawyer must review this AI draft.')
    await expect(page.getByText('AI draft - staff to review')).toHaveCount(0)
  })

  test('invalid FinCEN cert link does not send the client to staff pages', async ({ page }) => {
    await page.goto('/demo/fincen-cert/does-not-exist')
    await expect(page.getByTestId('demo-fincen-cert-not-found')).toBeVisible()
    await expect(page.getByRole('link', { name: 'Back to Matters' })).toHaveCount(0)
    await expect(page.getByRole('link', { name: 'Back to demo' })).toHaveCount(0)
  })

  test('submitted FinCEN cert does not link to Matters or Dashboard', async ({ page }) => {
    await page.addInitScript(() => {
      const request = {
        id: 'fincen-cert-req-copy',
        token: 'fincen-cert-copy-token',
        matterId: 'matter-002',
        createdAt: '2026-12-23T10:00:00.000Z',
        recipientName: 'Marcus Delgado',
        recipientEmail: 'marcus@example.com',
        certUrl: '/demo/fincen-cert/fincen-cert-copy-token',
        status: 'submitted',
        submittedAt: '2026-12-23T10:05:00.000Z',
        submittedOwners: [],
      }
      localStorage.setItem(
        'lawintake-demo-fincen-cert-requests-v1',
        JSON.stringify({ v: 1, data: [request] }),
      )
    })

    await page.goto('/demo/fincen-cert/fincen-cert-copy-token')
    await expect(page.getByRole('heading', { name: 'Thank you — your certification has been received.' })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Open matter (Matters list)' })).toHaveCount(0)
    await expect(page.getByRole('link', { name: 'Open matter (Dashboard)' })).toHaveCount(0)
    await expect(page.getByText('Open matter')).toHaveCount(0)
  })
})
