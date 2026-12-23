import { expect, test } from '@playwright/test'
import { DEMO_SEED_INTAKE_TOKENS } from '../lib/demo/demoData'

test.describe('Demo intake follow-up questions', () => {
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

  test('follow-up questions change with earlier intake answers', async ({ page }) => {
    await page.goto(`/demo/intake/${DEMO_SEED_INTAKE_TOKENS.pendingClient}`)
    await expect(page.getByTestId('demo-intake-form')).toBeVisible()

    const followups = page.getByTestId('demo-intake-followups')
    await expect(followups).toBeVisible()
    await expect(page.getByTestId('demo-intake-followup-lender')).toBeVisible()
    await expect(page.getByTestId('demo-intake-followup-condo-unit')).toHaveCount(0)
    await expect(page.getByTestId('demo-intake-followup-entity-name')).toHaveCount(0)
    await expect(page.getByText('60-second questionnaire')).toHaveCount(0)
    await expect(page.getByText('AI draft - staff to review')).toHaveCount(0)
    await expect(followups).not.toContainText('SSN')

    await page.locator('#cf-propertyType').selectOption('Condo')
    await expect(page.getByTestId('demo-intake-followup-condo-unit')).toBeVisible()
    await expect(page.getByTestId('demo-intake-followup-condo-association')).toBeVisible()

    await page.locator('#cf-buyerType').selectOption('entity')
    await page.locator('#cf-matterType').selectOption('Cash Residential Purchase')
    await expect(page.getByTestId('demo-intake-followup-entity-name')).toBeVisible()
    await expect(page.getByTestId('demo-intake-followup-funds-source')).toBeVisible()
    await expect(page.getByTestId('demo-intake-followup-lender')).toHaveCount(0)

    await page.locator('#cf-buyerType').selectOption('individual')
    await expect(page.getByTestId('demo-intake-followup-entity-name')).toHaveCount(0)
  })

  test('optional follow-up answers stay on the submitted intake', async ({ page }) => {
    await page.goto(`/demo/intake/${DEMO_SEED_INTAKE_TOKENS.pendingClient}`)
    await expect(page.getByTestId('demo-intake-form')).toBeVisible()
    await page.locator('#cf-buyerType').selectOption('individual')
    await page.locator('#cf-followup-lender').fill('Example Bank')
    await page.getByRole('button', { name: 'Submit Intake' }).click()
    await expect(page.getByRole('status')).toContainText('Submitted on')
    await expect(page.locator('#cf-followup-lender')).toHaveValue('Example Bank')
  })

  test('staff intake screen shows submitted follow-up answers', async ({ page }) => {
    await page.goto(`/demo/intake/${DEMO_SEED_INTAKE_TOKENS.pendingClient}`)
    await expect(page.getByTestId('demo-intake-form')).toBeVisible()
    await page.locator('#cf-buyerType').selectOption('individual')
    await page.locator('#cf-followup-lender').fill('Example Bank')
    await page.getByRole('button', { name: 'Submit Intake' }).click()
    await expect(page.getByRole('status')).toContainText('Submitted on')

    await page.goto('/demo/intakes')
    const answers = page
      .getByTestId(`demo-intake-followup-answers-${DEMO_SEED_INTAKE_TOKENS.pendingClient}`)
      .filter({ visible: true })
    await expect(answers).toBeVisible()
    await expect(answers).toContainText('Follow-up answers')
    await expect(answers).toContainText('Who is your lender, if you already have one?')
    await expect(answers).toContainText('Example Bank')
    await expect(
      page.getByTestId(`demo-intake-followup-answers-${DEMO_SEED_INTAKE_TOKENS.submitted}`).filter({ visible: true }),
    ).toHaveCount(0)

    await page.setViewportSize({ width: 390, height: 844 })
    await expect(answers).toBeVisible()
    await expect(answers).toContainText('Example Bank')
  })
})
