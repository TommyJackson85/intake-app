'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { useAccessibleDialog } from '@/hooks/useAccessibleDialog'
import { useDemoStore } from '@/lib/demo/store'
import {
  validateDemoAddClient,
  type DemoAddClientFieldErrors,
} from '@/lib/demo/demoAddClient'

type Props = {
  open: boolean
  onClose: () => void
  onCreated: (clientName: string) => void
}

const emptyDraft = { fullName: '', email: '', phone: '' }

export default function AddClientDemoModal({ open, onClose, onCreated }: Props) {
  const { createDemoClientIfNotExists } = useDemoStore()
  const [draft, setDraft] = useState(emptyDraft)
  const [errors, setErrors] = useState<DemoAddClientFieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)

  const { panelRef } = useAccessibleDialog({
    open,
    onClose,
    initialFocusSelector: '#demo-add-client-name',
    closeOnEscape: true,
    restoreFocus: true,
  })

  useEffect(() => {
    if (!open) return
    setDraft(emptyDraft)
    setErrors({})
    setFormError(null)
  }, [open])

  if (!open) return null

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const nextErrors = validateDemoAddClient(draft)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      setFormError(null)
      return
    }

    const result = createDemoClientIfNotExists({
      full_name: draft.fullName.trim(),
      email: draft.email.trim(),
      phone: draft.phone.trim(),
    })
    if (!result.created) {
      setFormError('A client with this email or name and phone already exists.')
      return
    }
    onCreated(result.client.full_name)
    onClose()
  }

  return (
    <div
      data-testid="demo-add-client-overlay"
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(19, 66, 82, 0.45)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        zIndex: 40,
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="demo-add-client-title"
        data-testid="demo-add-client-dialog"
        style={{
          width: '100%',
          maxWidth: 440,
          background: 'white',
          borderRadius: 10,
          border: '1px solid rgba(94,82,64,0.2)',
          boxShadow: '0 16px 40px rgba(19, 66, 82, 0.18)',
        }}
      >
        <form onSubmit={handleSubmit}>
          <div style={{ padding: '18px 20px 8px' }}>
            <h2 id="demo-add-client-title" style={{ margin: 0, fontSize: 20, color: '#134252' }}>
              Add client
            </h2>
            <p style={{ margin: '8px 0 0', fontSize: 13, color: '#627c71', lineHeight: 1.45 }}>
              Creates a demo client in this browser. It stays after refresh until you use Reset demo data.
            </p>
          </div>

          <div style={{ padding: '8px 20px 16px', display: 'grid', gap: 12 }}>
            <label style={{ display: 'grid', gap: 6, fontSize: 13, fontWeight: 700, color: '#134252' }}>
              Full name
              <input
                id="demo-add-client-name"
                value={draft.fullName}
                onChange={(event) => setDraft((prev) => ({ ...prev, fullName: event.target.value }))}
                aria-invalid={Boolean(errors.fullName)}
                style={inputStyle}
              />
              {errors.fullName ? <span style={errorStyle}>{errors.fullName}</span> : null}
            </label>
            <label style={{ display: 'grid', gap: 6, fontSize: 13, fontWeight: 700, color: '#134252' }}>
              Email
              <input
                id="demo-add-client-email"
                type="email"
                value={draft.email}
                onChange={(event) => setDraft((prev) => ({ ...prev, email: event.target.value }))}
                aria-invalid={Boolean(errors.email)}
                style={inputStyle}
              />
              {errors.email ? <span style={errorStyle}>{errors.email}</span> : null}
            </label>
            <label style={{ display: 'grid', gap: 6, fontSize: 13, fontWeight: 700, color: '#134252' }}>
              Phone
              <input
                id="demo-add-client-phone"
                type="tel"
                value={draft.phone}
                onChange={(event) => setDraft((prev) => ({ ...prev, phone: event.target.value }))}
                aria-invalid={Boolean(errors.phone)}
                style={inputStyle}
              />
              {errors.phone ? <span style={errorStyle}>{errors.phone}</span> : null}
            </label>
            {formError ? (
              <p role="alert" style={{ margin: 0, color: '#c0152f', fontSize: 13 }}>
                {formError}
              </p>
            ) : null}
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'flex-end',
              gap: 10,
              padding: '14px 20px',
              borderTop: '1px solid rgba(94,82,64,0.15)',
              background: '#fcfcf9',
            }}
          >
            <button type="button" onClick={onClose} style={secondaryButtonStyle}>
              Cancel
            </button>
            <button type="submit" style={primaryButtonStyle}>
              Save client
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

const inputStyle = {
  width: '100%',
  boxSizing: 'border-box' as const,
  padding: '10px 12px',
  borderRadius: 8,
  border: '1px solid rgba(15, 39, 66, 0.18)',
  font: 'inherit',
  fontSize: 14,
  color: '#134252',
}

const errorStyle = { color: '#c0152f', fontWeight: 600, fontSize: 12 }

const secondaryButtonStyle = {
  background: 'white',
  color: '#134252',
  border: '1px solid rgba(94,82,64,0.25)',
  padding: '10px 14px',
  borderRadius: 8,
  fontWeight: 800,
  cursor: 'pointer',
}

const primaryButtonStyle = {
  background: '#208096',
  color: 'white',
  border: 'none',
  padding: '10px 14px',
  borderRadius: 8,
  fontWeight: 900,
  cursor: 'pointer',
}
