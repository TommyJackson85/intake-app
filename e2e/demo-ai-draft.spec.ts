import { expect, test } from '@playwright/test'

const KNOWN_FILE_ID = 'FL-2026-001'

test.describe('Demo AI draft card', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      try {
        const keys = Object.keys(localStorage).filter((k) => k.startsWith('lawintake-demo-'))
        for (const key of keys) localStorage.removeItem(key)
        const sessionKeys = Object.keys(sessionStorage).filter((k) => k.startsWith('lawintake-demo-'))
        for (const key of sessionKeys) sessionStorage.removeItem(key)
      } catch {
        /* ignore */
      }
    })
  })

  test('renders the staff-review AI draft card on matter Overview', async ({ page }) => {
    await page.goto(`/demo/matters/${KNOWN_FILE_ID}`)
    await expect(page.getByTestId('demo-matter-detail-dialog')).toBeVisible({ timeout: 20_000 })
    const card = page.getByTestId('demo-ai-draft-card')
    await expect(card).toBeVisible()
    await expect(card.getByTestId('demo-ai-draft-label')).toHaveText('AI draft - staff to review')
    await expect(card.getByTestId('demo-ai-draft-disclosure')).toContainText('AI assistant')
    await expect(card.getByTestId('demo-ai-draft-disclosure')).toContainText('A lawyer must review this AI draft.')
    await expect(card.getByTestId('demo-ai-draft-regenerate')).toBeVisible()
    await expect(card.getByTestId('demo-ai-draft-body')).toBeVisible({ timeout: 15_000 })
    await expect(card.getByTestId('demo-ai-missing-info')).toBeVisible()
    await expect(card.getByTestId('demo-ai-flags')).toBeVisible()
  })
})
