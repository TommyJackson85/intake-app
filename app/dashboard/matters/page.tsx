'use client'

import Link from 'next/link'
import { useAuth } from '@/lib/auth-context'
import { liveMatterStatusLabel } from '@/lib/status'
import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useEffect, useState } from 'react'

type MatterRow = {
  id: string
  created_at: string | null
  status: string | null
  matter_type: string
  property_address: string | null
  expected_closing_date: string | null
  file_id: string | null
  archived_at: string | null
  client: { id: string; full_name: string; email: string } | null
}

function MattersPageContent() {
  const { profile, loading: authLoading } = useAuth()
  const router = useRouter()
  const searchParams = useSearchParams()
  const archived = searchParams.get('scope') === 'archived'
  const [matters, setMatters] = useState<MatterRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!authLoading && !profile?.firm_id) {
      router.replace('/dashboard')
    }
  }, [authLoading, profile?.firm_id, router])

  useEffect(() => {
    if (!profile?.firm_id) return
    const load = async () => {
      setLoading(true)
      setError('')
      try {
        const res = await fetch(`/api/dashboard/matters${archived ? '?scope=archived' : ''}`)
        const body = await res.json().catch(() => null)
        if (!res.ok) throw new Error(body?.error || 'Failed to load matters')
        setMatters((body?.matters || []) as MatterRow[])
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Failed to load matters')
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [profile?.firm_id, archived])

  if (authLoading || !profile?.firm_id) {
    return <div style={{ padding: '20px', textAlign: 'center' }}>Loading...</div>
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', gap: '12px', flexWrap: 'wrap' }}>
        <div>
          <h1 style={{ marginBottom: '6px', fontSize: '32px' }}>Matters</h1>
          <p style={{ margin: 0, color: '#627c71' }}>
            {archived ? 'Archived matters for your firm.' : 'Open matters for your firm.'}
          </p>
        </div>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <Link
            href={archived ? '/dashboard/matters' : '/dashboard/matters?scope=archived'}
            style={{ color: '#208096', fontWeight: 700, textDecoration: 'none' }}
          >
            {archived ? 'Show open matters' : 'Show archived'}
          </Link>
          <Link
            href="/dashboard/matters/new"
            style={{
              background: '#208096',
              color: 'white',
              padding: '12px 18px',
              borderRadius: '6px',
              textDecoration: 'none',
              fontWeight: 800,
            }}
          >
            + New matter
          </Link>
        </div>
      </div>

      {error && (
        <div style={{ background: '#fee', color: '#c0152f', padding: '12px', borderRadius: '6px', marginBottom: '16px' }}>
          {error}
        </div>
      )}

      <div style={{ background: 'white', borderRadius: '8px', border: '1px solid rgba(94, 82, 64, 0.2)', overflowX: 'auto' }}>
        {loading ? (
          <div style={{ padding: '20px', color: '#627c71' }}>Loading…</div>
        ) : matters.length === 0 ? (
          <div style={{ padding: '24px', color: '#627c71' }}>
            {archived ? 'No archived matters.' : 'No open matters yet.'}
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: '#fcfcf9', borderBottom: '1px solid rgba(94, 82, 64, 0.2)' }}>
                <th style={{ padding: '14px', textAlign: 'left', fontWeight: 800 }}>Client</th>
                <th style={{ padding: '14px', textAlign: 'left', fontWeight: 800 }}>Matter</th>
                <th style={{ padding: '14px', textAlign: 'left', fontWeight: 800 }}>Closing</th>
                <th style={{ padding: '14px', textAlign: 'left', fontWeight: 800 }}>Status</th>
                <th style={{ padding: '14px', textAlign: 'left', fontWeight: 800 }}></th>
              </tr>
            </thead>
            <tbody>
              {matters.map((m) => (
                <tr key={m.id} style={{ borderBottom: '1px solid rgba(94, 82, 64, 0.12)' }}>
                  <td style={{ padding: '14px', fontWeight: 800, color: '#134252' }}>
                    {m.client?.full_name || '—'}
                    <div style={{ color: '#627c71', fontSize: '12px', fontWeight: 600 }}>{m.client?.email || ''}</div>
                  </td>
                  <td style={{ padding: '14px', color: '#134252' }}>
                    <div style={{ fontWeight: 800 }}>{m.file_id || m.matter_type}</div>
                    <div style={{ color: '#627c71', fontSize: '12px' }}>
                      {m.file_id ? m.matter_type : ''}
                      {m.file_id && m.property_address ? ' · ' : ''}
                      {m.property_address || ''}
                    </div>
                  </td>
                  <td style={{ padding: '14px', color: '#627c71' }}>
                    {m.expected_closing_date ? new Date(m.expected_closing_date).toLocaleDateString() : '—'}
                  </td>
                  <td style={{ padding: '14px', color: '#627c71', fontWeight: 800 }}>
                    {m.archived_at ? 'Archived' : liveMatterStatusLabel(m.status)}
                  </td>
                  <td style={{ padding: '14px' }}>
                    <div style={{ display: 'flex', gap: '12px' }}>
                      <Link
                        href={`/dashboard/matters/${m.id}`}
                        style={{ color: '#208096', fontSize: '13px', fontWeight: 600, textDecoration: 'none' }}
                      >
                        Open file
                      </Link>
                      <Link
                        href={`/dashboard/matters/${m.id}/client-preview`}
                        style={{ color: '#208096', fontSize: '13px', fontWeight: 600, textDecoration: 'none' }}
                      >
                        Preview client view
                      </Link>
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

export default function MattersPage() {
  return (
    <Suspense fallback={<div style={{ padding: '20px', textAlign: 'center' }}>Loading...</div>}>
      <MattersPageContent />
    </Suspense>
  )
}
