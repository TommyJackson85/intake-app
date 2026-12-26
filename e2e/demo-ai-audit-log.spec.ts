import { expect, test } from '@playwright/test'

const KNOWN_FILE_ID = 'FL-2026-001'

async function mockDemoAi(page: import('@playwright/test').Page) {
  await page.route('**/api/demo-ai', async (route) => {
    const body = route.request().postDataJSON() as {
      feature?: string
      payload?: Record<string, unknown>
    }
    if (body.feature === 'portalStatus') {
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
      return
    }
    if (body.feature === 'intakeFollowups') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          ok: true,
          feature: 'intakeFollowups',
          source: 'mock',
          data: { followups: [] },
        }),
      })
      return
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        ok: true,
        feature: 'intakeSummary',
        source: 'mock',
        data: {
          summary: 'Demo intake summary for staff review.',
          missingInfo: ['Purchase price'],
          flags: ['Staff review'],
        },
      }),
    })
  })
}

test.describe('Demo AI audit log', () => {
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
    await mockDemoAi(page)
  })

  test('staff dashboard records draft field names and portal approval', async ({ page }) => {
    await page.goto(`/demo/matters/${KNOWN_FILE_ID}`)
    await expect(page.getByTestId('demo-matter-detail-dialog')).toBeVisible({ timeout: 20_000 })
    await expect(page.getByTestId('demo-ai-draft-body')).toBeVisible({ timeout: 15_000 })
    const review = page.getByTestId('demo-portal-status-review-card')
    await expect(review.getByTestId('demo-portal-status-review-body')).toBeVisible({ timeout: 15_000 })

    await page.goto('/demo')
    const log = page.getByTestId('demo-ai-audit-log')
    await expect(log).toBeVisible()
    await expect(log.getByRole('heading', { name: 'AI audit log' })).toBeVisible()
    await expect(log).toContainText('The server draft cache is temporary and is not this log')

    const requestRows = log.getByTestId('demo-ai-audit-row-requested')
    await expect(requestRows.filter({ hasText: 'Intake summary' })).toHaveCount(1)
    await expect(requestRows.filter({ hasText: 'Portal status' })).toHaveCount(1)
    await expect(requestRows.filter({ hasText: 'Intake summary' }).getByTestId('demo-ai-audit-fields')).toContainText(
      'fileId',
    )
    await expect(requestRows.filter({ hasText: 'Portal status' }).getByTestId('demo-ai-audit-fields')).toContainText(
      'fileId',
    )
    await expect(log).not.toContainText('Noah Carter')
    await expect(log.getByTestId('demo-ai-audit-time').first()).not.toHaveText('')

    await page.goto(`/demo/matters/${KNOWN_FILE_ID}`)
    await expect(page.getByTestId('demo-portal-status-review-body')).toBeVisible({ timeout: 15_000 })
    await page.getByTestId('demo-portal-status-approve').click()
    await expect(page.getByTestId('demo-portal-status-review-label')).toHaveText('Portal status approved')

    await page.goto('/demo')
    const approval = page.getByTestId('demo-ai-audit-log').getByTestId('demo-ai-audit-row-approved')
    await expect(approval).toHaveCount(1)
    await expect(approval).toContainText('Portal status')
    await expect(approval.getByTestId('demo-ai-audit-approver')).toHaveText('Katherine Ruiz, Esq.')
    await expect(approval.getByTestId('demo-ai-audit-fields')).toContainText('fileId')
  })

  test('client portal does not show the staff audit log', async ({ page }) => {
    await page.goto('/demo/portal/demo-portal-matter-001')
    await expect(page.getByTestId('demo-portal-status-message')).toBeVisible()
    await expect(page.getByTestId('demo-ai-audit-log')).toHaveCount(0)
    await expect(page.getByRole('heading', { name: 'AI audit log' })).toHaveCount(0)
    await expect(page.getByTestId('demo-staff-shell')).toHaveCount(0)
  })

  test('reset demo data clears the stored audit log', async ({ page }) => {
    await page.goto(`/demo/matters/${KNOWN_FILE_ID}`)
    await expect(page.getByTestId('demo-ai-draft-body')).toBeVisible({ timeout: 15_000 })
    await page.goto('/demo')
    await expect(page.getByTestId('demo-ai-audit-row-requested').first()).toBeVisible()

    page.once('dialog', (dialog) => dialog.accept())
    await page.getByRole('button', { name: 'Reset demo data' }).first().click()
    await expect(page.getByTestId('demo-ai-audit-log-empty')).toBeVisible()
    await expect(page.getByTestId('demo-ai-audit-row-requested')).toHaveCount(0)
  })
})
