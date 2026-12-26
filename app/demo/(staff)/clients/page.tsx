'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useDemoStore } from '@/lib/demo/store'
import { demoMatterDisplayLabel } from '@/lib/demo/demoMatterLabel'
import AddClientDemoModal from '@/app/demo/_components/AddClientDemoModal'

export default function DemoClientsPage() {
  const { clients, matters, archivedMatters, archiveClient, archivedClients } = useDemoStore()
  const [addClientOpen, setAddClientOpen] = useState(false)
  const [createdClientName, setCreatedClientName] = useState<string | null>(null)

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '40px', gap: '12px', flexWrap: 'wrap' }}>
        <div>
          <h1 style={{ fontSize: '32px', marginBottom: '6px' }}>Clients</h1>
          <p data-testid="demo-clients-persistence-copy" style={{ margin: 0, color: '#627c71', fontSize: '12px' }}>
            Demo mode: client edits and archives stay in this browser (localStorage) after refresh. Use Reset demo data
            to restore the original fixtures.
          </p>
        </div>
        <button
          type="button"
          data-testid="demo-add-client-button"
          onClick={() => {
            setCreatedClientName(null)
            setAddClientOpen(true)
          }}
          style={{
            background: '#208096',
            color: 'white',
            padding: '12px 24px',
            borderRadius: '6px',
            border: 'none',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          + Add Client
        </button>
      </div>

      {createdClientName ? (
        <p data-testid="demo-add-client-success" role="status" style={{ margin: '0 0 16px', color: '#208096', fontSize: 13 }}>
          Added {createdClientName}. The new client stays in this browser after refresh.
        </p>
      ) : null}

      <div style={{ background: 'white', borderRadius: '8px', border: '1px solid rgba(94, 82, 64, 0.2)', overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ background: '#fcfcf9', borderBottom: '1px solid rgba(94, 82, 64, 0.2)' }}>
              <th style={{ padding: '16px', textAlign: 'left', fontWeight: 600 }}>Name</th>
              <th style={{ padding: '16px', textAlign: 'left', fontWeight: 600 }}>Email</th>
              <th style={{ padding: '16px', textAlign: 'left', fontWeight: 600 }}>Phone</th>
              <th style={{ padding: '16px', textAlign: 'left', fontWeight: 600 }}>Linked matter(s)</th>
              <th style={{ padding: '16px', textAlign: 'left', fontWeight: 600 }} />
            </tr>
          </thead>
          <tbody>
            {clients.map((client) => {
              const matterLabels = client.linked_matter_ids
                .map((id) => demoMatterDisplayLabel(id, matters, archivedMatters))
                .join(', ')
              return (
                <tr id={`client-row-${client.id}`} key={client.id} style={{ borderBottom: '1px solid rgba(94, 82, 64, 0.2)' }}>
                  <td style={{ padding: '16px', fontWeight: 700, color: '#134252' }}>{client.full_name}</td>
                  <td style={{ padding: '16px' }}>{client.email}</td>
                  <td style={{ padding: '16px' }}>{client.phone}</td>
                  <td
                    data-testid={`demo-client-linked-matters-${client.id}`}
                    style={{ padding: '16px', color: '#627c71' }}
                  >
                    {matterLabels || '—'}
                  </td>
                  <td style={{ padding: '16px' }}>
                    <button
                      type="button"
                      onClick={() => {
                        const ok = window.confirm(
                          'Archive this client? In demo mode it stays archived in this browser after refresh. Use Reset demo data to restore fixtures.'
                        )
                        if (ok) archiveClient(client.id)
                      }}
                      style={{
                        background: 'none',
                        border: '1px solid rgba(94,82,64,0.3)',
                        color: '#134252',
                        borderRadius: '6px',
                        padding: '6px 10px',
                        fontSize: '12px',
                        cursor: 'pointer',
                      }}
                    >
                      Archive
                    </button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      {archivedClients.length > 0 && (
        <p style={{ marginTop: '10px', fontSize: '12px', color: '#627c71' }}>
          {archivedClients.length} client(s) archived in this browser.{' '}
          <Link href="/demo/archive/clients" style={{ color: '#208096' }}>
            View Archive
          </Link>
        </p>
      )}

      <AddClientDemoModal
        open={addClientOpen}
        onClose={() => setAddClientOpen(false)}
        onCreated={(clientName) => setCreatedClientName(clientName)}
      />
    </div>
  )
}
