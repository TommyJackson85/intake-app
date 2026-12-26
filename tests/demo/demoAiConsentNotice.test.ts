import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  DEMO_AI_CONSENT_NOTICE,
  demoAiConsentNoticeConfigEnabled,
  isDemoAiConsentNoticeEnabled,
  readDemoAiConsentNoticeFlag,
  setDemoAiConsentNoticeFlag,
} from '@/lib/demo/demoAiConsentNotice'
import {
  DEMO_AI_CONSENT_NOTICE_STORAGE_KEY,
  DEMO_LOCAL_STORAGE_KEYS,
  clearAllDemoPersistedState,
} from '@/lib/demo/demoPersistence'

describe('demo AI consent notice flag', () => {
  const memory = new Map<string, string>()

  beforeEach(() => {
    memory.clear()
    vi.stubEnv('NEXT_PUBLIC_DEMO_AI_CONSENT_NOTICE', '')
    vi.stubGlobal('window', {
      localStorage: {
        getItem: (key: string) => memory.get(key) ?? null,
        setItem: (key: string, value: string) => {
          memory.set(key, value)
        },
        removeItem: (key: string) => {
          memory.delete(key)
        },
      },
      dispatchEvent: () => true,
    })
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
  })

  it('stays off until the demo flag or deploy config turns it on', () => {
    expect(demoAiConsentNoticeConfigEnabled()).toBe(false)
    expect(isDemoAiConsentNoticeEnabled()).toBe(false)
    setDemoAiConsentNoticeFlag(true)
    expect(readDemoAiConsentNoticeFlag()).toBe(true)
    expect(isDemoAiConsentNoticeEnabled()).toBe(true)
    expect(memory.get(DEMO_AI_CONSENT_NOTICE_STORAGE_KEY)).toContain('true')
  })

  it('turns on from the public deploy flag even when the demo control is off', () => {
    vi.stubEnv('NEXT_PUBLIC_DEMO_AI_CONSENT_NOTICE', '1')
    expect(readDemoAiConsentNoticeFlag()).toBe(false)
    expect(isDemoAiConsentNoticeEnabled()).toBe(true)
  })

  it('clears the demo flag with the other demo storage keys', () => {
    expect(DEMO_LOCAL_STORAGE_KEYS).toContain(DEMO_AI_CONSENT_NOTICE_STORAGE_KEY)
    setDemoAiConsentNoticeFlag(true)
    clearAllDemoPersistedState()
    expect(readDemoAiConsentNoticeFlag()).toBe(false)
    expect(isDemoAiConsentNoticeEnabled()).toBe(false)
  })

  it('tells clients the firm uses AI, asks before recording, and does not record demo calls', () => {
    expect(DEMO_AI_CONSENT_NOTICE).toContain('AI tools')
    expect(DEMO_AI_CONSENT_NOTICE).toContain('not a lawyer')
    expect(DEMO_AI_CONSENT_NOTICE).toContain('consent before it is recorded')
    expect(DEMO_AI_CONSENT_NOTICE).toContain('This demo does not record calls')
    expect(DEMO_AI_CONSENT_NOTICE).not.toContain('AI draft - staff to review')
  })
})
