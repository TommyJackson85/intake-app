/**
 * Firm-level FinCEN demo settings.
 * The workflow toggle shows or hides staff FinCEN review. The status date is the
 * date the firm last recorded for that posture. Reporting stays not currently
 * required while the March 2026 vacatur remains in force.
 */

import {
  DEMO_FINCEN_FIRM_SETTINGS_STORAGE_KEY,
  readDemoPersistedData,
  safeLocalStorageGet,
  writeDemoPersistedData,
} from '@/lib/demo/demoPersistence'

export const DEMO_FINCEN_FIRM_SETTINGS_EVENT = 'lawintake-demo-fincen-firm-settings'

export const DEFAULT_FINCEN_STATUS_DATE = '2026-03-19'

export type DemoFincenFirmSettings = {
  workflowEnabled: boolean
  statusDate: string
}

export const DEFAULT_FINCEN_FIRM_SETTINGS: DemoFincenFirmSettings = {
  workflowEnabled: true,
  statusDate: DEFAULT_FINCEN_STATUS_DATE,
}

export function isFincenStatusDate(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
}

function normalizeSettings(value: unknown): DemoFincenFirmSettings | null {
  if (!value || typeof value !== 'object') return null
  const row = value as { workflowEnabled?: unknown; statusDate?: unknown }
  if (typeof row.workflowEnabled !== 'boolean' || !isFincenStatusDate(row.statusDate)) return null
  return { workflowEnabled: row.workflowEnabled, statusDate: row.statusDate }
}

export function readDemoFincenFirmSettings(): DemoFincenFirmSettings {
  const raw = safeLocalStorageGet(DEMO_FINCEN_FIRM_SETTINGS_STORAGE_KEY)
  const parsed = readDemoPersistedData(raw, normalizeSettings)
  return parsed ?? DEFAULT_FINCEN_FIRM_SETTINGS
}

export function writeDemoFincenFirmSettings(next: DemoFincenFirmSettings): void {
  if (typeof next.workflowEnabled !== 'boolean' || !isFincenStatusDate(next.statusDate)) return
  writeDemoPersistedData(DEMO_FINCEN_FIRM_SETTINGS_STORAGE_KEY, {
    workflowEnabled: next.workflowEnabled,
    statusDate: next.statusDate,
  })
  notifyDemoFincenFirmSettingsChanged()
}

export function setDemoFincenWorkflowEnabled(enabled: boolean): void {
  const current = readDemoFincenFirmSettings()
  writeDemoFincenFirmSettings({ ...current, workflowEnabled: enabled })
}

export function setDemoFincenStatusDate(statusDate: string): void {
  if (!isFincenStatusDate(statusDate)) return
  const current = readDemoFincenFirmSettings()
  writeDemoFincenFirmSettings({ ...current, statusDate })
}

export function notifyDemoFincenFirmSettingsChanged(): void {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new Event(DEMO_FINCEN_FIRM_SETTINGS_EVENT))
}

export function fincenFirmStatusBanner(statusDate: string): string {
  const date = isFincenStatusDate(statusDate) ? statusDate : DEFAULT_FINCEN_STATUS_DATE
  return `Firm FinCEN status date: ${date}. FinCEN residential Real Estate Report rule has been described as without legal effect during the March 2026 vacatur period; reporting persons are not currently required to file Real Estate Reports in that period. Use this tab for internal issue-spotting and fact gathering — not as a filing order. Verify current official guidance and firm process before any filing posture.`
}
