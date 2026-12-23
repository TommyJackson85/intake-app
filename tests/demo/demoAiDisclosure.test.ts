import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  DEMO_AI_DRAFT_DISCLOSURE,
  DEMO_AI_LAWYER_MUST_REVIEW,
  DEMO_INTAKE_AI_ASSISTANT_NOTICE,
  DEMO_INTAKE_EXISTING_LAWYER_NOTICE,
  DEMO_PORTAL_AI_DRAFT_LABEL,
  DEMO_PORTAL_AI_REVIEWED_LABEL,
} from '@/lib/demo/demoAiDisclosure'

describe('demo AI disclosure copy', () => {
  it('labels portal AI status text as a draft and says it is not a lawyer', () => {
    expect(DEMO_PORTAL_AI_DRAFT_LABEL).toContain('Draft status update')
    expect(DEMO_PORTAL_AI_DRAFT_LABEL).toContain('AI assistant')
    expect(DEMO_PORTAL_AI_DRAFT_LABEL).toContain('not a lawyer')
    expect(DEMO_PORTAL_AI_DRAFT_LABEL).not.toContain('AI draft - staff to review')
    expect(DEMO_PORTAL_AI_REVIEWED_LABEL).toContain('Reviewed status update')
    expect(DEMO_PORTAL_AI_REVIEWED_LABEL).toContain('the firm reviewed it')
    expect(DEMO_PORTAL_AI_REVIEWED_LABEL).not.toContain('AI draft - staff to review')
  })

  it('tells intake clients the assistant is AI and asks about an existing lawyer', () => {
    expect(DEMO_INTAKE_AI_ASSISTANT_NOTICE).toContain('AI assistant')
    expect(DEMO_INTAKE_AI_ASSISTANT_NOTICE).toContain('not a lawyer')
    expect(DEMO_INTAKE_AI_ASSISTANT_NOTICE).toContain('does not give legal advice')
    expect(DEMO_INTAKE_EXISTING_LAWYER_NOTICE).toContain('Already have a lawyer?')
    expect(DEMO_INTAKE_EXISTING_LAWYER_NOTICE).toContain('Contact that lawyer')
  })

  it('keeps the staff review label off the client portal and intake pages', () => {
    const portal = readFileSync('app/demo/(client)/portal/[token]/page.tsx', 'utf8')
    const intake = readFileSync('app/demo/(client)/intake/[token]/page.tsx', 'utf8')
    expect(portal).toContain('DEMO_PORTAL_AI_REVIEWED_LABEL')
    expect(portal).not.toContain('useAiDraft')
    expect(intake).toContain('DEMO_INTAKE_AI_ASSISTANT_NOTICE')
    expect(intake).toContain('DEMO_INTAKE_EXISTING_LAWYER_NOTICE')
    expect(intake).toContain('DEMO_AI_LAWYER_MUST_REVIEW')
    expect(portal).not.toContain('AI draft - staff to review')
    expect(intake).not.toContain('AI draft - staff to review')
  })

  it('requires a lawyer review note wherever demo AI drafts appear', () => {
    expect(DEMO_AI_DRAFT_DISCLOSURE).toContain('AI assistant')
    expect(DEMO_AI_DRAFT_DISCLOSURE).toContain('not a lawyer')
    expect(DEMO_AI_LAWYER_MUST_REVIEW).toBe('A lawyer must review this AI draft.')

    const draftCard = readFileSync('components/demo/DemoAiDraftCard.tsx', 'utf8')
    const portalReview = readFileSync('components/demo/DemoPortalStatusReviewCard.tsx', 'utf8')
    const intake = readFileSync('app/demo/(client)/intake/[token]/page.tsx', 'utf8')
    const devLab = readFileSync('app/demo/(staff)/dev/ai-payloads/page.tsx', 'utf8')

    expect(draftCard).toContain('DEMO_AI_DRAFT_DISCLOSURE')
    expect(draftCard).toContain('DEMO_AI_LAWYER_MUST_REVIEW')
    expect(portalReview).toContain('DEMO_AI_DRAFT_DISCLOSURE')
    expect(portalReview).toContain('DEMO_AI_LAWYER_MUST_REVIEW')
    expect(intake).toContain('DEMO_AI_LAWYER_MUST_REVIEW')
    expect(devLab).toContain('A lawyer must review this AI draft.')
  })
})
