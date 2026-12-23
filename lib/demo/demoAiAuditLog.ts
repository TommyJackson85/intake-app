/**
 * Stored demo AI audit log.
 * Records which fields left the browser, when a draft was requested, and who
 * approved client-facing wording. The in-memory server draft cache is not this log.
 * Entries keep field names only. Payload values and SSN/ITIN keys are not stored.
 */

import {
  DEMO_AI_AUDIT_LOG_STORAGE_KEY,
  readDemoPersistedData,
  safeLocalStorageGet,
  writeDemoPersistedData,
} from '@/lib/demo/demoPersistence'
import {
  DEMO_AI_FEATURES,
  isSensitiveDemoAiKey,
  stripSensitiveDemoAiFields,
  type DemoAiFeature,
} from '@/lib/demo/demoAiShared'

export const DEMO_AI_AUDIT_LOG_EVENT = 'lawintake-demo-ai-audit-log'
export const DEMO_AI_AUDIT_LOG_MAX = 100

export type DemoAiAuditSource = 'mock' | 'model' | 'cache'

export type DemoAiAuditEntry = {
  id: string
  kind: 'requested' | 'approved'
  at: string
  feature: DemoAiFeature
  fields: string[]
  source?: DemoAiAuditSource
  approvedByStaffId?: string
  matterId?: string
}

export function demoAiAuditFeatureLabel(feature: DemoAiFeature): string {
  if (feature === 'intakeSummary') return 'Intake summary'
  if (feature === 'portalStatus') return 'Portal status'
  return 'Intake follow-ups'
}

export function demoAiAuditFieldNames(payload: unknown): string[] {
  const stripped = stripSensitiveDemoAiFields(payload)
  if (!stripped || typeof stripped !== 'object' || Array.isArray(stripped)) return []
  return Object.keys(stripped as Record<string, unknown>)
    .filter((key) => key.trim() && !isSensitiveDemoAiKey(key))
    .sort()
}

function isFeature(value: unknown): value is DemoAiFeature {
  return typeof value === 'string' && (DEMO_AI_FEATURES as readonly string[]).includes(value)
}

function isSource(value: unknown): value is DemoAiAuditSource {
  return value === 'mock' || value === 'model' || value === 'cache'
}

function cleanFields(value: unknown): string[] | null {
  if (!Array.isArray(value)) return null
  const fields: string[] = []
  for (const item of value) {
    if (typeof item !== 'string') return null
    const key = item.trim()
    if (!key || isSensitiveDemoAiKey(key)) continue
    if (!fields.includes(key)) fields.push(key)
  }
  return fields.sort()
}

function isEntry(value: unknown): value is DemoAiAuditEntry {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const row = value as Partial<DemoAiAuditEntry>
  if (typeof row.id !== 'string' || !row.id.trim()) return false
  if (row.kind !== 'requested' && row.kind !== 'approved') return false
  if (typeof row.at !== 'string' || !row.at.trim()) return false
  if (!isFeature(row.feature)) return false
  if (!cleanFields(row.fields)) return false
  if (row.source !== undefined && !isSource(row.source)) return false
  if (row.approvedByStaffId !== undefined && (typeof row.approvedByStaffId !== 'string' || !row.approvedByStaffId.trim())) {
    return false
  }
  if (row.matterId !== undefined && (typeof row.matterId !== 'string' || !row.matterId.trim())) return false
  if (row.kind === 'approved' && (!row.approvedByStaffId || !row.approvedByStaffId.trim())) return false
  return true
}

function normalizeEntry(value: DemoAiAuditEntry): DemoAiAuditEntry {
  const entry: DemoAiAuditEntry = {
    id: value.id.trim(),
    kind: value.kind,
    at: value.at.trim(),
    feature: value.feature,
    fields: cleanFields(value.fields) ?? [],
  }
  if (value.source) entry.source = value.source
  if (value.approvedByStaffId?.trim()) entry.approvedByStaffId = value.approvedByStaffId.trim()
  if (value.matterId?.trim()) entry.matterId = value.matterId.trim()
  return entry
}

function newId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `audit-${Date.now()}-${Math.random().toString(16).slice(2)}`
}

export function readDemoAiAuditLog(): DemoAiAuditEntry[] {
  const raw = safeLocalStorageGet(DEMO_AI_AUDIT_LOG_STORAGE_KEY)
  const parsed = readDemoPersistedData(raw, (data) => (Array.isArray(data) ? data : null))
  if (!parsed) return []
  const entries: DemoAiAuditEntry[] = []
  for (const row of parsed) {
    if (!isEntry(row)) continue
    entries.push(normalizeEntry(row))
  }
  return entries
}

function writeDemoAiAuditLog(entries: DemoAiAuditEntry[]): void {
  writeDemoPersistedData(DEMO_AI_AUDIT_LOG_STORAGE_KEY, entries.slice(-DEMO_AI_AUDIT_LOG_MAX))
  notifyDemoAiAuditLogChanged()
}

export function notifyDemoAiAuditLogChanged(): void {
  if (typeof window === 'undefined' || typeof window.dispatchEvent !== 'function') return
  window.dispatchEvent(new Event(DEMO_AI_AUDIT_LOG_EVENT))
}

function appendDemoAiAuditEntry(entry: DemoAiAuditEntry): DemoAiAuditEntry | null {
  if (!isEntry(entry)) return null
  const next = [...readDemoAiAuditLog(), normalizeEntry(entry)]
  writeDemoAiAuditLog(next)
  return next[next.length - 1] ?? null
}

export function recordDemoAiAuditRequest(input: {
  feature: DemoAiFeature
  payload: unknown
  source: DemoAiAuditSource
  at?: string
  matterId?: string
}): DemoAiAuditEntry | null {
  try {
    return appendDemoAiAuditEntry({
      id: newId(),
      kind: 'requested',
      at: input.at ?? new Date().toISOString(),
      feature: input.feature,
      fields: demoAiAuditFieldNames(input.payload),
      source: input.source,
      ...(input.matterId?.trim() ? { matterId: input.matterId.trim() } : {}),
    })
  } catch {
    return null
  }
}

export function recordDemoAiAuditApproval(input: {
  feature: DemoAiFeature
  fields: string[]
  staffId: string
  at?: string
  matterId?: string
}): DemoAiAuditEntry | null {
  try {
    const staffId = input.staffId.trim()
    if (!staffId) return null
    return appendDemoAiAuditEntry({
      id: newId(),
      kind: 'approved',
      at: input.at ?? new Date().toISOString(),
      feature: input.feature,
      fields: cleanFields(input.fields) ?? [],
      approvedByStaffId: staffId,
      ...(input.matterId?.trim() ? { matterId: input.matterId.trim() } : {}),
    })
  } catch {
    return null
  }
}

export function demoAiAuditFieldNamesFromPayloadKey(payloadKey: string): string[] {
  try {
    return demoAiAuditFieldNames(JSON.parse(payloadKey) as unknown)
  } catch {
    return []
  }
}
