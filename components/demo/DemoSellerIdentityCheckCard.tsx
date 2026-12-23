'use client'

import { useDemoStore } from '@/lib/demo/store'
import type { DemoMatter, DemoSellerOccupancy } from '@/lib/demo/types'
import {
  DEMO_SELLER_OCCUPANCY_OPTIONS,
  matterIsVacantLand,
  sellerIdentityCheckRequired,
  sellerIdentityChecked,
  sellerOccupancy,
} from '@/lib/demo/sellerIdentityCheck'

function formatCheckedAt(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString()
}

export default function DemoSellerIdentityCheckCard({ matter }: { matter: DemoMatter }) {
  const { staff, recordSellerIdentityCheck, setSellerOccupancy } = useDemoStore()
  const occupancy = sellerOccupancy(matter)
  const required = sellerIdentityCheckRequired(matter)
  const checked = sellerIdentityChecked(matter)
  const staffId = staff[0]?.id ?? ''
  const staffName =
    staff.find((person) => person.id === matter.sellerIdentityCheckedByStaffId)?.full_name ??
    matter.sellerIdentityCheckedByStaffId ??
    ''
  const reason = matterIsVacantLand(matter)
    ? 'This file is vacant land.'
    : occupancy === 'non_owner_occupied'
      ? 'The seller does not occupy the property.'
      : 'Mark the seller as non-owner-occupied, or set the property as vacant land, when that is the file.'

  return (
    <div
      data-testid="demo-seller-identity-check"
      style={{
        border: '1px solid rgba(94,82,64,0.18)',
        borderRadius: 8,
        padding: '12px 14px',
        background: '#fbfaf6',
      }}
    >
      <div style={{ fontSize: 13, fontWeight: 900, color: '#134252', marginBottom: 6 }}>
        Seller identity check
      </div>
      <p style={{ margin: '0 0 8px', fontSize: 12, color: '#627c71', lineHeight: 1.45 }}>
        Vacant land and non-owner-occupied sales need a seller identity check. Confirm the seller from a
        known contact, not from an email. Do not record an SSN, ITIN, or tax ID. Cleared to close stays
        blocked until this check is recorded when it is required.
      </p>
      <label style={{ display: 'block', fontSize: 12, color: '#134252', fontWeight: 700, marginBottom: 8 }}>
        Seller occupancy
        <select
          data-testid="demo-seller-occupancy"
          value={occupancy}
          onChange={(event) => setSellerOccupancy(matter.id, event.target.value as DemoSellerOccupancy)}
          style={{
            display: 'block',
            marginTop: 4,
            width: '100%',
            border: '1px solid rgba(94,82,64,0.24)',
            borderRadius: 6,
            padding: '6px 8px',
            fontSize: 12,
            color: '#134252',
            background: 'white',
          }}
        >
          {DEMO_SELLER_OCCUPANCY_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
      <p data-testid="demo-seller-identity-reason" style={{ margin: '0 0 8px', fontSize: 12, color: '#627c71' }}>
        {reason}
      </p>
      {required ? (
        checked ? (
          <div data-testid="demo-seller-identity-checked" style={{ fontSize: 13, color: '#134252', fontWeight: 700 }}>
            Checked by {staffName} on {formatCheckedAt(matter.sellerIdentityCheckedAt || '')}
          </div>
        ) : (
          <button
            type="button"
            data-testid="demo-seller-identity-record"
            onClick={() => recordSellerIdentityCheck(matter.id, staffId)}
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
            Record seller identity check
          </button>
        )
      ) : (
        <div data-testid="demo-seller-identity-not-required" style={{ fontSize: 12, color: '#627c71' }}>
          Seller identity check is not required for this file.
        </div>
      )}
    </div>
  )
}
