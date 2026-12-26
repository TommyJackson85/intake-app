import { expect, test } from '@playwright/test'

test.describe('Demo document classification', () => {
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

  test('flags a portal upload whose file name does not match the request', async ({ page }) => {
    await page.goto('/demo/portal/demo-portal-matter-001')
    await page.getByRole('button', { name: 'Upload document' }).click()
    const dialog = page.getByRole('dialog', { name: 'Simulate document upload' })
    await expect(dialog).toBeVisible()
    await dialog.getByLabel('File name').fill('Executed Purchase Contract.pdf')
    await expect(page.getByTestId('demo-upload-classification')).toContainText('Purchase contract')
    await expect(page.getByTestId('demo-upload-classification')).toContainText('Photo ID')
    await dialog.getByRole('button', { name: 'Submit upload' }).click()
    await expect(page.getByRole('status')).toContainText('Executed Purchase Contract.pdf')
    await expect(page.getByText('Received').first()).toBeVisible()
    await expect
      .poll(async () => page.evaluate(() => localStorage.getItem('lawintake-demo-documents-v1') ?? ''))
      .toContain('Executed Purchase Contract.pdf')
    await expect
      .poll(async () => {
        const raw = await page.evaluate(() => localStorage.getItem('lawintake-demo-document-requests-v1') ?? '')
        if (!raw.includes('docreq-001')) return ''
        const parsed = JSON.parse(raw) as {
          data?: Array<{ id: string; status: string; fulfilled_document_id: string | null }>
        }
        const row = parsed.data?.find((item) => item.id === 'docreq-001')
        return row?.status === 'fulfilled' && row.fulfilled_document_id ? 'fulfilled' : ''
      })
      .toBe('fulfilled')

    await page.goto('/demo/documents')
    await expect(page.getByRole('heading', { name: 'Client upload receipt queue (2)' })).toBeVisible()
    await expect(page.getByTestId('demo-upload-match-docreq-001')).toContainText('Purchase contract')
    await expect(page.getByTestId('demo-document-classification-doc-005')).toContainText('Proof of funds')
  })

  test('labels a bare contract file name as a possible mismatch', async ({ page }) => {
    await page.goto('/demo/portal/demo-portal-matter-001')
    await page.getByRole('button', { name: 'Upload document' }).click()
    const dialog = page.getByRole('dialog', { name: 'Simulate document upload' })
    await expect(dialog).toBeVisible()
    await dialog.getByLabel('File name').fill('contract.pdf')
    await expect(page.getByTestId('demo-upload-classification')).toContainText('Possible mismatch')
    await expect(page.getByTestId('demo-upload-classification')).toContainText('Purchase contract')
    await expect(page.getByTestId('demo-upload-classification')).not.toContainText('This file name looks like')
  })

  test('labels a bare contract file name as a possible mismatch for a contract request', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem(
        'lawintake-demo-document-requests-v1',
        JSON.stringify({
          v: 1,
          data: [
            {
              id: 'docreq-002',
              matter_id: 'matter-001',
              title: 'Executed purchase contract',
              description: 'Fully signed FAR/BAR contract for the closing file.',
              category: 'Contract',
              requested_at: '2026-03-04T10:00:00.000Z',
              requested_by_staff_id: 'staff-emma-kline',
              status: 'open',
              fulfilled_document_id: null,
              staff_receipt_acknowledged_at: null,
              staff_receipt_reviewed_by_staff_id: null,
              staff_receipt_reviewed_document_id: null,
              staff_follow_up: { status: 'none', note: '', markedById: null, markedByName: null, markedAt: null },
              lifecycle: { status: 'active', cancelledAt: null, cancelledById: null, cancelledByName: null },
            },
          ],
        }),
      )
    })
    await page.goto('/demo/portal/demo-portal-matter-001')
    const contractRequest = page.getByTestId('demo-portal-request-docreq-002')
    await expect(contractRequest.getByRole('button', { name: 'Upload document' })).toBeVisible()
    await contractRequest.getByRole('button', { name: 'Upload document' }).click()
    const dialog = page.getByRole('dialog', { name: 'Simulate document upload' })
    await expect(dialog).toBeVisible()
    await dialog.getByLabel('File name').fill('contract.pdf')
    await expect(page.getByTestId('demo-upload-classification')).toContainText('Possible mismatch')
    await expect(page.getByTestId('demo-upload-classification')).toContainText('Purchase contract')
  })
})
