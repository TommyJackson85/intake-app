'use client'

import { listStaffIntakeFollowUpAnswers } from '@/lib/demo/intakeFollowups'
import type { DemoIntakeSnapshot } from '@/lib/demo/types'

export default function StaffIntakeFollowUpAnswers({
  snapshot,
  token,
}: {
  snapshot: DemoIntakeSnapshot | null | undefined
  token: string
}) {
  const rows = listStaffIntakeFollowUpAnswers(snapshot)
  if (rows.length === 0) return null

  return (
    <div
      data-testid={`demo-intake-followup-answers-${token}`}
      style={{
        marginTop: 8,
        padding: '10px 12px',
        borderRadius: 8,
        border: '1px solid rgba(94,82,64,0.16)',
        background: '#fcfcf9',
        minWidth: 0,
      }}
    >
      <div style={{ fontSize: 11, color: '#627c71', fontWeight: 800, marginBottom: 8 }}>Follow-up answers</div>
      <dl style={{ margin: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
        {rows.map((row) => (
          <div key={row.id} data-testid={`demo-intake-followup-answer-${token}-${row.id}`} style={{ minWidth: 0 }}>
            <dt style={{ margin: 0, fontSize: 12, color: '#134252', fontWeight: 800, lineHeight: 1.35 }}>{row.question}</dt>
            <dd
              style={{
                margin: '2px 0 0',
                fontSize: 13,
                color: '#134252',
                lineHeight: 1.4,
                overflowWrap: 'anywhere',
              }}
            >
              {row.answer}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
