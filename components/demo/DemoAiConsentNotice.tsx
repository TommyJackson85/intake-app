'use client'

import { DEMO_AI_CONSENT_NOTICE } from '@/lib/demo/demoAiConsentNotice'
import { useDemoAiConsentNoticeEnabled } from '@/lib/demo/useDemoAiConsentNotice'

export default function DemoAiConsentNotice({ portal = false }: { portal?: boolean }) {
  const enabled = useDemoAiConsentNoticeEnabled()
  if (!enabled) return null

  return (
    <div
      data-testid="demo-ai-consent-notice"
      style={{
        maxWidth: portal ? 600 : 560,
        margin: portal ? '16px auto 0' : '0 0 20px',
        padding: portal ? '12px 16px' : '12px 14px',
        boxSizing: 'border-box',
        borderRadius: 8,
        border: '1px solid rgba(94,82,64,0.2)',
        background: 'white',
        color: '#134252',
        fontSize: 13,
        lineHeight: 1.45,
      }}
    >
      <div style={{ fontWeight: 800, marginBottom: 6 }}>AI use and recording</div>
      <p style={{ margin: 0 }}>{DEMO_AI_CONSENT_NOTICE}</p>
    </div>
  )
}
