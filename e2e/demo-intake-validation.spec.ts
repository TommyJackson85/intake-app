import { expect, test } from '@playwright/test'
import { DEMO_SEED_INTAKE_TOKENS } from '../lib/demo/demoData'

test.describe('Demo client intake validation', () => {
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

  test('blocks submit and shows inline errors when required fields are empty', async ({ page }) => {
    await page.goto(`/demo/intake/${DEMO_SEED_INTAKE_TOKENS.pendingClient}`)
    await expect(page.getByTestId('demo-intake-form')).toBeVisible()

    await page.locator('#cf-clientName').fill('')
    await page.locator('#cf-clientEmail').fill('')
    await page.locator('#cf-clientPhone').fill('')
    await page.locator('#cf-propertyAddress').fill('')
    await page.getByRole('button', { name: 'Submit Intake' }).click()

    await expect(page.getByTestId('demo-intake-error-clientName')).toHaveText('Enter your name.')
    await expect(page.getByTestId('demo-intake-error-clientEmail')).toHaveText('Enter your email address.')
    await expect(page.getByTestId('demo-intake-error-clientPhone')).toHaveText('Enter your phone number.')
    await expect(page.getByTestId('demo-intake-error-propertyAddress')).toHaveText('Enter the property address.')
    await expect(page.getByRole('status')).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Submit Intake' })).toBeVisible()
  })

  test('shows an inline error for an invalid email and submits after the fields are fixed', async ({ page }) => {
    await page.goto(`/demo/intake/${DEMO_SEED_INTAKE_TOKENS.pendingClient}`)
    await expect(page.getByTestId('demo-intake-form')).toBeVisible()

    await page.locator('#cf-clientEmail').fill('not-an-email')
    await page.getByRole('button', { name: 'Submit Intake' }).click()
    await expect(page.getByTestId('demo-intake-error-clientEmail')).toHaveText('Enter a valid email address.')

    await page.locator('#cf-clientEmail').fill('noah.carter+new@example.com')
    await expect(page.getByTestId('demo-intake-error-clientEmail')).toHaveCount(0)
    await page.locator('select').filter({ hasText: 'Select…' }).selectOption('individual')
    await page.getByRole('button', { name: 'Submit Intake' }).click()
    await expect(page.getByRole('status')).toContainText('Submitted on')
  })
})
