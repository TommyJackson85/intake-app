'use client'

import {
  CONTRACT_FORM_VERSION_OPTIONS,
  contractFormVersionLabel,
  contractFormVersionNote,
  contractFormVersionOf,
} from '@/lib/demo/contractFormVersion'
import { useDemoStore } from '@/lib/demo/store'
import type { DemoMatter } from '@/lib/demo/types'

export default function DemoContractFormVersionCard({ matter }: { matter: DemoMatter }) {
  const { setContractFormVersion } = useDemoStore()
  const version = contractFormVersionOf(matter)

  return (
    <div
      data-testid="demo-contract-form-version"
      style={{
        border: '1px solid rgba(94,82,64,0.18)',
        borderRadius: 8,
        padding: '12px 14px',
        background: '#fbfaf6',
      }}
    >
      <div style={{ fontSize: 13, fontWeight: 900, color: '#134252', marginBottom: 6 }}>Contract form version</div>
      <p style={{ margin: '0 0 10px', fontSize: 12, color: '#627c71', lineHeight: 1.45 }}>
        Florida Realtors released updated forms on December 3, 2026. They are available from December 7, 2026.
        Record the footer on the executed contract. A signed contract stays on the form that was used. This note
        is not legal advice.
      </p>
      <label style={{ display: 'block', fontSize: 12, fontWeight: 800, color: '#134252', marginBottom: 4 }}>
        Form version
        <select
          data-testid="demo-contract-form-version-select"
          value={version}
          onChange={(event) => setContractFormVersion(matter.id, event.target.value as DemoMatter['contractFormVersion'])}
          style={{ display: 'block', width: '100%', marginTop: 4, padding: '6px 8px' }}
        >
          {CONTRACT_FORM_VERSION_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
      <div data-testid="demo-contract-form-version-recorded" style={{ marginTop: 8, fontSize: 13, color: '#134252', fontWeight: 700 }}>
        {contractFormVersionLabel(version)}
      </div>
      <p
        data-testid="demo-contract-form-version-note"
        style={{ margin: '8px 0 0', fontSize: 12, color: '#627c71', lineHeight: 1.45 }}
      >
        {contractFormVersionNote(version)}
      </p>
    </div>
  )
}
