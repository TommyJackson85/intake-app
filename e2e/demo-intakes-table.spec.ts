import { expect, test } from '@playwright/test'
import { DEMO_SEED_INTAKE_TOKENS } from '../lib/demo/demoData'

test.describe('Demo intakes table layout', () => {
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

  test('desktop table truncates intake links on one line', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/demo/intakes')

    const table = page.getByTestId('demo-intakes-table')
    await expect(table).toBeVisible()
    await expect(page.getByTestId('demo-intakes-cards')).toBeHidden()

    const pendingRow = table.getByTestId(`demo-intake-row-${DEMO_SEED_INTAKE_TOKENS.pendingClient}`)
    await expect(pendingRow).toBeVisible()
    await expect(pendingRow.getByRole('button', { name: 'Run Conflict Check' })).toBeVisible()
    await expect(pendingRow.getByRole('button', { name: 'Open as matter' })).toBeVisible()
    await expect(pendingRow.getByRole('button', { name: 'Create client record' })).toBeVisible()

    const link = table.getByTestId(`demo-intake-link-${DEMO_SEED_INTAKE_TOKENS.pendingClient}`)
    await expect(link).toBeVisible()
    const metrics = await link.evaluate((el) => {
      const style = getComputedStyle(el)
      return {
        whiteSpace: style.whiteSpace,
        textOverflow: style.textOverflow,
        overflow: style.overflow,
        wordBreak: style.wordBreak,
        scrollHeight: el.scrollHeight,
        clientHeight: el.clientHeight,
        scrollWidth: el.scrollWidth,
        clientWidth: el.clientWidth,
        text: el.textContent ?? '',
      }
    })
    expect(metrics.text).toContain(`/demo/intake/${DEMO_SEED_INTAKE_TOKENS.pendingClient}`)
    expect(metrics.whiteSpace).toBe('nowrap')
    expect(metrics.textOverflow).toBe('ellipsis')
    expect(metrics.overflow).toBe('hidden')
    expect(metrics.wordBreak).not.toBe('break-all')
    expect(metrics.scrollHeight).toBeLessThanOrEqual(metrics.clientHeight + 1)
    expect(metrics.clientHeight).toBeLessThan(28)
    expect(metrics.scrollWidth).toBeGreaterThan(metrics.clientWidth)

    const tableOverflow = await table.evaluate((el) => ({
      overflowX: getComputedStyle(el).overflowX,
      scrollWidth: el.scrollWidth,
      clientWidth: el.clientWidth,
    }))
    expect(tableOverflow.overflowX).toBe('auto')
    expect(tableOverflow.clientWidth).toBeLessThanOrEqual(1280)

    await pendingRow.getByRole('button', { name: 'Run Conflict Check' }).click()
    await expect(page.getByTestId('demo-conflict-check-overlay')).toBeVisible()
  })

  test('mobile uses card layout instead of the wide table', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/demo/intakes')

    await expect(page.getByTestId('demo-intakes-cards')).toBeVisible()
    await expect(page.getByTestId('demo-intakes-table')).toBeHidden()

    const cards = page.getByTestId('demo-intakes-cards')
    const card = cards.getByTestId(`demo-intake-card-${DEMO_SEED_INTAKE_TOKENS.submitted}`)
    await expect(card).toBeVisible()
    await expect(card.getByRole('button', { name: 'Copy link' })).toBeVisible()
    await expect(card.getByRole('link', { name: 'Open form' })).toBeVisible()

    const link = card.getByTestId(`demo-intake-link-${DEMO_SEED_INTAKE_TOKENS.submitted}`)
    const metrics = await link.evaluate((el) => {
      const style = getComputedStyle(el)
      return {
        whiteSpace: style.whiteSpace,
        scrollHeight: el.scrollHeight,
        clientHeight: el.clientHeight,
      }
    })
    expect(metrics.whiteSpace).toBe('nowrap')
    expect(metrics.scrollHeight).toBeLessThanOrEqual(metrics.clientHeight + 1)
    expect(metrics.clientHeight).toBeLessThan(28)

    const pageOverflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(pageOverflow).toBeLessThanOrEqual(1)
  })
})
