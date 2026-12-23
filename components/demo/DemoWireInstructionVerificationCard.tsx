'use client'

import { useDemoStore } from '@/lib/demo/store'
import type { DemoMatter } from '@/lib/demo/types'
import { wireInstructionPhoneVerified } from '@/lib/demo/wireInstructionVerification'

function formatVerifiedAt(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString()
}

export default function DemoWireInstructionVerificationCard({ matter }: { matter: DemoMatter }) {
  const { staff, recordWireInstructionPhoneVerification } = useDemoStore()
  const verified = wireInstructionPhoneVerified(matter)
  const staffId = staff[0]?.id ?? ''
  const staffName =
    staff.find((person) => person.id === matter.wireInstructionPhoneVerifiedByStaffId)?.full_name ??
    matter.wireInstructionPhoneVerifiedByStaffId ??
    ''

  return (
    <div
      data-testid="demo-wire-instruction-verification"
      style={{
        border: '1px solid rgba(94,82,64,0.18)',
        borderRadius: 8,
        padding: '12px 14px',
        background: '#fbfaf6',
      }}
    >
      <div style={{ fontSize: 13, fontWeight: 900, color: '#134252', marginBottom: 6 }}>
        Wire-instruction verification
      </div>
      <p style={{ margin: '0 0 8px', fontSize: 12, color: '#627c71', lineHeight: 1.45 }}>
        Call a known phone number to verify wire instructions. Do not use a phone number from an email.
        Cleared to close stays blocked until this phone verification is recorded.
      </p>
      {verified ? (
        <div data-testid="demo-wire-instruction-verified" style={{ fontSize: 13, color: '#134252', fontWeight: 700 }}>
          Verified by {staffName} on {formatVerifiedAt(matter.wireInstructionPhoneVerifiedAt || '')}
        </div>
      ) : (
        <button
          type="button"
          data-testid="demo-wire-instruction-record"
          onClick={() => recordWireInstructionPhoneVerification(matter.id, staffId)}
          disabled={!staffId}
          style={{
            background: staffId ? '#208096' : '#e8f5f0',
            color: staffId ? 'white' : '#627c71',
            border: 'none',
            borderRadius: 6,
            padding: '6px 10px',
            fontSize: 12,
            fontWeight: 800,
            cursor: staffId ? 'pointer' : 'default',
          }}
        >
          Record phone verification
        </button>
      )}
    </div>
  )
}
