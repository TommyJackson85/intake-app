import { expect, test } from '@playwright/test'

test.describe('Demo wire-instruction phone verification', () => {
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

  test('staff can record phone verification and the record survives refresh', async ({ page }) => {
    await page.goto('/demo/matters/FL-2026-001')
    const dialog = page.getByTestId('demo-matter-detail-dialog')
    await expect(dialog).toBeVisible({ timeout: 20_000 })
    const card = page.getByTestId('demo-wire-instruction-verification')
    await expect(card).toBeVisible()
    await expect(card).toContainText('Call a known phone number')
    await expect(card).toContainText('Do not use a phone number from an email')
    await expect(page.getByTestId('matter-readiness-status')).toHaveText('Not cleared to close')
    await expect(page.getByTestId('matter-readiness-items')).toContainText(
      'Wire instructions have not been verified by phone',
    )

    await page.getByTestId('demo-wire-instruction-record').click()
    await expect(page.getByTestId('demo-wire-instruction-verified')).toContainText('Katherine Ruiz, Esq.')
    await expect(page.getByTestId('matter-readiness-items')).not.toContainText(
      'Wire instructions have not been verified by phone',
    )
    await expect(page.getByTestId('matter-readiness-status')).toHaveText('Not cleared to close')

    await expect
      .poll(async () =>
        page.evaluate(() => {
          const raw = localStorage.getItem('lawintake-demo-matters-v1')
          if (!raw) return ''
          const parsed = JSON.parse(raw) as {
            data?: Array<{ id: string; wireInstructionPhoneVerifiedByStaffId?: string }>
          }
          return parsed.data?.find((row) => row.id === 'matter-001')?.wireInstructionPhoneVerifiedByStaffId ?? ''
        }),
      )
      .toBe('staff-katherine-ruiz')

    await page.reload()
    await expect(page.getByTestId('demo-wire-instruction-verified')).toContainText('Katherine Ruiz, Esq.')
  })

  test('client portal does not show the staff phone-verification control', async ({ page }) => {
    await page.goto('/demo/portal/demo-portal-matter-001')
    await expect(page.getByTestId('demo-portal-status-message')).toBeVisible()
    await expect(page.getByTestId('demo-wire-instruction-verification')).toHaveCount(0)
    await expect(page.getByTestId('demo-staff-shell')).toHaveCount(0)
    await expect(page.getByTestId('demo-portal-status-message')).not.toContainText('wire')
  })
})
