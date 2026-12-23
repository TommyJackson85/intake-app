'use client'

import { useEffect, useState } from 'react'
import {
  DEMO_AI_CONSENT_NOTICE_EVENT,
  demoAiConsentNoticeConfigEnabled,
  isDemoAiConsentNoticeEnabled,
} from '@/lib/demo/demoAiConsentNotice'
import { DEMO_AI_CONSENT_NOTICE_STORAGE_KEY } from '@/lib/demo/demoPersistence'

export function useDemoAiConsentNoticeEnabled(): boolean {
  const [enabled, setEnabled] = useState(demoAiConsentNoticeConfigEnabled)

  useEffect(() => {
    const sync = () => setEnabled(isDemoAiConsentNoticeEnabled())
    sync()
    const onStorage = (event: StorageEvent) => {
      if (event.key && event.key !== DEMO_AI_CONSENT_NOTICE_STORAGE_KEY) return
      sync()
    }
    window.addEventListener(DEMO_AI_CONSENT_NOTICE_EVENT, sync)
    window.addEventListener('storage', onStorage)
    return () => {
      window.removeEventListener(DEMO_AI_CONSENT_NOTICE_EVENT, sync)
      window.removeEventListener('storage', onStorage)
    }
  }, [])

  return enabled
}
