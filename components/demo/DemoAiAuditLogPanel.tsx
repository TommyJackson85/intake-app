'use client'

import { useEffect, useState } from 'react'
import { useDemoStore } from '@/lib/demo/store'
import {
  DEMO_AI_AUDIT_LOG_EVENT,
  demoAiAuditFeatureLabel,
  readDemoAiAuditLog,
  type DemoAiAuditEntry,
} from '@/lib/demo/demoAiAuditLog'

function formatAuditTime(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString()
}

export default function DemoAiAuditLogPanel() {
  const { staff } = useDemoStore()
  const [entries, setEntries] = useState<DemoAiAuditEntry[]>([])

  useEffect(() => {
    const refresh = () => setEntries(readDemoAiAuditLog())
    refresh()
    window.addEventListener(DEMO_AI_AUDIT_LOG_EVENT, refresh)
    window.addEventListener('storage', refresh)
    return () => {
      window.removeEventListener(DEMO_AI_AUDIT_LOG_EVENT, refresh)
      window.removeEventListener('storage', refresh)
    }
  }, [])

  const staffName = (staffId: string | undefined) => {
    if (!staffId) return '—'
    return staff.find((person) => person.id === staffId)?.full_name ?? staffId
  }

  const newestFirst = [...entries].reverse()

  return (
    <section
      data-testid="demo-ai-audit-log"
      aria-labelledby="demo-ai-audit-log-heading"
      style={{
        marginTop: 24,
        background: 'white',
        border: '1px solid rgba(94,82,64,0.2)',
        borderRadius: 8,
        padding: 16,
      }}
    >
      <h2 id="demo-ai-audit-log-heading" style={{ margin: '0 0 6px', fontSize: 16, color: '#134252' }}>
        AI audit log
      </h2>
      <p style={{ margin: '0 0 12px', fontSize: 13, color: '#627c71', lineHeight: 1.45 }}>
        This browser keeps each demo AI draft request: the field names sent, the time, and who approved
        client-facing wording. The server draft cache is temporary and is not this log. Payload values are
        not stored.
      </p>
      {newestFirst.length === 0 ? (
        <div data-testid="demo-ai-audit-log-empty" style={{ fontSize: 13, color: '#627c71' }}>
          No AI draft requests recorded yet.
        </div>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13, color: '#134252' }}>
            <thead>
              <tr>
                {['Time', 'Action', 'Feature', 'Fields sent', 'Approved by'].map((heading) => (
                  <th
                    key={heading}
                    style={{
                      textAlign: 'left',
                      padding: '6px 8px',
                      borderBottom: '1px solid rgba(94,82,64,0.2)',
                      fontSize: 12,
                      color: '#627c71',
                    }}
                  >
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {newestFirst.map((entry) => (
                <tr key={entry.id} data-testid={`demo-ai-audit-row-${entry.kind}`} data-feature={entry.feature}>
                  <td data-testid="demo-ai-audit-time" data-at={entry.at} style={{ padding: '8px', verticalAlign: 'top' }}>
                    {formatAuditTime(entry.at)}
                  </td>
                  <td style={{ padding: '8px', verticalAlign: 'top' }}>
                    {entry.kind === 'approved' ? 'Approved' : 'Requested'}
                    {entry.source ? ` · ${entry.source}` : ''}
                  </td>
                  <td style={{ padding: '8px', verticalAlign: 'top' }}>{demoAiAuditFeatureLabel(entry.feature)}</td>
                  <td data-testid="demo-ai-audit-fields" style={{ padding: '8px', verticalAlign: 'top' }}>
                    {entry.fields.length > 0 ? entry.fields.join(', ') : '—'}
                  </td>
                  <td data-testid="demo-ai-audit-approver" style={{ padding: '8px', verticalAlign: 'top' }}>
                    {entry.kind === 'approved' ? staffName(entry.approvedByStaffId) : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
