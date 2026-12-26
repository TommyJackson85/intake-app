import { expect, test } from '@playwright/test'

test.describe('Demo portal status message', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      try {
        if (sessionStorage.getItem('lawintake-demo-e2e-ready') === '1') return
        for (const key of Object.keys(localStorage).filter((x) => x.startsWith('lawintake-demo-'))) {
          localStorage.removeItem(key)
        }
        for (const key of Object.keys(sessionStorage).filter((x) => x.startsWith('lawintake-demo-'))) {
          sessionStorage.removeItem(key)
        }
        sessionStorage.setItem('lawintake-demo-e2e-ready', '1')
      } catch {
        /* ignore */
      }
    })
  })

  test('matter-001 portal shows a client-safe readiness status line', async ({ page }) => {
    await page.route('**/api/demo-ai', async (route) => {
      const body = route.request().postDataJSON() as {
        feature?: string
        payload?: { statusLabel?: string; clientFacingSummary?: string; pendingItems?: string[] }
      }
      if (body.feature !== 'portalStatus') {
        await route.continue()
        return
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          ok: true,
          feature: 'portalStatus',
          source: 'mock',
          data: {
            statusLabel: body.payload?.statusLabel ?? 'File update',
            clientFacingSummary: body.payload?.clientFacingSummary ?? 'Your firm is updating this file.',
            pendingItems: body.payload?.pendingItems ?? [],
          },
        }),
      })
    })

    await page.goto('/demo/portal/demo-portal-matter-001')
    const message = page.getByTestId('demo-portal-status-message')
    await expect(message).toBeVisible()
    await expect(message).toContainText('Your closing date is confirmed.')
    await expect(message).toContainText('Closing documents are still being prepared.')
    await expect(message).not.toContainText('requested document')
    await expect(page.getByTestId('demo-portal-waiting-documents')).toContainText('1 requested document')
    await expect(message).not.toContainText('AML')
    await expect(message).not.toContainText('ALTA')
    await expect(message).not.toContainText('payoff')
    await expect(message).not.toContainText('Cleared to Close')
    await expect(page.getByText('AI draft - staff to review')).toHaveCount(0)
    await expect(page.getByTestId('demo-portal-status-draft-label')).toHaveCount(0)
  })

  test('portal shows AI status text only after staff approve the draft', async ({ page }) => {
    await page.route('**/api/demo-ai', async (route) => {
      const body = route.request().postDataJSON() as { feature?: string }
      if (body.feature !== 'portalStatus') {
        await route.continue()
        return
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          ok: true,
          feature: 'portalStatus',
          source: 'mock',
          data: {
            statusLabel: 'Closing date confirmed',
            clientFacingSummary: 'Staff-approved portal update for this closing file.',
            pendingItems: [],
          },
        }),
      })
    })

    await page.goto('/demo/portal/demo-portal-matter-001')
    await expect(page.getByTestId('demo-portal-status-message')).toContainText('Your closing date is confirmed.')
    await expect(page.getByTestId('demo-portal-status-message')).not.toContainText('Staff-approved portal update')
    await expect(page.getByTestId('demo-portal-status-draft-label')).toHaveCount(0)

    await page.goto('/demo/matters?matter=FL-2026-001')
    const review = page.getByTestId('demo-portal-status-review-card')
    await expect(review).toBeVisible({ timeout: 20_000 })
    await expect(review.getByTestId('demo-portal-status-review-label')).toHaveText('AI draft - staff to review')
    await expect(review.getByTestId('demo-portal-status-review-disclosure')).toContainText(
      'A lawyer must review this AI draft.',
    )
    await expect(review.getByTestId('demo-portal-status-review-body')).toContainText('Staff-approved portal update', {
      timeout: 15_000,
    })
    await review.getByTestId('demo-portal-status-approve').click()
    await expect(review.getByTestId('demo-portal-status-review-label')).toHaveText('Portal status approved')

    await page.goto('/demo/portal/demo-portal-matter-001')
    await expect(page.getByTestId('demo-portal-status-message')).toContainText('Staff-approved portal update')
    const reviewed = page.getByTestId('demo-portal-status-draft-label')
    await expect(reviewed).toBeVisible()
    await expect(reviewed).toContainText('Reviewed status update')
    await expect(reviewed).toContainText('not a lawyer')
    await expect(page.getByText('AI draft - staff to review')).toHaveCount(0)
  })

  test('closed and intake portals show plain-language status lines', async ({ page }) => {
    await page.goto('/demo/portal/demo-portal-matter-004')
    await expect(page.getByTestId('demo-portal-status-message')).toContainText('This transaction is closed.')

    await page.goto('/demo/portal/demo-portal-matter-007')
    await expect(page.getByTestId('demo-portal-status-message')).toContainText('Your file is open.')
    await expect(page.getByTestId('demo-portal-status-message')).not.toContainText('lender figure')
    await expect(page.getByTestId('demo-portal-status-message')).not.toContainText('AML')
  })
})
