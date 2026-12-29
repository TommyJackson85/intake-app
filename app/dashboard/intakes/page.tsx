'use client'

import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '@/lib/auth-context'
import {
  conflictCheckAllowsMatterOpen,
  leadIsSubmitted,
  liveConflictCheckLabel,
  openMatterBlockReason,
  type LiveConflictCheckOutcome,
} from '@/lib/liveIntakeMatter'
import { intakeStatusLabel } from '@/lib/status'

function SendLinkButton({ intakeId, clientEmail, isDemoFirm }: { intakeId: string; clientEmail: string | null; isDemoFirm: boolean }) {
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)
  if (!clientEmail) return null
  if (isDemoFirm) return <span style={{ fontSize: '12px', color: '#999' }}>Demo – send disabled</span>
  const handleSend = async (e: React.MouseEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      const res = await fetch(`/api/dashboard/intakes/${intakeId}/send-link`, { method: 'POST' })
      const body = await res.json().catch(() => null)
      if (res.ok) setSent(true)
      else alert(body?.error || 'Failed to send')
    } catch {
      alert('Failed to send')
    } finally {
      setLoading(false)
    }
  }
  return (
    <button
      type="button"
      onClick={handleSend}
      disabled={loading || sent}
      style={{
        background: 'none',
        border: 'none',
        color: '#208096',
        cursor: loading || sent ? 'default' : 'pointer',
        fontSize: '13px',
        fontWeight: 600,
        padding: 0,
      }}
    >
      {sent ? 'Sent' : loading ? 'Sending…' : 'Send link'}
    </button>
  )
}

type IntakeRow = {
  id: string
  created_at: string | null
  status: string | null
  client_full_name: string | null
  client_email: string | null
  client_phone: string | null
  matter_type: string | null
  property_address: string | null
  submitted_at: string | null
  last_client_activity_at: string | null
  conflict_check_status: string | null
  conflict_check_note: string | null
  linked_client_id: string | null
  linked_matter_id: string | null
  archived_at: string | null
}

function IntakeMatterActions({ intake, onChanged }: { intake: IntakeRow; onChanged: () => Promise<void> }) {
  const [status, setStatus] = useState<LiveConflictCheckOutcome>(
    intake.conflict_check_status === 'flagged' ? 'flagged' : 'clear'
  )
  const [note, setNote] = useState(intake.conflict_check_note || '')
  const [busy, setBusy] = useState<'conflict' | 'matter' | null>(null)
  const [error, setError] = useState('')

  if (intake.linked_matter_id || intake.status === 'converted') {
    return (
      <Link
        href={intake.linked_matter_id ? `/dashboard/matters/${intake.linked_matter_id}` : '/dashboard/matters'}
        style={{ color: '#208096', fontSize: '13px', fontWeight: 600, textDecoration: 'none' }}
      >
        View matter
      </Link>
    )
  }

  if (!leadIsSubmitted(intake)) return null

  const blockReason = openMatterBlockReason({
    status: intake.status,
    submitted_at: intake.submitted_at,
    conflict_check_status: intake.conflict_check_status,
    linked_matter_id: intake.linked_matter_id,
    archived_at: intake.archived_at,
    client_email: intake.client_email,
    client_full_name: intake.client_full_name,
    matter_type: intake.matter_type,
    property_address: intake.property_address,
    intake_data: null,
  })

  const saveConflict = async () => {
    setBusy('conflict')
    setError('')
    try {
      const res = await fetch(`/api/dashboard/intakes/${intake.id}/conflict-check`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, note }),
      })
      const body = await res.json().catch(() => null)
      if (!res.ok) throw new Error(body?.error || 'Failed to save conflict check')
      await onChanged()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to save conflict check')
    } finally {
      setBusy(null)
    }
  }

  const openMatter = async () => {
    setBusy('matter')
    setError('')
    try {
      const res = await fetch(`/api/dashboard/intakes/${intake.id}/open-matter`, { method: 'POST' })
      const body = await res.json().catch(() => null)
      if (!res.ok) throw new Error(body?.error || 'Failed to open matter')
      await onChanged()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to open matter')
    } finally {
      setBusy(null)
    }
  }

  return (
    <div style={{ display: 'grid', gap: '8px', minWidth: '220px' }}>
      <div style={{ fontSize: '12px', color: '#627c71', fontWeight: 700 }}>
        {liveConflictCheckLabel(intake.conflict_check_status)}
      </div>
      <label style={{ display: 'grid', gap: '4px', fontSize: '12px', color: '#134252' }}>
        Conflict check
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value as LiveConflictCheckOutcome)}
          aria-label={`Conflict check for ${intake.client_full_name || intake.client_email || 'intake'}`}
          style={{ padding: '6px 8px', borderRadius: '6px', border: '1px solid rgba(94, 82, 64, 0.3)' }}
        >
          <option value="clear">Clear</option>
          <option value="flagged">Flagged</option>
          {intake.conflict_check_status === 'flagged' && (
            <option value="confirmed_no_conflict">Confirmed no conflict</option>
          )}
        </select>
      </label>
      <label style={{ display: 'grid', gap: '4px', fontSize: '12px', color: '#134252' }}>
        Note
        <input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          aria-label={`Conflict check note for ${intake.client_full_name || intake.client_email || 'intake'}`}
          placeholder="Required if flagged"
          style={{ padding: '6px 8px', borderRadius: '6px', border: '1px solid rgba(94, 82, 64, 0.3)' }}
        />
      </label>
      <button
        type="button"
        onClick={saveConflict}
        disabled={busy !== null}
        style={{
          background: 'none',
          border: 'none',
          color: '#208096',
          cursor: busy ? 'default' : 'pointer',
          fontSize: '13px',
          fontWeight: 600,
          padding: 0,
          textAlign: 'left',
        }}
      >
        {busy === 'conflict' ? 'Saving conflict check…' : 'Save conflict check'}
      </button>
      <button
        type="button"
        onClick={openMatter}
        disabled={busy !== null || Boolean(blockReason)}
        title={blockReason || 'Open this intake as a matter'}
        style={{
          background: conflictCheckAllowsMatterOpen(intake.conflict_check_status) && !blockReason ? '#208096' : '#d7ddd9',
          color: conflictCheckAllowsMatterOpen(intake.conflict_check_status) && !blockReason ? 'white' : '#627c71',
          border: 'none',
          borderRadius: '6px',
          padding: '8px 10px',
          fontSize: '13px',
          fontWeight: 700,
          cursor: busy || blockReason ? 'default' : 'pointer',
        }}
      >
        {busy === 'matter' ? 'Opening matter…' : 'Open matter'}
      </button>
      {blockReason && (
        <div style={{ fontSize: '12px', color: '#627c71' }}>{blockReason}</div>
      )}
      {error && <div style={{ fontSize: '12px', color: '#c0152f' }}>{error}</div>}
    </div>
  )
}

export default function IntakesPage() {
  const { firm } = useAuth()
  const isDemoFirm = Boolean((firm as { is_demo_firm?: boolean } | null)?.is_demo_firm)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [intakes, setIntakes] = useState<IntakeRow[]>([])

  const load = useCallback(async (options?: { quiet?: boolean }) => {
    if (!options?.quiet) setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/dashboard/intakes?scope=my')
      const body = await res.json().catch(() => null)
      if (!res.ok) throw new Error(body?.error || 'Failed to load intakes')
      setIntakes((body?.intakes || []) as IntakeRow[])
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load intakes')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const reload = useCallback(async () => {
    await load({ quiet: true })
  }, [load])

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', gap: '12px', flexWrap: 'wrap' }}>
        <div>
          <h1 style={{ marginBottom: '6px', fontSize: '32px' }}>Intake / Leads</h1>
          <p style={{ margin: 0, color: '#627c71' }}>
            Record the conflict check after the client submits, then open the matter and client from that intake.
          </p>
        </div>
        <Link
          href="/dashboard/intakes/new"
          style={{
            background: '#208096',
            color: 'white',
            padding: '12px 18px',
            borderRadius: '6px',
            textDecoration: 'none',
            fontWeight: 800,
          }}
        >
          + New intake link
        </Link>
      </div>

      {error && (
        <div style={{ background: '#fee', color: '#c0152f', padding: '12px', borderRadius: '6px', marginBottom: '16px' }}>
          {error}
        </div>
      )}

      <div style={{ background: 'white', borderRadius: '8px', border: '1px solid rgba(94, 82, 64, 0.2)', overflowX: 'auto' }}>
        {loading ? (
          <div style={{ padding: '20px', color: '#627c71' }}>Loading…</div>
        ) : intakes.length === 0 ? (
          <div style={{ padding: '24px', color: '#627c71' }}>
            No intakes yet. Create one to send a client link.
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: '#fcfcf9', borderBottom: '1px solid rgba(94, 82, 64, 0.2)' }}>
                <th style={{ padding: '14px', textAlign: 'left', fontWeight: 800 }}>Client</th>
                <th style={{ padding: '14px', textAlign: 'left', fontWeight: 800 }}>Matter</th>
                <th style={{ padding: '14px', textAlign: 'left', fontWeight: 800 }}>Status</th>
                <th style={{ padding: '14px', textAlign: 'left', fontWeight: 800 }}>Created</th>
                <th style={{ padding: '14px', textAlign: 'left', fontWeight: 800 }}></th>
              </tr>
            </thead>
            <tbody>
              {intakes.map((i) => (
                <tr key={i.id} style={{ borderBottom: '1px solid rgba(94, 82, 64, 0.12)' }}>
                  <td style={{ padding: '14px', fontWeight: 800, color: '#134252' }}>
                    {i.client_full_name || i.client_email || '—'}
                    <div style={{ color: '#627c71', fontSize: '12px', fontWeight: 600 }}>
                      {i.client_email || ''}
                    </div>
                  </td>
                  <td style={{ padding: '14px', color: '#134252' }}>
                    <div style={{ fontWeight: 800 }}>{i.matter_type || '—'}</div>
                    <div style={{ color: '#627c71', fontSize: '12px' }}>{i.property_address || ''}</div>
                  </td>
                  <td style={{ padding: '14px', color: '#627c71', fontWeight: 800 }}>{intakeStatusLabel(i.status)}</td>
                  <td style={{ padding: '14px', color: '#627c71' }}>
                    {i.created_at ? new Date(i.created_at).toLocaleDateString() : '—'}
                  </td>
                  <td style={{ padding: '14px' }}>
                    <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start', flexWrap: 'wrap' }}>
                      <SendLinkButton intakeId={i.id} clientEmail={i.client_email} isDemoFirm={isDemoFirm} />
                      <Link
                        href={`/dashboard/intakes/${i.id}/client-preview`}
                        style={{ color: '#208096', fontSize: '13px', fontWeight: 600, textDecoration: 'none' }}
                      >
                        Preview
                      </Link>
                      <IntakeMatterActions key={`${i.id}:${i.conflict_check_status}:${i.linked_matter_id}`} intake={i} onChanged={reload} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
