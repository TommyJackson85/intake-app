'use client'

import { useParams } from 'next/navigation'
import { useEffect, useMemo, useState } from 'react'
import {
  FINCEN_CERT_ATTESTATION_COPY,
  FINCEN_CERT_TIN_ERROR,
  FINCEN_CERT_TIN_HELPER,
  FINCEN_CERT_TIN_LABEL,
  FINCEN_CERT_VACATUR_COPY,
  normalizeSandboxTin,
} from '@/lib/demo/fincenCertSandbox'
import { readFinCENCertRequestFromStorage, useDemoStore } from '@/lib/demo/store'
import type { FinCENBeneficialOwner } from '@/lib/demo/types'

const EMPTY_OWNER = (): FinCENBeneficialOwner => ({
  id: '',
  fullName: '',
  dob: '',
  address: '',
  citizenship: 'US Citizen',
  tin: '',
  govIdType: '',
  govIdNumber: '',
  govIdIssuer: '',
  certifiedAt: null,
})

const CITIZENSHIP_OPTIONS = ['US Citizen', 'Permanent Resident', 'Foreign National', 'Other'] as const

const GOV_ID_OPTIONS = ['Passport', "Driver's Licence", 'State ID', 'National ID', 'Other'] as const

const LABEL = {
  fontSize: 12,
  color: '#627c71',
  fontWeight: 800,
  marginBottom: 4,
  display: 'block' as const,
}

const SECTION_LABEL = {
  fontSize: 11,
  color: '#627c71',
  fontWeight: 800,
  letterSpacing: '0.06em',
  textTransform: 'uppercase' as const,
  marginTop: 0,
  marginBottom: 8,
}

const INPUT = {
  width: '100%',
  padding: '12px',
  borderRadius: '6px',
  border: '1px solid rgba(94, 82, 64, 0.2)',
  fontSize: 14,
  color: '#134252',
}

export default function DemoFinCENCertPage() {
  const params = useParams()
  const token = typeof params.token === 'string' ? params.token : ''
  const { fincenCertRequests, submitFinCENCert } = useDemoStore()

  const cert = useMemo(() => {
    if (!token) return undefined
    const fromStore = fincenCertRequests.find((r) => r.token === token)
    if (fromStore) return fromStore
    return readFinCENCertRequestFromStorage(token)
  }, [fincenCertRequests, token])

  const [owners, setOwners] = useState<FinCENBeneficialOwner[]>([EMPTY_OWNER()])
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  const updateOwner = (index: number, patch: Partial<FinCENBeneficialOwner>) => {
    setOwners((prev) => prev.map((o, i) => (i === index ? { ...o, ...patch } : o)))
  }

  const addOwner = () => setOwners((prev) => [...prev, EMPTY_OWNER()])

  const removeOwner = (index: number) => {
    setOwners((prev) => (prev.length <= 1 ? prev : prev.filter((_, i) => i !== index)))
  }

  const handleSubmit = () => {
    if (!token || !cert) return
    setError('')
    for (let i = 0; i < owners.length; i++) {
      const o = owners[i]
      if (
        !o.fullName.trim() ||
        !o.dob ||
        !o.address.trim() ||
        !o.citizenship ||
        !o.govIdType.trim() ||
        !o.govIdNumber.trim() ||
        !o.govIdIssuer.trim()
      ) {
        setError(`Please complete all fields for beneficial owner ${i + 1}.`)
        return
      }
      if (!normalizeSandboxTin(o.tin)) {
        setError(`Beneficial owner ${i + 1}: ${FINCEN_CERT_TIN_ERROR}`)
        return
      }
    }
    setSubmitting(true)
    try {
      const ts = Date.now()
      const payload: FinCENBeneficialOwner[] = owners.map((o, i) => ({
        id: o.id.trim() || `bo-${ts}-${i}`,
        fullName: o.fullName.trim(),
        dob: o.dob,
        address: o.address.trim(),
        citizenship: o.citizenship,
        tin: normalizeSandboxTin(o.tin) ?? '',
        govIdType: o.govIdType.trim(),
        govIdNumber: o.govIdNumber.trim(),
        govIdIssuer: o.govIdIssuer.trim(),
        certifiedAt: null,
      }))
      submitFinCENCert(token, payload)
    } finally {
      setSubmitting(false)
    }
  }

  if (!token) {
    return (
      <div data-testid="demo-fincen-cert-not-found" style={{ color: '#134252', maxWidth: 560 }}>
        <p style={{ fontWeight: 800 }}>This link is invalid or has expired.</p>
      </div>
    )
  }

  if (!mounted) {
    return (
      <div style={{ color: '#627c71', padding: '20px 0' }}>
        Loading…
      </div>
    )
  }

  if (!cert) {
    return (
      <div data-testid="demo-fincen-cert-not-found" style={{ maxWidth: 560 }}>
        <p style={{ color: '#134252', fontWeight: 800 }}>This link is invalid or has expired.</p>
      </div>
    )
  }

  if (cert.status === 'submitted') {
    return (
      <div style={{ maxWidth: 560 }}>
        <div
          data-testid="demo-fincen-copy"
          style={{
            marginBottom: 20,
            padding: '12px 14px',
            borderRadius: 8,
            border: '1px solid #f0b429',
            background: '#fff8e6',
            color: '#134252',
            fontWeight: 800,
            fontSize: 13,
          }}
        >
          Demo FinCEN certification — updates the demo matter in this browser (localStorage) and keeps it after refresh until Reset demo data. AI drafts send intake and matter fields to /api/demo-ai.
        </div>
        <div
          style={{
            background: 'white',
            border: '1px solid rgba(94, 82, 64, 0.2)',
            borderRadius: 10,
            padding: 20,
          }}
        >
          <h1 style={{ marginTop: 0, fontSize: 22, fontWeight: 900, color: '#134252' }}>
            Thank you — your certification has been received.
          </h1>
          <p style={{ color: '#627c71', lineHeight: 1.5 }}>
            Submitted{' '}
            {cert.submittedAt ? new Date(cert.submittedAt).toLocaleString() : new Date().toLocaleString()}. Your law firm
            may contact you if anything else is needed.
          </p>
          <p style={{ color: '#627c71', lineHeight: 1.5, marginTop: 14, marginBottom: 0 }}>
            You can close this page.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div style={{ maxWidth: 640 }}>
      <div
        data-testid="demo-fincen-copy"
        style={{
          marginBottom: 20,
          padding: '12px 14px',
          borderRadius: 8,
          border: '1px solid #f0b429',
          background: '#fff8e6',
          color: '#134252',
          fontWeight: 800,
          fontSize: 13,
        }}
      >
        Demo FinCEN beneficial ownership certification. Answers stay in this browser (localStorage). AI drafts send intake and matter fields to /api/demo-ai.
      </div>

      <div
        style={{
          background: 'white',
          border: '1px solid rgba(94, 82, 64, 0.2)',
          borderRadius: 10,
          padding: 20,
        }}
      >
        <h1 style={{ margin: '0 0 8px', fontSize: 22, fontWeight: 900, color: '#134252' }}>Certify beneficial ownership</h1>
        <p style={{ margin: '0 0 16px', color: '#627c71', fontSize: 14, lineHeight: 1.45 }}>
          For: <strong>{cert.recipientName}</strong> · Transaction contact email on file: {cert.recipientEmail}
        </p>

        <div
          style={{
            marginBottom: 18,
            padding: 14,
            borderRadius: 8,
            border: '1px solid #208096',
            background: '#f0f9fa',
            color: '#134252',
            fontSize: 13,
            lineHeight: 1.55,
          }}
        >
          <div style={{ fontWeight: 900, marginBottom: 8 }}>Why we&apos;re collecting this information</div>
          <p style={{ margin: 0 }}>{FINCEN_CERT_VACATUR_COPY}</p>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {owners.map((owner, index) => (
            <div
              key={index}
              style={{
                border: '1px solid rgba(94,82,64,0.12)',
                borderRadius: 8,
                padding: 14,
                background: '#fcfcf9',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <span style={{ fontWeight: 900, color: '#134252' }}>Beneficial owner {index + 1}</span>
                {owners.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeOwner(index)}
                    style={{
                      border: 'none',
                      background: 'none',
                      color: '#c0152f',
                      fontWeight: 900,
                      cursor: 'pointer',
                      fontSize: 13,
                    }}
                  >
                    Remove
                  </button>
                )}
              </div>
              <div style={{ marginBottom: 10 }}>
                <label style={LABEL} htmlFor={`fincen-owner-${index}-name`}>
                  Full legal name
                </label>
                <input
                  id={`fincen-owner-${index}-name`}
                  value={owner.fullName}
                  onChange={(e) => updateOwner(index, { fullName: e.target.value })}
                  style={INPUT}
                />
              </div>
              <div style={{ marginBottom: 10 }}>
                <label style={LABEL} htmlFor={`fincen-owner-${index}-dob`}>
                  Date of birth
                </label>
                <input
                  id={`fincen-owner-${index}-dob`}
                  type="date"
                  value={owner.dob}
                  onChange={(e) => updateOwner(index, { dob: e.target.value })}
                  style={INPUT}
                />
              </div>
              <div style={{ marginBottom: 10 }}>
                <label style={LABEL} htmlFor={`fincen-owner-${index}-address`}>
                  Complete residential street address
                </label>
                <textarea
                  id={`fincen-owner-${index}-address`}
                  value={owner.address}
                  onChange={(e) => updateOwner(index, { address: e.target.value })}
                  rows={3}
                  style={{ ...INPUT, resize: 'vertical' }}
                />
              </div>
              <div style={{ marginBottom: 10 }}>
                <label style={LABEL} htmlFor={`fincen-owner-${index}-citizenship`}>
                  Country / countries of citizenship
                </label>
                <select
                  id={`fincen-owner-${index}-citizenship`}
                  value={owner.citizenship}
                  onChange={(e) => updateOwner(index, { citizenship: e.target.value })}
                  style={INPUT}
                >
                  {CITIZENSHIP_OPTIONS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div style={{ marginBottom: 10 }}>
                <label style={LABEL} htmlFor={`fincen-owner-${index}-tin`}>
                  {FINCEN_CERT_TIN_LABEL}
                </label>
                <input
                  id={`fincen-owner-${index}-tin`}
                  value={owner.tin}
                  onChange={(e) => updateOwner(index, { tin: e.target.value })}
                  style={INPUT}
                  autoComplete="off"
                  inputMode="text"
                  maxLength={11}
                />
                <div style={{ marginTop: 6, fontSize: 11, color: '#627c71', lineHeight: 1.4 }}>
                  {FINCEN_CERT_TIN_HELPER}
                </div>
              </div>

              <div
                style={{
                  marginTop: 14,
                  paddingTop: 14,
                  borderTop: '1px dashed rgba(94, 82, 64, 0.25)',
                }}
              >
                <div style={SECTION_LABEL}>Government-issued ID</div>
                <div
                  style={{
                    height: 0,
                    borderBottom: '1px solid rgba(94, 82, 64, 0.15)',
                    marginBottom: 12,
                  }}
                />
                <div style={{ marginBottom: 10 }}>
                  <label style={LABEL} htmlFor={`fincen-owner-${index}-gov-type`}>
                    Document type
                  </label>
                  <select
                    id={`fincen-owner-${index}-gov-type`}
                    value={owner.govIdType || ''}
                    onChange={(e) => updateOwner(index, { govIdType: e.target.value })}
                    style={INPUT}
                  >
                    <option value="">Select…</option>
                    {GOV_ID_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
                <div style={{ marginBottom: 10 }}>
                  <label style={LABEL} htmlFor={`fincen-owner-${index}-gov-number`}>
                    Document number
                  </label>
                  <input
                    id={`fincen-owner-${index}-gov-number`}
                    value={owner.govIdNumber}
                    onChange={(e) => updateOwner(index, { govIdNumber: e.target.value })}
                    style={INPUT}
                    autoComplete="off"
                  />
                  <div style={{ marginTop: 6, fontSize: 11, color: '#627c71', lineHeight: 1.45 }}>
                    You do not need to submit a copy of this document — only the document number is required.
                  </div>
                </div>
                <div>
                  <label style={LABEL} htmlFor={`fincen-owner-${index}-gov-issuer`}>
                    Issuing country
                    <span style={{ display: 'block', fontWeight: 800, fontSize: 11, color: '#627c71' }}>or state</span>
                  </label>
                  <input
                    id={`fincen-owner-${index}-gov-issuer`}
                    value={owner.govIdIssuer}
                    onChange={(e) => updateOwner(index, { govIdIssuer: e.target.value })}
                    style={INPUT}
                    placeholder='e.g. "Ireland", "Florida", "United Kingdom"'
                    autoComplete="off"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={addOwner}
          style={{
            marginTop: 12,
            background: 'white',
            color: '#134252',
            border: '1px solid rgba(94,82,64,0.25)',
            borderRadius: 8,
            padding: '10px 14px',
            fontWeight: 900,
            cursor: 'pointer',
          }}
        >
          Add another beneficial owner
        </button>

        <div
          style={{
            marginTop: 20,
            padding: 12,
            borderRadius: 8,
            border: '1px solid rgba(94,82,64,0.15)',
            background: '#fafaf7',
            fontSize: 13,
            color: '#134252',
            lineHeight: 1.5,
          }}
        >
          {FINCEN_CERT_ATTESTATION_COPY}
        </div>

        {error && (
          <div style={{ marginTop: 14, padding: 12, borderRadius: 8, background: '#fee', color: '#842029', fontWeight: 700 }}>
            {error}
          </div>
        )}

        <button
          type="button"
          disabled={submitting}
          onClick={handleSubmit}
          style={{
            marginTop: 16,
            width: '100%',
            padding: '14px 16px',
            borderRadius: 8,
            border: 'none',
            background: submitting ? '#94a3a8' : '#208096',
            color: 'white',
            fontWeight: 900,
            cursor: submitting ? 'not-allowed' : 'pointer',
            fontSize: 15,
          }}
        >
          {submitting ? 'Submitting…' : 'Submit certification'}
        </button>
      </div>
    </div>
  )
}
