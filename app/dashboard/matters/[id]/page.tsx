'use client'

import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { LIVE_PROPERTY_TYPES } from '@/lib/liveMatterFile'
import { LIVE_MATTER_STATUS_VALUES, liveMatterStatusLabel } from '@/lib/status'

type MatterFile = {
  id: string
  file_id: string | null
  matter_type: string
  status: string | null
  archived_at: string | null
  property_address: string | null
  property_county: string | null
  property_type: string | null
  transaction_type: string | null
  purchase_price: number | null
  financing_type: string | null
  lender_name: string | null
  lender_email: string | null
  loan_number: string | null
  buyer_name: string | null
  buyer_email: string | null
  buyer_phone: string | null
  seller_name: string | null
  seller_email: string | null
  seller_phone: string | null
  buyer_agent: string | null
  listing_agent: string | null
  assigned_attorney: string | null
  assigned_paralegal: string | null
  expected_closing_date: string | null
  contract_date: string | null
  inspection_deadline: string | null
  financing_deadline: string | null
  title_commitment_deadline: string | null
  possession_date: string | null
  hoa_flag: boolean
  referral_source: string | null
  special_notes: string | null
  client: { id: string; full_name: string; email: string; phone: string | null } | null
}

type NoteRow = { id: string; body: string; created_at: string }
type TaskRow = { id: string; title: string; status: string; completed_at: string | null }

const fieldStyle: React.CSSProperties = {
  width: '100%',
  padding: '10px 12px',
  borderRadius: '6px',
  border: '1px solid rgba(94, 82, 64, 0.2)',
}

export default function MatterFilePage() {
  const params = useParams<{ id: string }>()
  const router = useRouter()
  const matterId = params.id
  const [matter, setMatter] = useState<MatterFile | null>(null)
  const [notes, setNotes] = useState<NoteRow[]>([])
  const [tasks, setTasks] = useState<TaskRow[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [noteBody, setNoteBody] = useState('')
  const [taskTitle, setTaskTitle] = useState('')

  const load = async () => {
    setLoading(true)
    setError('')
    try {
      const res = await fetch(`/api/dashboard/matters/${matterId}`)
      const body = await res.json().catch(() => null)
      if (!res.ok) throw new Error(body?.error || 'Failed to load matter')
      const loaded = body.matter as MatterFile
      setMatter({
        ...loaded,
        purchase_price: loaded.purchase_price == null ? null : Number(loaded.purchase_price),
        hoa_flag: Boolean(loaded.hoa_flag),
      })
      setNotes((body.notes || []) as NoteRow[])
      setTasks((body.tasks || []) as TaskRow[])
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load matter')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    // matterId is the only load key
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [matterId])

  const updateField = (field: keyof MatterFile, value: string | number | boolean | null) => {
    setMatter((current) => (current ? { ...current, [field]: value } : current))
  }

  const save = async () => {
    if (!matter || matter.archived_at) return
    setSaving(true)
    setError('')
    try {
      const res = await fetch(`/api/dashboard/matters/${matterId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          matter_type: matter.matter_type,
          status: matter.status,
          property_address: matter.property_address,
          property_county: matter.property_county,
          property_type: matter.property_type,
          transaction_type: matter.transaction_type,
          purchase_price: matter.purchase_price,
          financing_type: matter.financing_type,
          lender_name: matter.lender_name,
          lender_email: matter.lender_email,
          loan_number: matter.loan_number,
          buyer_name: matter.buyer_name,
          buyer_email: matter.buyer_email,
          buyer_phone: matter.buyer_phone,
          seller_name: matter.seller_name,
          seller_email: matter.seller_email,
          seller_phone: matter.seller_phone,
          buyer_agent: matter.buyer_agent,
          listing_agent: matter.listing_agent,
          assigned_attorney: matter.assigned_attorney,
          assigned_paralegal: matter.assigned_paralegal,
          expected_closing_date: matter.expected_closing_date,
          contract_date: matter.contract_date,
          inspection_deadline: matter.inspection_deadline,
          financing_deadline: matter.financing_deadline,
          title_commitment_deadline: matter.title_commitment_deadline,
          possession_date: matter.possession_date,
          hoa_flag: matter.hoa_flag,
          referral_source: matter.referral_source,
          special_notes: matter.special_notes,
        }),
      })
      const body = await res.json().catch(() => null)
      if (!res.ok) throw new Error(body?.error || 'Failed to save matter file')
      setMatter(body.matter as MatterFile)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to save matter file')
    } finally {
      setSaving(false)
    }
  }

  const addNote = async () => {
    setError('')
    const res = await fetch(`/api/dashboard/matters/${matterId}/notes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ body: noteBody }),
    })
    const body = await res.json().catch(() => null)
    if (!res.ok) {
      setError(body?.error || 'Failed to save note')
      return
    }
    setNoteBody('')
    setNotes((current) => [body.note as NoteRow, ...current])
  }

  const addTask = async () => {
    setError('')
    const res = await fetch(`/api/dashboard/matters/${matterId}/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: taskTitle }),
    })
    const body = await res.json().catch(() => null)
    if (!res.ok) {
      setError(body?.error || 'Failed to save task')
      return
    }
    setTaskTitle('')
    setTasks((current) => [body.task as TaskRow, ...current])
  }

  const setTaskStatus = async (taskId: string, status: string) => {
    const res = await fetch(`/api/dashboard/matters/${matterId}/tasks/${taskId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    })
    const body = await res.json().catch(() => null)
    if (!res.ok) {
      setError(body?.error || 'Failed to update task')
      return
    }
    setTasks((current) => current.map((task) => (task.id === taskId ? (body.task as TaskRow) : task)))
  }

  const archiveOrRestore = async (action: 'archive' | 'restore') => {
    const res = await fetch(`/api/dashboard/matters/${matterId}/${action}`, { method: 'POST' })
    const body = await res.json().catch(() => null)
    if (!res.ok) {
      setError(body?.error || `Failed to ${action} matter`)
      return
    }
    if (action === 'archive') router.push('/dashboard/matters')
    else await load()
  }

  if (loading) return <div style={{ color: '#627c71' }}>Loading matter file…</div>
  if (!matter) return <div style={{ color: '#c0152f' }}>{error || 'Matter not found'}</div>

  const locked = Boolean(matter.archived_at)

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap', marginBottom: '18px' }}>
        <div>
          <h1 style={{ marginBottom: '6px', fontSize: '32px' }}>{matter.file_id || 'Matter file'}</h1>
          <p style={{ margin: 0, color: '#627c71' }}>
            {matter.client?.full_name || 'Client'} · {liveMatterStatusLabel(matter.status)}
            {locked ? ' · Archived' : ''}
          </p>
        </div>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <Link href={`/dashboard/matters/${matter.id}/client-preview`} style={{ color: '#208096', fontWeight: 700, textDecoration: 'none' }}>
            Preview client view
          </Link>
          <Link href="/dashboard/matters" style={{ color: '#208096', fontWeight: 700, textDecoration: 'none' }}>
            Back to matters
          </Link>
        </div>
      </div>

      {error && <div style={{ background: '#fee', color: '#c0152f', padding: '12px', borderRadius: '6px', marginBottom: '16px' }}>{error}</div>}

      <section style={cardStyle}>
        <h2 style={headingStyle}>File</h2>
        <div style={gridStyle}>
          <Field label="Matter type" value={matter.matter_type} disabled={locked} onChange={(value) => updateField('matter_type', value)} />
          <label style={labelStyle}>
            Status
            <select disabled={locked} value={matter.status || 'open'} onChange={(e) => updateField('status', e.target.value)} style={fieldStyle}>
              {LIVE_MATTER_STATUS_VALUES.map((status) => (
                <option key={status} value={status}>{liveMatterStatusLabel(status)}</option>
              ))}
            </select>
          </label>
          <Field label="Transaction type" value={matter.transaction_type || ''} disabled={locked} onChange={(value) => updateField('transaction_type', value)} />
          <Field label="Property address" value={matter.property_address || ''} disabled={locked} onChange={(value) => updateField('property_address', value)} />
          <Field label="County" value={matter.property_county || ''} disabled={locked} onChange={(value) => updateField('property_county', value)} />
          <label style={labelStyle}>
            Property type
            <select disabled={locked} value={matter.property_type || ''} onChange={(e) => updateField('property_type', e.target.value)} style={fieldStyle}>
              <option value="">Select…</option>
              {LIVE_PROPERTY_TYPES.map((type) => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
          </label>
          <Field label="Purchase price" value={matter.purchase_price == null ? '' : String(matter.purchase_price)} disabled={locked} onChange={(value) => updateField('purchase_price', value === '' ? null : Number(value))} />
          <Field label="Financing type" value={matter.financing_type || ''} disabled={locked} onChange={(value) => updateField('financing_type', value)} />
          <Field label="Lender" value={matter.lender_name || ''} disabled={locked} onChange={(value) => updateField('lender_name', value)} />
          <Field label="Lender email" value={matter.lender_email || ''} disabled={locked} onChange={(value) => updateField('lender_email', value)} />
          <Field label="Loan number" value={matter.loan_number || ''} disabled={locked} onChange={(value) => updateField('loan_number', value)} />
          <Field label="Closing date" type="date" value={matter.expected_closing_date || ''} disabled={locked} onChange={(value) => updateField('expected_closing_date', value)} />
          <Field label="Contract date" type="date" value={matter.contract_date || ''} disabled={locked} onChange={(value) => updateField('contract_date', value)} />
          <Field label="Inspection deadline" type="date" value={matter.inspection_deadline || ''} disabled={locked} onChange={(value) => updateField('inspection_deadline', value)} />
          <Field label="Financing deadline" type="date" value={matter.financing_deadline || ''} disabled={locked} onChange={(value) => updateField('financing_deadline', value)} />
          <Field label="Title commitment deadline" type="date" value={matter.title_commitment_deadline || ''} disabled={locked} onChange={(value) => updateField('title_commitment_deadline', value)} />
          <Field label="Possession date" type="date" value={matter.possession_date || ''} disabled={locked} onChange={(value) => updateField('possession_date', value)} />
          <Field label="Referral source" value={matter.referral_source || ''} disabled={locked} onChange={(value) => updateField('referral_source', value)} />
          <label style={{ ...labelStyle, alignContent: 'end' }}>
            <span>
              <input type="checkbox" disabled={locked} checked={matter.hoa_flag} onChange={(e) => updateField('hoa_flag', e.target.checked)} /> HOA or condo association
            </span>
          </label>
        </div>
      </section>

      <section style={cardStyle}>
        <h2 style={headingStyle}>Parties and assignment</h2>
        <div style={gridStyle}>
          <Field label="Buyer name" value={matter.buyer_name || ''} disabled={locked} onChange={(value) => updateField('buyer_name', value)} />
          <Field label="Buyer email" value={matter.buyer_email || ''} disabled={locked} onChange={(value) => updateField('buyer_email', value)} />
          <Field label="Buyer phone" value={matter.buyer_phone || ''} disabled={locked} onChange={(value) => updateField('buyer_phone', value)} />
          <Field label="Seller name" value={matter.seller_name || ''} disabled={locked} onChange={(value) => updateField('seller_name', value)} />
          <Field label="Seller email" value={matter.seller_email || ''} disabled={locked} onChange={(value) => updateField('seller_email', value)} />
          <Field label="Seller phone" value={matter.seller_phone || ''} disabled={locked} onChange={(value) => updateField('seller_phone', value)} />
          <Field label="Buyer agent" value={matter.buyer_agent || ''} disabled={locked} onChange={(value) => updateField('buyer_agent', value)} />
          <Field label="Listing agent" value={matter.listing_agent || ''} disabled={locked} onChange={(value) => updateField('listing_agent', value)} />
          <Field label="Assigned attorney" value={matter.assigned_attorney || ''} disabled={locked} onChange={(value) => updateField('assigned_attorney', value)} />
          <Field label="Assigned paralegal" value={matter.assigned_paralegal || ''} disabled={locked} onChange={(value) => updateField('assigned_paralegal', value)} />
        </div>
        <label style={{ ...labelStyle, marginTop: '12px' }}>
          Special notes
          <textarea disabled={locked} value={matter.special_notes || ''} onChange={(e) => updateField('special_notes', e.target.value)} rows={4} style={fieldStyle} />
        </label>
        <div style={{ marginTop: '14px', display: 'flex', gap: '12px' }}>
          <button type="button" onClick={save} disabled={locked || saving} style={primaryButton}>
            {saving ? 'Saving…' : 'Save file'}
          </button>
          {locked ? (
            <button type="button" onClick={() => archiveOrRestore('restore')} style={secondaryButton}>Restore matter</button>
          ) : (
            <button type="button" onClick={() => archiveOrRestore('archive')} style={secondaryButton}>Archive matter</button>
          )}
        </div>
      </section>

      <section style={cardStyle}>
        <h2 style={headingStyle}>Tasks</h2>
        {!locked && (
          <div style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
            <input value={taskTitle} onChange={(e) => setTaskTitle(e.target.value)} placeholder="Order title search" aria-label="New task title" style={fieldStyle} />
            <button type="button" onClick={addTask} style={primaryButton}>Add task</button>
          </div>
        )}
        {tasks.length === 0 ? <div style={{ color: '#627c71' }}>No tasks yet.</div> : tasks.map((task) => (
          <div key={task.id} style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', padding: '8px 0', borderTop: '1px solid rgba(94, 82, 64, 0.12)' }}>
            <div style={{ fontWeight: 700, color: '#134252' }}>{task.title}</div>
            <select disabled={locked} value={task.status} onChange={(e) => setTaskStatus(task.id, e.target.value)} aria-label={`Status for ${task.title}`}>
              <option value="not_started">Not started</option>
              <option value="in_progress">In progress</option>
              <option value="completed">Completed</option>
            </select>
          </div>
        ))}
      </section>

      <section style={cardStyle}>
        <h2 style={headingStyle}>Notes</h2>
        {!locked && (
          <div style={{ display: 'grid', gap: '8px', marginBottom: '12px' }}>
            <textarea value={noteBody} onChange={(e) => setNoteBody(e.target.value)} placeholder="Add an internal note" aria-label="New matter note" rows={3} style={fieldStyle} />
            <button type="button" onClick={addNote} style={{ ...primaryButton, justifySelf: 'start' }}>Add note</button>
          </div>
        )}
        {notes.length === 0 ? <div style={{ color: '#627c71' }}>No notes yet.</div> : notes.map((note) => (
          <div key={note.id} style={{ padding: '10px 0', borderTop: '1px solid rgba(94, 82, 64, 0.12)' }}>
            <div style={{ color: '#134252' }}>{note.body}</div>
            <div style={{ color: '#627c71', fontSize: '12px' }}>{new Date(note.created_at).toLocaleString()}</div>
          </div>
        ))}
      </section>
    </div>
  )
}

function Field({
  label,
  value,
  onChange,
  disabled,
  type = 'text',
}: {
  label: string
  value: string
  onChange: (value: string) => void
  disabled: boolean
  type?: string
}) {
  return (
    <label style={labelStyle}>
      {label}
      <input type={type} value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)} style={fieldStyle} />
    </label>
  )
}

const cardStyle: React.CSSProperties = {
  background: 'white',
  border: '1px solid rgba(94, 82, 64, 0.2)',
  borderRadius: '8px',
  padding: '18px',
  marginBottom: '16px',
}

const headingStyle: React.CSSProperties = { marginTop: 0, marginBottom: '12px', fontSize: '20px' }
const gridStyle: React.CSSProperties = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }
const labelStyle: React.CSSProperties = { display: 'grid', gap: '6px', fontWeight: 700, color: '#134252', fontSize: '13px' }
const primaryButton: React.CSSProperties = { background: '#208096', color: 'white', border: 'none', borderRadius: '6px', padding: '10px 14px', fontWeight: 800 }
const secondaryButton: React.CSSProperties = { background: 'white', color: '#134252', border: '1px solid rgba(94, 82, 64, 0.3)', borderRadius: '6px', padding: '10px 14px', fontWeight: 700 }
