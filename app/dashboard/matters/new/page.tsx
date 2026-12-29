'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

export default function NewMatterPage() {
  const router = useRouter()
  const [clientEmail, setClientEmail] = useState('')
  const [clientFullName, setClientFullName] = useState('')
  const [clientPhone, setClientPhone] = useState('')
  const [matterType, setMatterType] = useState('real_estate_purchase')
  const [propertyAddress, setPropertyAddress] = useState('')
  const [expectedClosingDate, setExpectedClosingDate] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const createMatter = async (e: React.FormEvent) => {
    e.preventDefault()
    if (loading) return
    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/dashboard/matters', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientEmail,
          clientFullName,
          clientPhone,
          matterType,
          propertyAddress,
          expectedClosingDate,
        }),
      })
      const body = await res.json().catch(() => null)
      if (!res.ok) throw new Error(body?.error || 'Failed to create matter')
      router.push(`/dashboard/matters/${body.matterId}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create matter')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ maxWidth: '720px' }}>
      <h1 style={{ marginBottom: '10px', fontSize: '32px' }}>New matter</h1>
      <p style={{ marginTop: 0, marginBottom: '20px', color: '#627c71' }}>
        Open a matter file for a client. You can fill in the rest of the file after it is created.
      </p>
      <form onSubmit={createMatter} style={{ background: 'white', border: '1px solid rgba(94, 82, 64, 0.2)', borderRadius: '8px', padding: '18px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
          <label style={{ display: 'grid', gap: '6px', fontWeight: 700 }}>
            Client email
            <input required type="email" value={clientEmail} onChange={(e) => setClientEmail(e.target.value)} style={inputStyle} />
          </label>
          <label style={{ display: 'grid', gap: '6px', fontWeight: 700 }}>
            Client name
            <input value={clientFullName} onChange={(e) => setClientFullName(e.target.value)} style={inputStyle} />
          </label>
          <label style={{ display: 'grid', gap: '6px', fontWeight: 700 }}>
            Client phone
            <input value={clientPhone} onChange={(e) => setClientPhone(e.target.value)} style={inputStyle} />
          </label>
          <label style={{ display: 'grid', gap: '6px', fontWeight: 700 }}>
            Matter type
            <select value={matterType} onChange={(e) => setMatterType(e.target.value)} style={inputStyle}>
              <option value="real_estate_purchase">Real estate purchase</option>
              <option value="real_estate_sale">Real estate sale</option>
              <option value="conveyancing">Conveyancing</option>
              <option value="lease_agreement">Lease agreement</option>
              <option value="property_dispute">Property dispute</option>
              <option value="other">Other</option>
            </select>
          </label>
        </div>
        <label style={{ display: 'grid', gap: '6px', fontWeight: 700, marginTop: '12px' }}>
          Property address
          <input value={propertyAddress} onChange={(e) => setPropertyAddress(e.target.value)} style={inputStyle} />
        </label>
        <label style={{ display: 'grid', gap: '6px', fontWeight: 700, marginTop: '12px' }}>
          Closing date
          <input type="date" value={expectedClosingDate} onChange={(e) => setExpectedClosingDate(e.target.value)} style={inputStyle} />
        </label>
        {error && <div style={{ marginTop: '12px', color: '#c0152f' }}>{error}</div>}
        <div style={{ marginTop: '16px', display: 'flex', gap: '12px', alignItems: 'center' }}>
          <button type="submit" disabled={loading} style={{ background: '#208096', color: 'white', border: 'none', borderRadius: '6px', padding: '12px 18px', fontWeight: 800 }}>
            {loading ? 'Creating…' : 'Create matter'}
          </button>
          <Link href="/dashboard/matters" style={{ color: '#208096', fontWeight: 700, textDecoration: 'none' }}>
            Back to matters
          </Link>
        </div>
      </form>
    </div>
  )
}

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '12px',
  borderRadius: '6px',
  border: '1px solid rgba(94, 82, 64, 0.2)',
  fontWeight: 500,
}
