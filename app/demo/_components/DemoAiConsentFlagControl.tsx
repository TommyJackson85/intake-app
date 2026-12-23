'use client'

import {
  demoAiConsentNoticeConfigEnabled,
  setDemoAiConsentNoticeFlag,
} from '@/lib/demo/demoAiConsentNotice'
import { useDemoAiConsentNoticeEnabled } from '@/lib/demo/useDemoAiConsentNotice'

export function DemoAiConsentFlagControl() {
  const enabled = useDemoAiConsentNoticeEnabled()
  const lockedOn = demoAiConsentNoticeConfigEnabled()

  return (
    <div
      data-testid="demo-ai-consent-flag"
      style={{ flex: '1 1 100%', fontSize: 13, lineHeight: 1.45, color: '#134252' }}
    >
      <div>
        AI-use and recording notice:{' '}
        <strong>{enabled ? 'On' : 'Off'}</strong>
        {lockedOn ? '. On for this demo deploy.' : '. Proposed Florida Bar Advisory Opinion 27-1 is not adopted.'}
      </div>
      {lockedOn ? null : (
        <button
          type="button"
          data-testid="demo-ai-consent-flag-toggle"
          onClick={() => setDemoAiConsentNoticeFlag(!enabled)}
          style={{
            marginTop: 8,
            padding: '6px 10px',
            borderRadius: 6,
            border: '1px solid rgba(94,82,64,0.35)',
            background: '#fff',
            color: '#134252',
            fontWeight: 800,
            fontSize: 12,
            cursor: 'pointer',
          }}
        >
          {enabled ? 'Hide notice from clients' : 'Show notice to clients'}
        </button>
      )}
    </div>
  )
}
