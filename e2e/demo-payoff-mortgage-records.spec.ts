import { expect, test } from '@playwright/test'

test.describe('Demo payoff sent and mortgage recorded', () => {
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

  test('staff can record payoff sent and mortgage recorded with a date and initial', async ({ page }) => {
    await page.goto('/demo/matters/FL-2026-001')
    await expect(page.getByTestId('demo-matter-detail-dialog')).toBeVisible({ timeout: 20_000 })
    const card = page.getByTestId('demo-payoff-mortgage-records')
    await expect(card).toBeVisible()

    await page.getByTestId('demo-payoff-sent-date').fill('2026-12-22')
    await page.getByTestId('demo-payoff-sent-record').click()
    await expect(page.getByTestId('demo-payoff-sent-recorded')).toContainText('Sent 2026-12-22 · KR')

    await page.getByTestId('demo-mortgage-recorded-date').fill('2026-12-23')
    await page.getByTestId('demo-mortgage-recorded-record').click()
    await expect(page.getByTestId('demo-mortgage-recorded')).toContainText('Recorded 2026-12-23 · KR')

    await expect(page.getByTestId('matter-readiness-items')).toContainText(
      'Request payoff from seller lender is in progress',
    )

    await expect
      .poll(async () =>
        page.evaluate(() => {
          const raw = localStorage.getItem('lawintake-demo-matters-v1')
          if (!raw) return ''
          const parsed = JSON.parse(raw) as {
            data?: Array<{
              id: string
              payoffSentDate?: string
              payoffSentByInitial?: string
              mortgageRecordedDate?: string
              mortgageRecordedByInitial?: string
            }>
          }
          const row = parsed.data?.find((item) => item.id === 'matter-001')
          return [
            row?.payoffSentDate ?? '',
            row?.payoffSentByInitial ?? '',
            row?.mortgageRecordedDate ?? '',
            row?.mortgageRecordedByInitial ?? '',
          ].join('|')
        }),
      )
      .toBe('2026-12-22|KR|2026-12-23|KR')

    await page.reload()
    await expect(page.getByTestId('demo-payoff-sent-recorded')).toContainText('Sent 2026-12-22 · KR')
    await expect(page.getByTestId('demo-mortgage-recorded')).toContainText('Recorded 2026-12-23 · KR')
  })

  test('closed file shows the seeded records and the portal hides the staff card', async ({ page }) => {
    await page.goto('/demo/matters/FL-2026-004')
    await expect(page.getByTestId('demo-matter-detail-dialog')).toBeVisible({ timeout: 20_000 })
    await expect(page.getByTestId('demo-payoff-sent-recorded')).toContainText('EK')
    await expect(page.getByTestId('demo-mortgage-recorded')).toContainText('EK')

    await page.goto('/demo/portal/demo-portal-matter-004')
    await expect(page.getByTestId('demo-portal-status-message')).toContainText('This transaction is closed.')
    await expect(page.getByTestId('demo-payoff-mortgage-records')).toHaveCount(0)
    await expect(page.getByTestId('demo-staff-shell')).toHaveCount(0)
    await expect(page.getByTestId('demo-portal-status-message')).not.toContainText('payoff')
  })
})
