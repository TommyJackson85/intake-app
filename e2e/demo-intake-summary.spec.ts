import { expect, test } from '@playwright/test'

async function clearDemoStorage(page: import('@playwright/test').Page) {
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
}

test.describe('Demo intake summary', () => {
  test.beforeEach(async ({ page }) => {
    await clearDemoStorage(page)
  })

  test('matter Overview shows summary, missing info, and flags', async ({ page }) => {
    await page.goto('/demo/matters?matter=FL-2026-001')
    const dialog = page.getByTestId('demo-matter-detail-dialog')
    await expect(dialog).toBeVisible({ timeout: 20_000 })

    const card = dialog.getByTestId('demo-ai-draft-card')
    await expect(card).toBeVisible()
    await expect(card.getByTestId('demo-ai-draft-label')).toHaveText('AI draft - staff to review')
    await expect(card.getByTestId('demo-ai-intake-summary')).toContainText('Noah Carter', { timeout: 15_000 })
    await expect(card.getByTestId('demo-ai-missing-info')).toContainText('Request payoff from seller lender is in progress')
    await expect(card.getByTestId('demo-ai-missing-info')).toContainText('1 client document request still open')
    await expect(card.getByTestId('demo-ai-flags')).toContainText('None noted.')
  })

  test('cash entity matter Overview flags FinCEN review', async ({ page }) => {
    await page.goto('/demo/matters?matter=FL-2026-002')
    const dialog = page.getByTestId('demo-matter-detail-dialog')
    await expect(dialog).toBeVisible({ timeout: 20_000 })
    const card = dialog.getByTestId('demo-ai-draft-card')
    await expect(card.getByTestId('demo-ai-flags')).toContainText('FinCEN review applies', { timeout: 15_000 })
    await expect(card.getByTestId('demo-ai-flags')).toContainText('Condo property')
  })

  test('new-intake preview shows validation gaps as missing info', async ({ page }) => {
    await page.goto('/demo')
    await page.getByRole('button', { name: '+ New intake link' }).click()
    const dialog = page.getByRole('dialog', { name: /new intake/i })
    await expect(dialog).toBeVisible()
    const card = dialog.getByTestId('demo-ai-draft-card')
    await expect(card.getByTestId('demo-ai-missing-info')).toContainText('Enter your name.', { timeout: 15_000 })
    await expect(card.getByTestId('demo-ai-missing-info')).toContainText('Enter your email address.')
    await expect(card.getByTestId('demo-ai-missing-info')).toContainText('Enter your phone number.')
    await expect(card.getByTestId('demo-ai-missing-info')).toContainText('Enter the property address.')
  })
})
