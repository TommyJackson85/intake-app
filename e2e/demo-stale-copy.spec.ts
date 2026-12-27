import { expect, test } from '@playwright/test'
import { DEMO_SEED_INTAKE_TOKENS } from '../lib/demo/demoData'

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

test.describe('Demo stale persistence copy', () => {
  test.beforeEach(async ({ page }) => {
    await clearDemoStorage(page)
  })

  test('clients, intakes, and archive pages describe localStorage and Reset', async ({ page }) => {
    await page.goto('/demo/clients')
    const clientsCopy = page.getByTestId('demo-clients-persistence-copy')
    await expect(clientsCopy).toContainText('localStorage')
    await expect(clientsCopy).toContainText('Reset demo data')
    await expect(page.getByText(/session-only/i)).toHaveCount(0)

    await page.goto('/demo/intakes')
    const intakesCopy = page.getByTestId('demo-intakes-persistence-copy')
    await expect(intakesCopy).toContainText('localStorage')
    await expect(intakesCopy).toContainText('Reset demo data')
    await expect(page.getByText(/browser session/i)).toHaveCount(0)

    await page.goto('/demo/archive/clients')
    const archiveClientsCopy = page.getByTestId('demo-archive-clients-persistence-copy')
    await expect(archiveClientsCopy).toContainText('localStorage')
    await expect(archiveClientsCopy).toContainText('Reset demo data')
    await expect(page.getByText(/session-only/i)).toHaveCount(0)

    await page.goto('/demo/archive/matters')
    const archiveMattersCopy = page.getByTestId('demo-archive-matters-persistence-copy')
    await expect(archiveMattersCopy).toContainText('localStorage')
    await expect(archiveMattersCopy).toContainText('Reset demo data')
    await expect(page.getByText(/session-only/i)).toHaveCount(0)
  })

  test('staff banner, client intake, and FinCEN page disclose the AI draft request', async ({ page }) => {
    const disclosure = 'AI drafts send intake and matter fields to /api/demo-ai'

    await page.goto('/demo')
    const staffBanner = page.getByTestId('demo-persistence-notice')
    await expect(staffBanner).toContainText(disclosure)
    await expect(staffBanner).toContainText('localStorage')
    await expect(page.getByText(/No real client data is sent to a server/i)).toHaveCount(0)
    await expect(page.getByText(/demo session/i)).toHaveCount(0)

    await page.goto(`/demo/intake/${DEMO_SEED_INTAKE_TOKENS.pendingClient}`)
    const intakeCopy = page.getByTestId('demo-intake-copy')
    await expect(intakeCopy).toContainText(disclosure)
    await expect(intakeCopy).toContainText('localStorage')
    await expect(page.getByText(/browser tab only/i)).toHaveCount(0)

    await page.addInitScript(() => {
      const request = {
        id: 'fincen-cert-req-copy-ai',
        token: 'fincen-cert-copy-ai-token',
        matterId: 'matter-002',
        createdAt: '2026-12-23T10:00:00.000Z',
        recipientName: 'Marcus Delgado',
        recipientEmail: 'marcus@example.com',
        certUrl: '/demo/fincen-cert/fincen-cert-copy-ai-token',
        status: 'pending',
        submittedAt: null,
        submittedOwners: null,
      }
      localStorage.setItem(
        'lawintake-demo-fincen-cert-requests-v1',
        JSON.stringify({ v: 1, data: [request] }),
      )
    })
    await page.goto('/demo/fincen-cert/fincen-cert-copy-ai-token')
    const fincenCopy = page.getByTestId('demo-fincen-copy')
    await expect(fincenCopy).toContainText(disclosure)
    await expect(fincenCopy).toContainText('localStorage')
    await expect(page.getByText(/no data is sent to a server/i)).toHaveCount(0)
  })

  test('demo AI lab keeps run history in localStorage', async ({ page }) => {
    await page.goto('/demo/dev/ai-payloads')
    await expect(page.getByRole('heading', { name: 'Matter summary payload' })).toBeVisible()
    await expect(page.getByText(/localStorage only/i)).toBeVisible()
    await expect(page.getByText(/this tab\/session/i)).toHaveCount(0)
    await expect(page.getByText(/this tab only/i)).toHaveCount(0)
    await expect(page.getByText(/sessionStorage only/i)).toHaveCount(0)
  })

  test('new matter dialog and dashboard no longer say session or in-memory', async ({ page }) => {
    await page.goto('/demo/matters')
    await expect(page.getByTestId('demo-matters-page')).toBeVisible()
    await expect(page.getByText(/demo session/i)).toHaveCount(0)
    await page.getByRole('button', { name: 'Create new matter' }).click()
    const dialog = page.getByTestId('demo-new-matter-dialog')
    await expect(dialog).toBeVisible()
    await expect(dialog).toContainText('localStorage')
    await expect(dialog.getByText(/in-memory/i)).toHaveCount(0)
  })

  test('archived clients stay archived after refresh', async ({ page }) => {
    page.on('dialog', (dialog) => dialog.accept())
    await page.goto('/demo/clients')
    const row = page.locator('#client-row-client-001, tr').filter({ hasText: 'Noah Carter' }).first()
    await expect(row).toBeVisible()
    await row.getByRole('button', { name: 'Archive' }).click()
    await expect(page.getByText('Noah Carter')).toHaveCount(0)
    // Archive must be in storage before the next paint; a debounced write can lose it on reload.
    expect(await page.evaluate(() => localStorage.getItem('lawintake-demo-clients-v1') ?? '')).toContain('deletedAt')

    await page.reload()
    await expect(page.getByRole('heading', { name: 'Clients', exact: true })).toBeVisible()
    await expect(page.locator('table').getByText('Noah Carter')).toHaveCount(0)
    await page.goto('/demo/archive/clients')
    await expect(page.getByText('Noah Carter')).toBeVisible()
  })
})
