import { expect, test } from '@playwright/test'
import { DEMO_MATTERS } from '../lib/demo/demoMatters'

test.describe('Demo critical paths', () => {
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

  test('reset restores fixture matter stage after a staff edit', async ({ page }) => {
    await page.goto('/demo?matter=FL-2026-001')
    const select = page.getByTestId('demo-matter-stage-select')
    await expect(select).toHaveValue('Title Search')

    await select.selectOption('Scheduled for Closing')
    await expect(select).toHaveValue('Scheduled for Closing')
    await page.reload()
    await expect(page.getByTestId('demo-matter-stage-select')).toHaveValue('Scheduled for Closing')

    page.once('dialog', (dialog) => dialog.accept())
    await page.getByRole('button', { name: 'Reset demo data' }).first().click()

    await expect(page.getByTestId('demo-matter-stage-select')).toHaveValue('Title Search')
    await page.goto('/demo/matters')
    await expect(page.getByTestId('demo-matters-row-FL-2026-001')).toContainText('Title Search')
    await expect(page.getByTestId('demo-matters-row-FL-2026-002')).toBeVisible()
  })

  test('reset stays reset when another demo tab is open', async ({ page, context }) => {
    await page.goto('/demo/clients')
    await expect(page.getByRole('heading', { name: 'Clients', exact: true })).toBeVisible()
    const other = await context.newPage()
    await other.goto('/demo/clients')
    await expect(other.getByRole('heading', { name: 'Clients', exact: true })).toBeVisible()

    await page.getByTestId('demo-add-client-button').click()
    await page.locator('#demo-add-client-name').fill('Cross Tab Client')
    await page.locator('#demo-add-client-email').fill('cross-tab@example.com')
    await page.locator('#demo-add-client-phone').fill('3055550133')
    await page.getByRole('button', { name: 'Save client' }).click()
    await expect(page.getByRole('cell', { name: 'Cross Tab Client' })).toBeVisible()
    await expect(other.getByRole('cell', { name: 'Cross Tab Client' })).toBeVisible()

    page.once('dialog', (dialog) => dialog.accept())
    await page.getByRole('button', { name: 'Reset demo data' }).first().click()
    await expect(page.getByRole('cell', { name: 'Cross Tab Client' })).toHaveCount(0)
    await expect(other.getByRole('cell', { name: 'Cross Tab Client' })).toHaveCount(0)
    await expect(page.getByRole('cell', { name: 'Noah Carter' })).toBeVisible()
    await other.close()
  })

  test('reset clears a submitted FinCEN certification while the client tab stays open', async ({ page, context }) => {
    await page.goto('/demo/matters?matter=FL-2026-002')
    const dialog = page.getByTestId('demo-matter-detail-dialog')
    await expect(dialog).toBeVisible()
    await dialog.getByRole('button', { name: 'FinCEN / AML' }).click()
    await dialog.getByRole('button', { name: 'Send Certification Link' }).click()
    const certLink = dialog.locator('a[href^="/demo/fincen-cert/"]')
    await expect(certLink).toBeVisible()
    const href = await certLink.getAttribute('href')
    expect(href).toBeTruthy()

    const client = await context.newPage()
    await client.goto(href!)
    await expect(client.getByRole('heading', { name: 'Certify beneficial ownership' })).toBeVisible()
    await client.locator('#fincen-owner-0-name').fill('Elena Ruiz')
    await client.locator('#fincen-owner-0-dob').fill('1979-11-03')
    await client.locator('#fincen-owner-0-address').fill('12 Bay St, Sarasota, FL 34236')
    await client.locator('#fincen-owner-0-tin').fill('0000')
    await client.locator('#fincen-owner-0-gov-type').selectOption('Passport')
    await client.locator('#fincen-owner-0-gov-number').fill('P1')
    await client.locator('#fincen-owner-0-gov-issuer').fill('United States')
    await client.getByRole('button', { name: 'Submit certification' }).click()
    await expect(client.getByRole('heading', { name: 'Thank you — your certification has been received.' })).toBeVisible()

    await page.goto('/demo/matters')
    page.once('dialog', (confirm) => confirm.accept())
    await page.getByRole('button', { name: 'Reset demo data' }).first().click()

    await expect
      .poll(async () =>
        page.evaluate(() => {
          const mattersRaw = localStorage.getItem('lawintake-demo-matters-v1')
          const certRaw = localStorage.getItem('lawintake-demo-fincen-cert-requests-v1')
          const matters = mattersRaw ? JSON.parse(mattersRaw) : null
          const certs = certRaw ? JSON.parse(certRaw) : null
          const matter = Array.isArray(matters?.data)
            ? matters.data.find((row: { file_id?: string }) => row.file_id === 'FL-2026-002')
            : null
          const owners = Array.isArray(matter?.fincen?.beneficialOwners)
            ? matter.fincen.beneficialOwners.map((owner: { fullName?: string }) => owner.fullName)
            : []
          return {
            certCount: Array.isArray(certs?.data) ? certs.data.length : -1,
            owners,
            certStatus: matter?.fincen?.certRequest?.status ?? null,
          }
        }),
      )
      .toEqual({
        certCount: 0,
        owners: ['Marcus T. Delgado'],
        certStatus: null,
      })

    await page.goto('/demo/matters?matter=FL-2026-002')
    const resetDialog = page.getByTestId('demo-matter-detail-dialog')
    await expect(resetDialog).toBeVisible()
    await resetDialog.getByRole('button', { name: 'FinCEN / AML' }).click()
    await expect(resetDialog.getByText('Elena Ruiz')).toHaveCount(0)
    await expect(resetDialog.getByText('beneficial ownership received')).toHaveCount(0)
    await expect(resetDialog.getByText('Marcus T. Delgado')).toBeVisible()
    await client.close()
  })

  test('loads legacy unversioned matter storage and keeps the stored stage', async ({ page }) => {
    await page.goto('/demo/matters')
    await expect(page.getByTestId('demo-matters-page')).toBeVisible()

    const legacyMatters = DEMO_MATTERS.map((matter) =>
      matter.id === 'matter-001' ? { ...matter, status: 'Scheduled for Closing' } : matter,
    )
    await page.evaluate((payload) => {
      localStorage.setItem('lawintake-demo-matters-v1', JSON.stringify(payload))
    }, legacyMatters)

    await page.reload()
    const row = page.getByTestId('demo-matters-row-FL-2026-001')
    await expect(row).toBeVisible()
    await expect(row).toContainText('Scheduled for Closing')
    await expect(page.getByTestId('demo-matters-row-FL-2026-002')).toBeVisible()

    await expect
      .poll(async () =>
        page.evaluate(() => {
          const raw = localStorage.getItem('lawintake-demo-matters-v1')
          if (!raw) return ''
          const parsed = JSON.parse(raw) as { v?: number; data?: Array<{ id: string; status: string }> }
          if (parsed.v !== 1 || !Array.isArray(parsed.data)) return ''
          return parsed.data.find((item) => item.id === 'matter-001')?.status ?? ''
        }),
      )
      .toBe('Scheduled for Closing')
  })
})
