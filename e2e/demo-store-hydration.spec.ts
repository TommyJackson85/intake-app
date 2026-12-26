import { expect, test } from '@playwright/test'
import { DEMO_MATTERS } from '../lib/demo/demoMatters'
import { DEMO_SEED_INTAKE_TOKENS } from '../lib/demo/demoData'
import { formatDemoClosingDate, shiftDemoSeedDates } from '../lib/demo/demoSeedDates'

test.describe('Demo store hydration', () => {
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

  test('restores missing seed intake leads and keeps a stored lead edit', async ({ page }) => {
    await page.goto('/demo/intakes')
    await expect(page.getByTestId('demo-intakes-table')).toBeVisible()

    await page.evaluate(() => {
      localStorage.setItem(
        'lawintake-demo-intake-leads-v1',
        JSON.stringify({
          v: 1,
          data: [
            {
              id: 'intake-lead-seed-001',
              token: 'demo-token-seed-001',
              createdAt: '2026-04-02T10:00:00.000Z',
              fileReference: 'FL-2026-005',
              emailRecipientName: 'Stored recipient',
              emailRecipientEmail: 'noah.carter+demo@example.com',
              emailSubject: 'Intake form — FL-2026-005',
              emailBody: '',
              demoDelivery: 'link_saved',
              intake: {
                clientName: 'Noah Carter',
                clientEmail: 'noah.carter+demo@example.com',
                clientPhone: '(321) 555-0144',
                transactionRole: 'buyer',
                transactionRoleOther: '',
                matterType: 'Cash Residential Purchase',
                propertyAddress: '22 Maple Ave, Winter Park, FL 32789',
                county: 'Orange County',
                targetClosingDate: '2026-05-20',
                notes: '',
              },
              status: 'submitted',
              clientSubmittedAt: '2026-04-03T14:30:00.000Z',
              submittedIntake: {
                clientName: 'Noah Carter',
                clientEmail: 'noah.carter+demo@example.com',
                clientPhone: '(321) 555-0144',
                transactionRole: 'buyer',
                transactionRoleOther: '',
                matterType: 'Cash Residential Purchase',
                propertyAddress: '22 Maple Ave, Winter Park, FL 32789',
                county: 'Orange County',
                targetClosingDate: '2026-05-20',
                notes: '',
              },
              conflict_check_status: 'pending',
              conflict_check_completed_at: null,
              conflict_check_note: null,
            },
          ],
        }),
      )
    })

    await page.reload()
    await expect(page.getByTestId(`demo-intake-row-${DEMO_SEED_INTAKE_TOKENS.pendingClient}`)).toBeVisible()
    const storedRow = page.getByTestId(`demo-intake-row-${DEMO_SEED_INTAKE_TOKENS.submitted}`)
    await expect(storedRow).toBeVisible()
    await expect(storedRow).toContainText('Stored recipient')
  })

  test('refreshes seed closing dates that were saved on the previous day', async ({ page }) => {
    const fresh = DEMO_MATTERS.find((matter) => matter.file_id === 'FL-2026-001')
    expect(fresh).toBeTruthy()
    const yesterdayClosing = shiftDemoSeedDates(fresh!.key_dates.closing_date, -1)

    await page.goto('/demo/matters')
    await expect(page.getByTestId('demo-matters-page')).toBeVisible()
    await expect
      .poll(async () => page.evaluate(() => localStorage.getItem('lawintake-demo-matters-v1') ?? ''))
      .toContain('matter-001')

    await page.evaluate(() => {
      const raw = localStorage.getItem('lawintake-demo-matters-v1')
      if (!raw) throw new Error('missing matters')
      const parsed = JSON.parse(raw) as { v: number; data: unknown }
      const shift = (value: unknown, key?: string): unknown => {
        if (typeof value === 'string' && key !== 'dob' && /^\d{4}-\d{2}-\d{2}/.test(value)) {
          const date = new Date(`${value.slice(0, 10)}T00:00:00Z`)
          date.setUTCDate(date.getUTCDate() - 1)
          return `${date.toISOString().slice(0, 10)}${value.slice(10)}`
        }
        if (Array.isArray(value)) return value.map((item) => shift(item, key))
        if (value && typeof value === 'object') {
          return Object.fromEntries(Object.entries(value).map(([childKey, child]) => [childKey, shift(child, childKey)]))
        }
        return value
      }
      localStorage.setItem(
        'lawintake-demo-matters-v1',
        JSON.stringify({ v: parsed.v, data: shift(parsed.data) }),
      )
    })

    await page.reload()
    const row = page.getByTestId('demo-matters-row-FL-2026-001')
    await expect(row).toBeVisible()
    await expect(row.locator('time')).toHaveAttribute('dateTime', fresh!.key_dates.closing_date)
    await expect(row).toContainText(formatDemoClosingDate(fresh!.key_dates.closing_date))
    await expect(row.locator('time')).not.toHaveAttribute('dateTime', yesterdayClosing)
  })
})
