import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  DEMO_INTAKE_AI_ASSISTANT_NOTICE,
  DEMO_INTAKE_EXISTING_LAWYER_NOTICE,
  DEMO_PORTAL_AI_DRAFT_LABEL,
} from '@/lib/demo/demoAiDisclosure'

describe('demo AI disclosure copy', () => {
  it('labels portal AI status text as a draft and says it is not a lawyer', () => {
    expect(DEMO_PORTAL_AI_DRAFT_LABEL).toContain('Draft status update')
    expect(DEMO_PORTAL_AI_DRAFT_LABEL).toContain('AI assistant')
    expect(DEMO_PORTAL_AI_DRAFT_LABEL).toContain('not a lawyer')
    expect(DEMO_PORTAL_AI_DRAFT_LABEL).not.toContain('AI draft - staff to review')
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
    expect(portal).toContain('DEMO_PORTAL_AI_DRAFT_LABEL')
    expect(intake).toContain('DEMO_INTAKE_AI_ASSISTANT_NOTICE')
    expect(intake).toContain('DEMO_INTAKE_EXISTING_LAWYER_NOTICE')
    expect(portal).not.toContain('AI draft - staff to review')
    expect(intake).not.toContain('AI draft - staff to review')
  })
})
