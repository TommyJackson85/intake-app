import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  cacheKeyForDemoAi,
  clearDemoAiDraftCacheForTests,
  intakeFollowupsDraftSchema,
  intakeSummaryDraftSchema,
  mockDemoAiDraft,
  portalStatusDraftSchema,
  resetDemoAiRateLimitForTests,
  resolveDemoAiDraft,
  safeParseDemoAiDraft,
  safeParseDemoAiRequest,
  stripSensitiveDemoAiFields,
} from '@/lib/demo/demoAiDraft'

const SAMPLE_PAYLOAD = {
  clientName: 'Noah Carter',
  propertyAddress: '1427 Orange Blossom Dr, Winter Garden, FL 34787',
  matterType: 'Financed Residential Purchase',
  status: 'Cleared to Close',
  transactionRole: 'buyer',
}

describe('demo AI mock path', () => {
  const previousKey = process.env.ANTHROPIC_API_KEY

  beforeEach(() => {
    delete process.env.ANTHROPIC_API_KEY
    clearDemoAiDraftCacheForTests()
    resetDemoAiRateLimitForTests()
  })

  afterEach(() => {
    if (previousKey === undefined) delete process.env.ANTHROPIC_API_KEY
    else process.env.ANTHROPIC_API_KEY = previousKey
    clearDemoAiDraftCacheForTests()
  })

  it('returns deterministic mock output for the same payload', () => {
    const first = mockDemoAiDraft('intakeSummary', SAMPLE_PAYLOAD)
    const second = mockDemoAiDraft('intakeSummary', SAMPLE_PAYLOAD)
    expect(first).toEqual(second)
    expect(intakeSummaryDraftSchema.safeParse(first).success).toBe(true)
    expect(JSON.stringify(first)).toContain('Noah Carter')
  })

  it('resolves without an API key via the mock path', async () => {
    const result = await resolveDemoAiDraft({
      feature: 'intakeSummary',
      payload: SAMPLE_PAYLOAD,
    })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.source).toBe('mock')
    expect(result.feature).toBe('intakeSummary')
    expect(intakeSummaryDraftSchema.safeParse(result.data).success).toBe(true)
  })

  it('serves a later identical request from cache', async () => {
    const first = await resolveDemoAiDraft({ feature: 'portalStatus', payload: SAMPLE_PAYLOAD })
    const second = await resolveDemoAiDraft({ feature: 'portalStatus', payload: SAMPLE_PAYLOAD })
    expect(first.ok && first.source).toBe('mock')
    expect(second.ok && second.source).toBe('cache')
  })

  it('strips SSN/ITIN fields before hashing or mocking', async () => {
    const dirty = {
      ...SAMPLE_PAYLOAD,
      ssn: '123-45-6789',
      itin: '912-34-5678',
      nested: { tin: '***-**-4421', govIdNumber: 'D123', fullName: 'Marcus' },
    }
    const stripped = stripSensitiveDemoAiFields(dirty) as Record<string, unknown>
    expect(stripped.ssn).toBeUndefined()
    expect(stripped.itin).toBeUndefined()
    expect((stripped.nested as Record<string, unknown>).tin).toBeUndefined()
    expect((stripped.nested as Record<string, unknown>).govIdNumber).toBeUndefined()
    expect((stripped.nested as Record<string, unknown>).fullName).toBe('Marcus')
    expect(cacheKeyForDemoAi('intakeSummary', dirty)).toBe(
      cacheKeyForDemoAi('intakeSummary', stripSensitiveDemoAiFields(dirty)),
    )

    const result = await resolveDemoAiDraft({ feature: 'intakeFollowups', payload: dirty })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(JSON.stringify(result.data)).not.toContain('123-45-6789')
    expect(intakeFollowupsDraftSchema.safeParse(result.data).success).toBe(true)
  })
})

describe('demo AI Zod validation', () => {
  it('accepts a well-formed request', () => {
    const parsed = safeParseDemoAiRequest({
      feature: 'intakeSummary',
      payload: SAMPLE_PAYLOAD,
    })
    expect(parsed.success).toBe(true)
  })

  it('rejects an unknown feature', () => {
    const parsed = safeParseDemoAiRequest({
      feature: 'notAFeature',
      payload: SAMPLE_PAYLOAD,
    })
    expect(parsed.success).toBe(false)
  })

  it('rejects a missing payload', () => {
    const parsed = safeParseDemoAiRequest({ feature: 'portalStatus' })
    expect(parsed.success).toBe(false)
  })

  it('accepts valid draft objects and rejects invalid ones', () => {
    expect(
      intakeSummaryDraftSchema.safeParse({
        summary: 'Draft',
        missingInfo: ['Buyer phone is missing.'],
        flags: ['HOA is marked on this file.'],
      }).success,
    ).toBe(true)
    expect(safeParseDemoAiDraft('intakeSummary', { summary: 12 }).success).toBe(false)

    expect(
      portalStatusDraftSchema.safeParse({
        statusLabel: 'Intake',
        clientFacingSummary: 'Waiting on documents.',
        pendingItems: ['ID'],
      }).success,
    ).toBe(true)
    expect(safeParseDemoAiDraft('portalStatus', { statusLabel: 'Intake' }).success).toBe(false)

    expect(
      intakeFollowupsDraftSchema.safeParse({
        followups: [{ question: 'Confirm name?', reason: 'Intake accuracy' }],
      }).success,
    ).toBe(true)
    expect(safeParseDemoAiDraft('intakeFollowups', { followups: [{ question: 'x' }] }).success).toBe(false)
  })

  it('returns 400-shaped invalid_input for a bad resolve request', async () => {
    const result = await resolveDemoAiDraft({ feature: 'nope', payload: {} })
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.status).toBe(400)
    expect(result.errorKind).toBe('invalid_input')
  })
})
