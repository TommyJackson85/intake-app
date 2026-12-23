'use client'

import Link from 'next/link'
import { Fragment, type CSSProperties, type ReactNode } from 'react'
import { intakeConflictCheckAllowsWorkflow } from '@/lib/demo/conflictCheckReview'
import { effectiveIntakeSnapshot } from '@/lib/demo/demoIntakeFlow'
import type { DemoConflictCheckStatus, DemoIntakeLead } from '@/lib/demo/types'
import StaffIntakeFollowUpAnswers from '@/app/demo/_components/StaffIntakeFollowUpAnswers'
import { listStaffIntakeFollowUpAnswers } from '@/lib/demo/intakeFollowups'

const truncateStyle: CSSProperties = {
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
  maxWidth: '100%',
}

const cellStyle: CSSProperties = {
  padding: '12px 10px',
  verticalAlign: 'top',
  overflow: 'hidden',
}

function resolveIntakeUrl(lead: DemoIntakeLead, origin: string) {
  if (lead.intakeUrl) return lead.intakeUrl
  if (origin) return `${origin}/demo/intake/${lead.token}`
  return `/demo/intake/${lead.token}`
}

function Truncate({ children, title }: { children: ReactNode; title?: string }) {
  return (
    <div title={title} style={truncateStyle}>
      {children}
    </div>
  )
}

function ConflictCheckCell({
  lead,
  onRunCheck,
}: {
  lead: DemoIntakeLead
  onRunCheck: (lead: DemoIntakeLead) => void
}) {
  const ccs: DemoConflictCheckStatus = lead.conflict_check_status ?? 'pending'
  if (ccs === 'pending') {
    return (
      <button
        type="button"
        onClick={() => onRunCheck(lead)}
        style={{
          padding: '6px 10px',
          borderRadius: 6,
          border: '1px solid #b45309',
          background: '#fff8e6',
          color: '#b45309',
          fontWeight: 800,
          fontSize: 12,
          cursor: 'pointer',
        }}
      >
        Run Conflict Check
      </button>
    )
  }
  if (ccs === 'clear') {
    return (
      <span style={{ display: 'inline-block', padding: '4px 10px', borderRadius: 4, background: '#e8f5f0', color: '#2f855a', fontWeight: 800, fontSize: 12 }}>
        &#10003; Clear
      </span>
    )
  }
  if (ccs === 'flagged') {
    return (
      <span style={{ display: 'inline-block', padding: '4px 10px', borderRadius: 4, background: '#fee', color: '#c0152f', fontWeight: 800, fontSize: 12 }}>
        &#9888; Conflict Found
      </span>
    )
  }
  return (
    <span style={{ display: 'inline-block', padding: '4px 10px', borderRadius: 4, background: '#f5f5f5', color: '#627c71', fontWeight: 800, fontSize: 12 }}>
      Confirmed Clear
    </span>
  )
}

function WorkflowCell({
  lead,
  clientBusy,
  onOpenMatter,
  onCreateClient,
}: {
  lead: DemoIntakeLead
  clientBusy: boolean
  onOpenMatter: (lead: DemoIntakeLead) => void
  onCreateClient: (lead: DemoIntakeLead) => void
}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, minWidth: 0 }}>
      {lead.linkedMatterFileId ? (
        <span style={{ fontWeight: 800, color: '#208096' }}>
          Matter:{' '}
          <Link href="/demo/matters" style={{ color: '#208096' }}>
            {lead.linkedMatterFileId}
          </Link>
        </span>
      ) : (
        (() => {
          const canOpen = intakeConflictCheckAllowsWorkflow(lead.conflict_check_status)
          return (
            <div>
              <button
                type="button"
                disabled={!canOpen}
                onClick={() => onOpenMatter(lead)}
                style={{
                  padding: '6px 10px',
                  borderRadius: 6,
                  border: canOpen ? '1px solid #134252' : '1px solid rgba(94,82,64,0.2)',
                  background: canOpen ? 'white' : '#f5f5f5',
                  color: canOpen ? '#134252' : '#999',
                  fontWeight: 800,
                  fontSize: 12,
                  cursor: canOpen ? 'pointer' : 'not-allowed',
                  textAlign: 'left',
                }}
                title={canOpen ? 'Open this intake as a new matter' : 'Complete conflict check first'}
              >
                Open as matter
              </button>
              {!canOpen && (
                <div style={{ fontSize: 10, color: '#b45309', marginTop: 3 }}>Complete conflict check first</div>
              )}
            </div>
          )
        })()
      )}
      {lead.linkedClientId ? (
        <span style={{ fontWeight: 800, color: '#208096' }}>
          Client:{' '}
          <Link href={`/demo/clients#client-row-${lead.linkedClientId}`} style={{ color: '#208096' }}>
            View record
          </Link>
        </span>
      ) : (
        (() => {
          const canCreate = intakeConflictCheckAllowsWorkflow(lead.conflict_check_status)
          const disabled = clientBusy || !canCreate
          return (
            <div>
              <button
                type="button"
                disabled={disabled}
                onClick={() => onCreateClient(lead)}
                style={{
                  padding: '6px 10px',
                  borderRadius: 6,
                  border: canCreate ? '1px solid #208096' : '1px solid rgba(94,82,64,0.2)',
                  background: canCreate ? 'white' : '#f5f5f5',
                  color: canCreate ? '#208096' : '#999',
                  fontWeight: 800,
                  fontSize: 12,
                  cursor: disabled ? 'not-allowed' : 'pointer',
                  opacity: clientBusy ? 0.65 : 1,
                  textAlign: 'left',
                }}
                title={canCreate ? 'Create a client record from this intake' : 'Complete conflict check first'}
              >
                {clientBusy ? 'Creating…' : 'Create client record'}
              </button>
              {!canCreate && (
                <div style={{ fontSize: 10, color: '#b45309', marginTop: 3 }}>Complete conflict check first</div>
              )}
            </div>
          )
        })()
      )}
    </div>
  )
}

function IntakeLinkBlock({ lead, origin }: { lead: DemoIntakeLead; origin: string }) {
  const fullUrl = resolveIntakeUrl(lead, origin)
  return (
    <div style={{ minWidth: 0 }}>
      <a
        href={fullUrl}
        target="_blank"
        rel="noopener noreferrer"
        title={fullUrl}
        data-testid={`demo-intake-link-${lead.token}`}
        style={{
          display: 'block',
          color: '#208096',
          fontWeight: 800,
          fontSize: 12,
          ...truncateStyle,
        }}
      >
        {fullUrl}
      </a>
      <div style={{ marginTop: 8, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        <button
          type="button"
          onClick={() => {
            void navigator.clipboard.writeText(fullUrl)
          }}
          style={{
            fontSize: 11,
            fontWeight: 800,
            padding: '4px 8px',
            borderRadius: 6,
            border: '1px solid rgba(94,82,64,0.25)',
            background: 'white',
            color: '#134252',
            cursor: 'pointer',
          }}
        >
          Copy link
        </button>
        <Link
          href={`/demo/intake/${lead.token}`}
          target="_blank"
          rel="noopener noreferrer"
          style={{ fontSize: 11, color: '#208096', fontWeight: 800, alignSelf: 'center' }}
        >
          Open form
        </Link>
      </div>
    </div>
  )
}

function PreviewBlock({ lead }: { lead: DemoIntakeLead }) {
  const intake = effectiveIntakeSnapshot(lead)
  const role =
    intake.transactionRole === 'other' ? intake.transactionRoleOther?.trim() || 'Other' : intake.transactionRole
  return (
    <div style={{ minWidth: 0 }}>
      <Truncate title={intake.clientName || undefined}>
        <span style={{ fontWeight: 800 }}>{intake.clientName || '—'}</span>
      </Truncate>
      <Truncate title={intake.matterType}>
        <span style={{ color: '#627c71', fontSize: 12 }}>{intake.matterType}</span>
      </Truncate>
      <Truncate title={intake.propertyAddress || undefined}>
        <span style={{ color: '#627c71', fontSize: 12 }}>{intake.propertyAddress || '—'}</span>
      </Truncate>
      <div style={{ color: '#627c71', fontSize: 12 }}>Role: {role}</div>
    </div>
  )
}

function SubmittedBlock({ lead }: { lead: DemoIntakeLead }) {
  if (!lead.submittedIntake) return <span style={{ color: '#999' }}>—</span>
  return (
    <div style={{ minWidth: 0, color: '#627c71', fontSize: 13 }}>
      <Truncate title={lead.submittedIntake.clientName}>
        <span style={{ fontWeight: 800, color: '#134252' }}>{lead.submittedIntake.clientName}</span>
      </Truncate>
      <Truncate title={lead.submittedIntake.clientEmail}>{lead.submittedIntake.clientEmail}</Truncate>
      {lead.clientSubmittedAt ? (
        <div style={{ fontSize: 11, marginTop: 4 }}>{new Date(lead.clientSubmittedAt).toLocaleString()}</div>
      ) : null}
    </div>
  )
}

function DeliveryLabel({ lead }: { lead: DemoIntakeLead }) {
  if (lead.demoDelivery === 'email_sent') return <span style={{ color: '#208096' }}>Emailed (demo)</span>
  if (lead.demoDelivery === 'link_saved') return <span>Link saved</span>
  return <span style={{ color: '#999' }}>—</span>
}

export default function DemoIntakesList({
  leads,
  origin,
  clientBusyLeadId,
  onRunCheck,
  onOpenMatter,
  onCreateClient,
}: {
  leads: DemoIntakeLead[]
  origin: string
  clientBusyLeadId: string | null
  onRunCheck: (lead: DemoIntakeLead) => void
  onOpenMatter: (lead: DemoIntakeLead) => void
  onCreateClient: (lead: DemoIntakeLead) => void
}) {
  if (leads.length === 0) {
    return (
      <div
        data-testid="demo-intakes-empty"
        style={{
          background: 'white',
          borderRadius: 8,
          border: '1px solid rgba(94,82,64,0.2)',
          padding: 24,
          color: '#627c71',
          textAlign: 'center',
        }}
      >
        No intake leads yet. Use &quot;+ New intake link&quot; then <strong>Generate intake link and save (Demo)</strong> or{' '}
        <strong>Send and save (Demo)</strong>.
      </div>
    )
  }

  return (
    <>
      <div
        className="hidden lg:block"
        data-testid="demo-intakes-table"
        style={{
          background: 'white',
          borderRadius: 8,
          border: '1px solid rgba(94,82,64,0.2)',
          overflowX: 'auto',
        }}
      >
        <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 1272, tableLayout: 'fixed' }}>
          <colgroup>
            <col style={{ width: 118 }} />
            <col style={{ width: 118 }} />
            <col style={{ width: 140 }} />
            <col style={{ width: 146 }} />
            <col style={{ width: 146 }} />
            <col style={{ width: 124 }} />
            <col style={{ width: 148 }} />
            <col style={{ width: 96 }} />
            <col style={{ width: 128 }} />
            <col style={{ width: 108 }} />
          </colgroup>
          <thead>
            <tr style={{ background: '#fcfcf9', borderBottom: '1px solid rgba(94,82,64,0.2)' }}>
              {['Created', 'File', 'Email recipient', 'Intake (preview)', 'Intake link', 'Conflict check', 'Workflow', 'Demo action', 'Status', 'Client submitted'].map(
                (label) => (
                  <th
                    key={label}
                    style={{
                      padding: '12px 10px',
                      textAlign: 'left',
                      fontWeight: 800,
                      whiteSpace: 'normal',
                      lineHeight: 1.25,
                      overflow: 'hidden',
                    }}
                  >
                    {label}
                  </th>
                ),
              )}
            </tr>
          </thead>
          <tbody>
            {leads.map((lead) => {
              const clientBusy = clientBusyLeadId === lead.id
              const followUpAnswers = listStaffIntakeFollowUpAnswers(lead.submittedIntake)
              return (
                <Fragment key={lead.id}>
                <tr data-testid={`demo-intake-row-${lead.token}`} style={{ borderBottom: followUpAnswers.length > 0 ? undefined : '1px solid rgba(94,82,64,0.12)' }}>
                  <td style={{ ...cellStyle, color: '#627c71', fontSize: 13 }}>
                    <Truncate title={new Date(lead.createdAt).toLocaleString()}>{new Date(lead.createdAt).toLocaleString()}</Truncate>
                  </td>
                  <td style={{ ...cellStyle, fontWeight: 800, color: '#134252', whiteSpace: 'nowrap' }}>
                    {lead.fileReference}
                  </td>
                  <td style={cellStyle}>
                    <Truncate title={lead.emailRecipientName || undefined}>
                      <span style={{ fontWeight: 800, color: '#134252' }}>{lead.emailRecipientName || '—'}</span>
                    </Truncate>
                    <Truncate title={lead.emailRecipientEmail || undefined}>
                      <span style={{ color: '#627c71', fontSize: 12, fontWeight: 600 }}>{lead.emailRecipientEmail || '—'}</span>
                    </Truncate>
                  </td>
                  <td style={{ ...cellStyle, color: '#134252' }}>
                    <PreviewBlock lead={lead} />
                  </td>
                  <td style={cellStyle}>
                    <IntakeLinkBlock lead={lead} origin={origin} />
                  </td>
                  <td style={{ ...cellStyle, overflow: 'visible', fontSize: 12 }}>
                    <ConflictCheckCell lead={lead} onRunCheck={onRunCheck} />
                  </td>
                  <td style={{ ...cellStyle, overflow: 'visible', fontSize: 12 }}>
                    <WorkflowCell
                      lead={lead}
                      clientBusy={clientBusy}
                      onOpenMatter={onOpenMatter}
                      onCreateClient={onCreateClient}
                    />
                  </td>
                  <td style={{ ...cellStyle, fontSize: 12, color: '#627c71', fontWeight: 700 }}>
                    <DeliveryLabel lead={lead} />
                  </td>
                  <td
                    style={{
                      padding: '12px 10px',
                      verticalAlign: 'top',
                      fontWeight: 800,
                      color: lead.status === 'submitted' ? '#208096' : '#b45309',
                    }}
                  >
                    {lead.status === 'submitted' ? 'Submitted' : 'Pending client'}
                  </td>
                  <td style={cellStyle}>
                    <SubmittedBlock lead={lead} />
                  </td>
                </tr>
                {followUpAnswers.length > 0 ? (
                  <tr data-testid={`demo-intake-followup-row-${lead.token}`}>
                    <td colSpan={10} style={{ padding: '0 10px 12px', borderBottom: '1px solid rgba(94,82,64,0.12)' }}>
                      <StaffIntakeFollowUpAnswers snapshot={lead.submittedIntake} token={lead.token} />
                    </td>
                  </tr>
                ) : null}
                </Fragment>
              )
            })}
          </tbody>
        </table>
      </div>

      <div className="flex flex-col gap-3 lg:hidden" data-testid="demo-intakes-cards">
        {leads.map((lead) => {
          const clientBusy = clientBusyLeadId === lead.id
          return (
            <article
              key={lead.id}
              data-testid={`demo-intake-card-${lead.token}`}
              style={{
                background: 'white',
                borderRadius: 8,
                border: '1px solid rgba(94,82,64,0.2)',
                padding: 14,
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
                minWidth: 0,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'flex-start' }}>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 900, color: '#134252' }}>{lead.fileReference}</div>
                  <div style={{ color: '#627c71', fontSize: 12 }}>{new Date(lead.createdAt).toLocaleString()}</div>
                </div>
                <div style={{ fontWeight: 800, color: lead.status === 'submitted' ? '#208096' : '#b45309', whiteSpace: 'nowrap' }}>
                  {lead.status === 'submitted' ? 'Submitted' : 'Pending client'}
                </div>
              </div>
              <PreviewBlock lead={lead} />
              <div>
                <div style={{ fontSize: 11, color: '#627c71', fontWeight: 800, marginBottom: 4 }}>Email recipient</div>
                <Truncate title={lead.emailRecipientName || undefined}>{lead.emailRecipientName || '—'}</Truncate>
                <Truncate title={lead.emailRecipientEmail || undefined}>
                  <span style={{ color: '#627c71', fontSize: 12 }}>{lead.emailRecipientEmail || '—'}</span>
                </Truncate>
              </div>
              <div>
                <div style={{ fontSize: 11, color: '#627c71', fontWeight: 800, marginBottom: 4 }}>Intake link</div>
                <IntakeLinkBlock lead={lead} origin={origin} />
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                <ConflictCheckCell lead={lead} onRunCheck={onRunCheck} />
                <span style={{ fontSize: 12, color: '#627c71', fontWeight: 700 }}>
                  <DeliveryLabel lead={lead} />
                </span>
              </div>
              <WorkflowCell
                lead={lead}
                clientBusy={clientBusy}
                onOpenMatter={onOpenMatter}
                onCreateClient={onCreateClient}
              />
              <div>
                <div style={{ fontSize: 11, color: '#627c71', fontWeight: 800, marginBottom: 4 }}>Client submitted</div>
                <SubmittedBlock lead={lead} />
                <StaffIntakeFollowUpAnswers snapshot={lead.submittedIntake} token={lead.token} />
              </div>
            </article>
          )
        })}
      </div>
    </>
  )
}
