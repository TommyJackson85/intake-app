'use client'

import {
  setDemoFincenStatusDate,
  setDemoFincenWorkflowEnabled,
} from '@/lib/demo/demoFincenFirmSettings'
import { useDemoFincenFirmSettings } from '@/lib/demo/useDemoFincenFirmSettings'

export function DemoFincenFirmSettingsControl() {
  const settings = useDemoFincenFirmSettings()

  return (
    <div
      data-testid="demo-fincen-firm-settings"
      style={{ flex: '1 1 100%', fontSize: 13, lineHeight: 1.45, color: '#134252' }}
    >
      <div>
        FinCEN workflow:{' '}
        <strong>{settings.workflowEnabled ? 'On' : 'Off'}</strong>
        . Reporting persons are not currently required to file Real Estate Reports while the March 2026 vacatur
        remains in force.
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', marginTop: 8 }}>
        <button
          type="button"
          data-testid="demo-fincen-workflow-toggle"
          onClick={() => setDemoFincenWorkflowEnabled(!settings.workflowEnabled)}
          style={{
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
          {settings.workflowEnabled ? 'Turn FinCEN workflow off' : 'Turn FinCEN workflow on'}
        </button>
        <label style={{ fontSize: 12, fontWeight: 800 }}>
          Status date
          <input
            data-testid="demo-fincen-status-date"
            type="date"
            value={settings.statusDate}
            onChange={(event) => setDemoFincenStatusDate(event.target.value)}
            style={{ display: 'block', marginTop: 4, padding: '6px 8px' }}
          />
        </label>
      </div>
    </div>
  )
}
