import { expect, test, type Page } from '@playwright/test'
import { DEMO_SEED_INTAKE_TOKENS } from '../lib/demo/demoData'

const CLIENT_ROUTES = [
  { name: 'portal', path: '/demo/portal/demo-portal-matter-001' },
  { name: 'intake', path: `/demo/intake/${DEMO_SEED_INTAKE_TOKENS.pendingClient}` },
  { name: 'fincen-cert', path: '/demo/fincen-cert/does-not-exist' },
] as const

async function expectNoStaffNav(page: Page) {
  await expect(page.getByTestId('demo-client-shell')).toBeVisible()
  await expect(page.getByTestId('demo-staff-shell')).toHaveCount(0)
  await expect(page.locator('aside.hidden.lg\\:flex')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Reset demo data' })).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Intake/Leads' })).toHaveCount(0)
  await expect(page.locator('nav.lg\\:hidden')).toHaveCount(0)
  await expect(page.locator('header.lg\\:hidden')).toHaveCount(0)
}

test.describe('Demo client routes stay outside the staff shell', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      try {
        for (const k of Object.keys(localStorage).filter((x) => x.startsWith('lawintake-demo-'))) {
          localStorage.removeItem(k)
        }
        for (const k of Object.keys(sessionStorage).filter((x) => k.startsWith('lawintake-demo-'))) {
          sessionStorage.removeItem(k)
        }
      } catch {
        /* ignore */
      }
    })
  })

  for (const route of CLIENT_ROUTES) {
    test(`${route.name} does not render staff nav on desktop`, async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 800 })
      await page.goto(route.path)
      await expectNoStaffNav(page)
    })
  }

  test('portal does not render staff nav on mobile', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/demo/portal/demo-portal-matter-001')
    await expectNoStaffNav(page)
  })

  test('staff dashboard still renders the staff shell', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/demo')
    await expect(page.getByTestId('demo-staff-shell')).toBeVisible()
    await expect(page.locator('aside.hidden.lg\\:flex')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Reset demo data' }).first()).toBeVisible()
  })
})
