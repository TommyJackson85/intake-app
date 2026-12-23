'use client'

import { useState } from 'react'
import { localYmd } from '@/lib/demo/demoSeedDates'
import { mortgageRecorded, payoffSentRecorded } from '@/lib/demo/payoffMortgageRecords'
import { useDemoStore } from '@/lib/demo/store'
import type { DemoMatter } from '@/lib/demo/types'

export default function DemoPayoffMortgageRecordsCard({ matter }: { matter: DemoMatter }) {
  const { staff, recordPayoffSent, recordMortgageRecorded } = useDemoStore()
  const staffId = staff[0]?.id ?? ''
  const [payoffDate, setPayoffDate] = useState(localYmd())
  const [mortgageDate, setMortgageDate] = useState(localYmd())
  const payoffDone = payoffSentRecorded(matter)
  const mortgageDone = mortgageRecorded(matter)

  return (
    <div
      data-testid="demo-payoff-mortgage-records"
      style={{
        border: '1px solid rgba(94,82,64,0.18)',
        borderRadius: 8,
        padding: '12px 14px',
        background: '#fbfaf6',
      }}
    >
      <div style={{ fontSize: 13, fontWeight: 900, color: '#134252', marginBottom: 6 }}>
        Payoff sent and mortgage recorded
      </div>
      <p style={{ margin: '0 0 10px', fontSize: 12, color: '#627c71', lineHeight: 1.45 }}>
        Record the date and staff initial when the seller payoff is sent and when the mortgage is
        recorded. These records sit beside the existing checklist tasks.
      </p>

      <div style={{ marginBottom: 12 }}>
        <div style={{ fontSize: 12, fontWeight: 800, color: '#134252', marginBottom: 4 }}>Payoff sent</div>
        {payoffDone ? (
          <div data-testid="demo-payoff-sent-recorded" style={{ fontSize: 13, color: '#134252', fontWeight: 700 }}>
            Sent {matter.payoffSentDate} · {matter.payoffSentByInitial}
          </div>
        ) : (
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <input
              type="date"
              data-testid="demo-payoff-sent-date"
              value={payoffDate}
              onChange={(event) => setPayoffDate(event.target.value)}
              style={{ border: '1px solid rgba(94,82,64,0.24)', borderRadius: 6, padding: '6px 8px', fontSize: 12 }}
            />
            <button
              type="button"
              data-testid="demo-payoff-sent-record"
              onClick={() => recordPayoffSent(matter.id, staffId, payoffDate)}
              disabled={!staffId || !payoffDate}
              style={{
                background: staffId && payoffDate ? '#208096' : '#e8f5f0',
                color: staffId && payoffDate ? 'white' : '#627c71',
                border: 'none',
                borderRadius: 6,
                padding: '6px 10px',
                fontSize: 12,
                fontWeight: 800,
                cursor: staffId && payoffDate ? 'pointer' : 'default',
              }}
            >
              Record payoff sent
            </button>
          </div>
        )}
      </div>

      <div>
        <div style={{ fontSize: 12, fontWeight: 800, color: '#134252', marginBottom: 4 }}>Mortgage recorded</div>
        {mortgageDone ? (
          <div data-testid="demo-mortgage-recorded" style={{ fontSize: 13, color: '#134252', fontWeight: 700 }}>
            Recorded {matter.mortgageRecordedDate} · {matter.mortgageRecordedByInitial}
          </div>
        ) : (
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <input
              type="date"
              data-testid="demo-mortgage-recorded-date"
              value={mortgageDate}
              onChange={(event) => setMortgageDate(event.target.value)}
              style={{ border: '1px solid rgba(94,82,64,0.24)', borderRadius: 6, padding: '6px 8px', fontSize: 12 }}
            />
            <button
              type="button"
              data-testid="demo-mortgage-recorded-record"
              onClick={() => recordMortgageRecorded(matter.id, staffId, mortgageDate)}
              disabled={!staffId || !mortgageDate}
              style={{
                background: staffId && mortgageDate ? '#208096' : '#e8f5f0',
                color: staffId && mortgageDate ? 'white' : '#627c71',
                border: 'none',
                borderRadius: 6,
                padding: '6px 10px',
                fontSize: 12,
                fontWeight: 800,
                cursor: staffId && mortgageDate ? 'pointer' : 'default',
              }}
            >
              Record mortgage recorded
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
