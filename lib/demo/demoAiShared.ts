/**
 * Browser-safe demo AI types, Zod schemas, and SSN/ITIN stripping.
 * No Node crypto, Anthropic, or env access.
 */

import { z } from 'zod'

export const DEMO_AI_FEATURES = ['intakeSummary', 'portalStatus', 'intakeFollowups'] as const
export type DemoAiFeature = (typeof DEMO_AI_FEATURES)[number]

export const DEMO_AI_MAX_OUTPUT_TOKENS = 300
export const DEMO_AI_RATE_LIMIT_MAX = 10
export const DEMO_AI_RATE_LIMIT_WINDOW_MS = 60_000

const SENSITIVE_KEY_PATTERN =
  /^(ssn|itin|tin|govIdNumber|socialSecurityNumber|socialSecurity|taxIdentificationNumber|itinNumber|ssnNumber|taxId|taxpayerId)$/i

export function isSensitiveDemoAiKey(key: string): boolean {
  if (SENSITIVE_KEY_PATTERN.test(key)) return true
  const lower = key.toLowerCase()
  return lower.includes('ssn') || lower.includes('itin')
}

/** Deep-clone payload while omitting SSN/ITIN and similar identifier fields. */
export function stripSensitiveDemoAiFields(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => stripSensitiveDemoAiFields(item))
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {}
    for (const [key, nested] of Object.entries(value as Record<string, unknown>)) {
      if (isSensitiveDemoAiKey(key)) continue
      out[key] = stripSensitiveDemoAiFields(nested)
    }
    return out
  }
  return value
}

export function stableStringify(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value)
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => stableStringify(item)).join(',')}]`
  }
  const obj = value as Record<string, unknown>
  const keys = Object.keys(obj).sort()
  return `{${keys.map((key) => `${JSON.stringify(key)}:${stableStringify(obj[key])}`).join(',')}}`
}

export const demoAiRequestSchema = z.object({
  feature: z.enum(DEMO_AI_FEATURES),
  payload: z.record(z.string(), z.unknown()),
  refresh: z.boolean().optional(),
})

export type DemoAiRequest = z.infer<typeof demoAiRequestSchema>

export const intakeSummaryDraftSchema = z.object({
  summary: z.string().min(1).max(800),
  highlights: z.array(z.string().min(1).max(240)).max(6),
  suggestedNextSteps: z.array(z.string().min(1).max(240)).max(6),
})

export const portalStatusDraftSchema = z.object({
  statusLabel: z.string().min(1).max(80),
  clientFacingSummary: z.string().min(1).max(800),
  pendingItems: z.array(z.string().min(1).max(240)).max(8),
})

export const intakeFollowupsDraftSchema = z.object({
  followups: z
    .array(
      z.object({
        question: z.string().min(1).max(240),
        reason: z.string().min(1).max(240),
      }),
    )
    .max(8),
})

export type IntakeSummaryDraft = z.infer<typeof intakeSummaryDraftSchema>
export type PortalStatusDraft = z.infer<typeof portalStatusDraftSchema>
export type IntakeFollowupsDraft = z.infer<typeof intakeFollowupsDraftSchema>

export type DemoAiDraftData = IntakeSummaryDraft | PortalStatusDraft | IntakeFollowupsDraft

export function safeParseDemoAiRequest(body: unknown) {
  return demoAiRequestSchema.safeParse(body)
}

export function safeParseDemoAiDraft(feature: DemoAiFeature, data: unknown) {
  if (feature === 'intakeSummary') return intakeSummaryDraftSchema.safeParse(data)
  if (feature === 'portalStatus') return portalStatusDraftSchema.safeParse(data)
  return intakeFollowupsDraftSchema.safeParse(data)
}
