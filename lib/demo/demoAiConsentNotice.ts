/**
 * Optional client notice for AI use and recording consent.
 *
 * Florida Bar Ethics Opinion 24-1 remains the adopted guidance and is always
 * shown on the intake form and portal. Proposed Advisory Opinion 27-1
 * (posted December 17, 2026, comments through January 21, 2027) is not adopted.
 * It discusses telling clients about AI use and about AI tools that record
 * communications. Florida section 934.03 generally requires consent from all
 * parties before a conversation is recorded.
 *
 * This notice stays off unless the demo config flag is on:
 * NEXT_PUBLIC_DEMO_AI_CONSENT_NOTICE=1, or the staff demo control.
 */

import {
  DEMO_AI_CONSENT_NOTICE_STORAGE_KEY,
  readDemoPersistedData,
  safeLocalStorageGet,
  writeDemoPersistedData,
} from '@/lib/demo/demoPersistence'

export const DEMO_AI_CONSENT_NOTICE_EVENT = 'lawintake-demo-ai-consent-notice'

export const DEMO_AI_CONSENT_NOTICE =
  'This firm uses AI tools to help prepare intake follow-up questions and file updates. Those tools are not a lawyer or a law firm employee, and they do not give legal advice. Florida generally requires everyone on a call or meeting to consent before it is recorded. The firm will ask for that consent before recording a conversation. This demo does not record calls. This notice is not legal advice.'

export function demoAiConsentNoticeConfigEnabled(): boolean {
  return process.env.NEXT_PUBLIC_DEMO_AI_CONSENT_NOTICE === '1'
}

export function readDemoAiConsentNoticeFlag(): boolean {
  const raw = safeLocalStorageGet(DEMO_AI_CONSENT_NOTICE_STORAGE_KEY)
  const parsed = readDemoPersistedData(raw, (data) => (typeof data === 'boolean' ? data : null))
  return parsed === true
}

export function isDemoAiConsentNoticeEnabled(): boolean {
  return demoAiConsentNoticeConfigEnabled() || readDemoAiConsentNoticeFlag()
}

export function setDemoAiConsentNoticeFlag(enabled: boolean): void {
  writeDemoPersistedData(DEMO_AI_CONSENT_NOTICE_STORAGE_KEY, enabled)
  notifyDemoAiConsentNoticeChanged()
}

export function notifyDemoAiConsentNoticeChanged(): void {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new Event(DEMO_AI_CONSENT_NOTICE_EVENT))
}
