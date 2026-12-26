/**
 * Demo-only AI draft helpers for the `/api/demo-ai` route and Vitest.
 * Server-only: hashing, cache, rate limit, mock, and Claude.
 */

import { createHash } from 'node:crypto'
import type Anthropic from '@anthropic-ai/sdk'
import type { Message } from '@anthropic-ai/sdk/resources/messages/messages'
import { createClaudeClient } from '@/lib/ai/client/claude'
import { getAnthropicApiKey, getAnthropicModel } from '@/lib/ai/env'
import { extractJsonStringFromModelText } from '@/lib/ai/utils/extract-json-from-model-text'
import {
  DEMO_AI_MAX_OUTPUT_TOKENS,
  DEMO_AI_RATE_LIMIT_MAX,
  DEMO_AI_RATE_LIMIT_WINDOW_MS,
  type DemoAiDraftData,
  type DemoAiFeature,
  type IntakeFollowupsDraft,
  type IntakeSummaryDraft,
  type PortalStatusDraft,
  safeParseDemoAiDraft,
  safeParseDemoAiRequest,
  stableStringify,
  stripSensitiveDemoAiFields,
} from '@/lib/demo/demoAiShared'
import { stringListFromPayload } from '@/lib/demo/intakeSummaryFacts'
import { followupsFromPayload } from '@/lib/demo/intakeFollowups'
import { portalStatusTextIsClientSafe } from '@/lib/demo/portalStatusMessage'

export {
  DEMO_AI_FEATURES,
  DEMO_AI_MAX_OUTPUT_TOKENS,
  DEMO_AI_RATE_LIMIT_MAX,
  DEMO_AI_RATE_LIMIT_WINDOW_MS,
  demoAiRequestSchema,
  intakeFollowupsDraftSchema,
  intakeSummaryDraftSchema,
  isSensitiveDemoAiKey,
  portalStatusDraftSchema,
  safeParseDemoAiDraft,
  safeParseDemoAiRequest,
  stableStringify,
  stripSensitiveDemoAiFields,
  type DemoAiDraftData,
  type DemoAiFeature,
  type DemoAiRequest,
  type IntakeFollowupsDraft,
  type IntakeSummaryDraft,
  type PortalStatusDraft,
} from '@/lib/demo/demoAiShared'

export function hashDemoAiPayload(payload: unknown): string {
  return createHash('sha256').update(stableStringify(payload)).digest('hex')
}

function asRecord(value: unknown): Record<string, unknown> {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return value as Record<string, unknown>
  }
  return {}
}

function pickString(payload: Record<string, unknown>, keys: string[], fallback: string): string {
  for (const key of keys) {
    const value = payload[key]
    if (typeof value === 'string' && value.trim() !== '') return value.trim()
    if (typeof value === 'number' && Number.isFinite(value)) return String(value)
  }
  return fallback
}

function groundedIntakeSummaryLists(payload: Record<string, unknown>): {
  missingInfo: string[]
  flags: string[]
} {
  const missingInfo = stringListFromPayload(payload, 'missingInfo')
  const flags = stringListFromPayload(payload, 'flags')
  if (missingInfo && flags) return { missingInfo, flags }

  const derivedMissing: string[] = []
  if (!pickString(payload, ['clientName', 'buyerName', 'name'], '')) {
    derivedMissing.push('Client name is missing.')
  }
  if (!pickString(payload, ['propertyAddress', 'address', 'property'], '')) {
    derivedMissing.push('Property address is missing.')
  }
  return {
    missingInfo: missingInfo ?? derivedMissing,
    flags: flags ?? [],
  }
}

function groundedPortalStatus(payload: Record<string, unknown>): PortalStatusDraft | null {
  const statusLabel = pickString(payload, ['statusLabel'], '')
  const clientFacingSummary = pickString(payload, ['clientFacingSummary'], '')
  const pendingItems = stringListFromPayload(payload, 'pendingItems')
  if (!statusLabel || !clientFacingSummary || !pendingItems) return null
  if (!portalStatusTextIsClientSafe(statusLabel) || !portalStatusTextIsClientSafe(clientFacingSummary)) return null
  if (pendingItems.some((item) => !portalStatusTextIsClientSafe(item))) return null
  return { statusLabel, clientFacingSummary, pendingItems }
}

/** Keep intake follow-ups tied to the answers already on the form. */
export function groundIntakeFollowupsDraft(data: IntakeFollowupsDraft, payload: unknown): IntakeFollowupsDraft {
  const grounded = followupsFromPayload(asRecord(stripSensitiveDemoAiFields(payload)))
  if (!grounded) return data
  return {
    followups: grounded.map((item) => ({ question: item.question, reason: item.reason })),
  }
}

/** Keep the portal line client-safe and tied to the readiness-derived payload. */
export function groundPortalStatusDraft(data: PortalStatusDraft, payload: unknown): PortalStatusDraft {
  return groundedPortalStatus(asRecord(stripSensitiveDemoAiFields(payload))) ?? data
}

/** Keep missing info and flags tied to validation and readiness, even if a model rewrites them. */
export function groundIntakeSummaryDraft(data: IntakeSummaryDraft, payload: unknown): IntakeSummaryDraft {
  const lists = groundedIntakeSummaryLists(asRecord(stripSensitiveDemoAiFields(payload)))
  return {
    summary: data.summary,
    missingInfo: lists.missingInfo,
    flags: lists.flags,
  }
}

/** Deterministic mock so `/demo` works with no LLM backend. */
export function mockDemoAiDraft(feature: DemoAiFeature, payload: unknown): DemoAiDraftData {
  const p = asRecord(stripSensitiveDemoAiFields(payload))
  const client = pickString(p, ['clientName', 'buyerName', 'name'], 'the client')
  const property = pickString(p, ['propertyAddress', 'address', 'property'], 'the property')
  const matterType = pickString(p, ['matterType', 'matter_type', 'transactionType'], 'the file')
  const status = pickString(p, ['status', 'fileStatus'], 'intake')
  const role = pickString(p, ['transactionRole', 'role'], 'party')
  const notes = pickString(p, ['notes', 'specialNotes'], '')

  if (feature === 'intakeSummary') {
    const lists = groundedIntakeSummaryLists(p)
    return {
      summary: `Staff review draft for ${client}: ${matterType} at ${property} (${status}). Role: ${role}.${notes ? ` Notes: ${notes}` : ''}`,
      missingInfo: lists.missingInfo,
      flags: lists.flags,
    }
  }

  if (feature === 'portalStatus') {
    const grounded = groundedPortalStatus(p)
    if (grounded) return grounded
    return {
      statusLabel: status,
      clientFacingSummary: `Your firm is updating the file for ${property}.`,
      pendingItems: ['Your firm will post the next client update here.'],
    }
  }

  const grounded = followupsFromPayload(p)
  if (grounded) {
    return {
      followups: grounded.map((item) => ({ question: item.question, reason: item.reason })),
    }
  }

  return {
    followups: [
      {
        question: `Please confirm the legal name and spelling for ${client}.`,
        reason: 'Intake drafts need accurate party names before the file is opened.',
      },
      {
        question: `Is the property address ${property} complete, including unit number if any?`,
        reason: 'Title and condo/HOA checks depend on a complete address.',
      },
    ],
  }
}

const FEATURE_JSON_SHAPE: Record<DemoAiFeature, string> = {
  intakeSummary:
    '{"summary": string, "missingInfo": string[], "flags": string[]}. Use the payload missingInfo and flags. Do not invent identifiers or legal conclusions.',
  portalStatus:
    '{"statusLabel": string, "clientFacingSummary": string, "pendingItems": string[]}. Use plain client language from the payload. Do not mention AML, FinCEN, staff checklist titles, or identifiers.',
  intakeFollowups:
    '{"followups": [{"question": string, "reason": string}]}. Use the payload followups. Do not ask for an SSN, ITIN, or tax ID.',
}

function collectTextFromMessage(content: Message['content']): string {
  const parts: string[] = []
  for (const block of content) {
    if (block.type === 'text') parts.push(block.text)
  }
  return parts.join('\n').trim()
}

export type DemoAiDraftSource = 'mock' | 'model' | 'cache'

export type ResolveDemoAiSuccess = {
  ok: true
  feature: DemoAiFeature
  data: DemoAiDraftData
  source: DemoAiDraftSource
}

export type ResolveDemoAiFailure = {
  ok: false
  status: number
  errorKind: 'invalid_input' | 'provider_error' | 'invalid_json' | 'schema_validation_failed'
  message: string
  issues?: { path: string; message: string }[]
}

export type ResolveDemoAiResult = ResolveDemoAiSuccess | ResolveDemoAiFailure

type CacheEntry = { feature: DemoAiFeature; data: DemoAiDraftData }

const draftCache = new Map<string, CacheEntry>()
const rateLimitHits = new Map<string, number[]>()

export function cacheKeyForDemoAi(feature: DemoAiFeature, payload: unknown): string {
  return `${feature}:${hashDemoAiPayload(stripSensitiveDemoAiFields(payload))}`
}

export function clearDemoAiDraftCacheForTests() {
  draftCache.clear()
}

export function resetDemoAiRateLimitForTests() {
  rateLimitHits.clear()
}

export function getClientIpFromRequest(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for')
  if (forwarded) return forwarded.split(',')[0].trim()
  return request.headers.get('x-real-ip') || 'unknown'
}

export function demoAiRateLimitMax(): number {
  const parsed = Number(process.env.DEMO_AI_RATE_LIMIT_MAX)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : DEMO_AI_RATE_LIMIT_MAX
}

export function consumeDemoAiRateLimit(ip: string, now = Date.now()): {
  limited: boolean
  remaining: number
  retryAfterSec: number
} {
  const max = demoAiRateLimitMax()
  const windowStart = now - DEMO_AI_RATE_LIMIT_WINDOW_MS
  const recent = (rateLimitHits.get(ip) ?? []).filter((ts) => ts > windowStart)
  if (recent.length >= max) {
    const retryAfterSec = Math.max(1, Math.ceil((recent[0] + DEMO_AI_RATE_LIMIT_WINDOW_MS - now) / 1000))
    rateLimitHits.set(ip, recent)
    return { limited: true, remaining: 0, retryAfterSec }
  }
  recent.push(now)
  rateLimitHits.set(ip, recent)
  return {
    limited: false,
    remaining: Math.max(0, max - recent.length),
    retryAfterSec: 0,
  }
}

async function generateDemoAiDraftWithModel(
  feature: DemoAiFeature,
  payload: unknown,
  client: Anthropic,
): Promise<ResolveDemoAiResult> {
  const model = getAnthropicModel()
  let message: Message
  try {
    message = await client.messages.create({
      model,
      max_tokens: DEMO_AI_MAX_OUTPUT_TOKENS,
      temperature: 0.2,
      system:
        'You draft short staff-review notes for a Florida real-estate intake demo. Return JSON only. Do not invent SSNs, ITINs, or tax IDs. This is not legal advice.',
      messages: [
        {
          role: 'user',
          content: `Feature: ${feature}\nReturn JSON matching: ${FEATURE_JSON_SHAPE[feature]}\nPayload:\n${JSON.stringify(payload)}`,
        },
      ],
    })
  } catch (error) {
    return {
      ok: false,
      status: 502,
      errorKind: 'provider_error',
      message: error instanceof Error ? error.message : 'Provider request failed',
    }
  }

  const rawText = collectTextFromMessage(message.content)
  let parsed: unknown
  try {
    parsed = JSON.parse(extractJsonStringFromModelText(rawText)) as unknown
  } catch {
    return {
      ok: false,
      status: 502,
      errorKind: 'invalid_json',
      message: 'Model output was not valid JSON.',
    }
  }

  const validated = safeParseDemoAiDraft(feature, parsed)
  if (!validated.success) {
    return {
      ok: false,
      status: 502,
      errorKind: 'schema_validation_failed',
      message: 'Model output failed schema validation.',
      issues: validated.error.issues.map((issue) => ({
        path: issue.path.length > 0 ? issue.path.join('.') : '(root)',
        message: issue.message,
      })),
    }
  }

  const data =
    feature === 'intakeSummary'
      ? groundIntakeSummaryDraft(validated.data as IntakeSummaryDraft, payload)
      : feature === 'portalStatus'
        ? groundPortalStatusDraft(validated.data as PortalStatusDraft, payload)
        : feature === 'intakeFollowups'
          ? groundIntakeFollowupsDraft(validated.data as IntakeFollowupsDraft, payload)
          : validated.data
  return { ok: true, feature, data, source: 'model' }
}

export type ResolveDemoAiOptions = {
  apiKey?: string | undefined
  client?: Anthropic
}

export async function resolveDemoAiDraft(
  body: unknown,
  options: ResolveDemoAiOptions = {},
): Promise<ResolveDemoAiResult> {
  const parsed = safeParseDemoAiRequest(body)
  if (!parsed.success) {
    return {
      ok: false,
      status: 400,
      errorKind: 'invalid_input',
      message: 'Request body must include feature and payload.',
      issues: parsed.error.issues.map((issue) => ({
        path: issue.path.length > 0 ? issue.path.join('.') : '(root)',
        message: issue.message,
      })),
    }
  }

  const feature = parsed.data.feature
  const payload = stripSensitiveDemoAiFields(parsed.data.payload)
  const cacheKey = cacheKeyForDemoAi(feature, payload)

  if (!parsed.data.refresh) {
    const cached = draftCache.get(cacheKey)
    if (cached && cached.feature === feature) {
      return { ok: true, feature, data: cached.data, source: 'cache' }
    }
  }

  const apiKey = options.apiKey !== undefined ? options.apiKey : getAnthropicApiKey()
  if (!apiKey && !options.client) {
    const mock = mockDemoAiDraft(feature, payload)
    const validated = safeParseDemoAiDraft(feature, mock)
    if (!validated.success) {
      return {
        ok: false,
        status: 500,
        errorKind: 'schema_validation_failed',
        message: 'Mock draft failed schema validation.',
      }
    }
    const data =
      feature === 'intakeSummary'
        ? groundIntakeSummaryDraft(validated.data as IntakeSummaryDraft, payload)
        : feature === 'portalStatus'
          ? groundPortalStatusDraft(validated.data as PortalStatusDraft, payload)
          : feature === 'intakeFollowups'
            ? groundIntakeFollowupsDraft(validated.data as IntakeFollowupsDraft, payload)
            : validated.data
    draftCache.set(cacheKey, { feature, data })
    return { ok: true, feature, data, source: 'mock' }
  }

  const client = options.client ?? createClaudeClient({ apiKey })
  const generated = await generateDemoAiDraftWithModel(feature, payload, client)
  if (generated.ok) {
    draftCache.set(cacheKey, { feature, data: generated.data })
  }
  return generated
}
