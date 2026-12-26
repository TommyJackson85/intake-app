'use client'

import { useParams } from 'next/navigation'
import { useEffect, useMemo, useState } from 'react'
import { demoSeedData } from '@/lib/demo/demoData'
import { buildPortalMilestoneView } from '@/lib/demo/portalMilestones'
import { buildPortalStatusMessage, buildPortalStatusPayload } from '@/lib/demo/portalStatusMessage'
import { DEMO_PORTAL_AI_REVIEWED_LABEL } from '@/lib/demo/demoAiDisclosure'
import { portalStatusPayloadKey } from '@/lib/demo/demoPortalStatusReview'
import { useApprovedPortalStatus } from '@/lib/demo/useApprovedPortalStatus'
import { buildClientDocumentRequestStatusView } from '@/lib/demo/clientDocumentRequestStatus'
import { validateClientDocumentUploadFileName } from '@/lib/demo/clientDocumentRequestUpload'
import { matchDocumentToRequest } from '@/lib/demo/documentClassification'
import { useDemoStore } from '@/lib/demo/store'
import { formatDemoClosingDate } from '@/lib/demo/demoSeedDates'
import { portalWireFraudWarningText } from '@/lib/demo/portalWireFraudWarning'

export default function ClientPortalPage() {
  const params = useParams()
  const token = typeof params.token === 'string' ? params.token : ''
  const { matters, documentRequests, documents, fulfillDemoDocumentRequest, demoFirm } = useDemoStore()
  const [fulfillRequestId, setFulfillRequestId] = useState<string | null>(null)
  const [fulfillFileName, setFulfillFileName] = useState('')
  const [fulfillError, setFulfillError] = useState<string | null>(null)
  const [fulfillNotice, setFulfillNotice] = useState<string | null>(null)

  const closeFulfillModal = () => {
    setFulfillRequestId(null)
    setFulfillFileName('')
    setFulfillError(null)
  }

  useEffect(() => {
    if (!fulfillRequestId) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeFulfillModal()
    }
    window.addEventListener('keydown', onKeyDown)
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = prevOverflow
    }
  }, [fulfillRequestId])

  useEffect(() => {
    if (!fulfillNotice) return
    const t = window.setTimeout(() => setFulfillNotice(null), 4500)
    return () => window.clearTimeout(t)
  }, [fulfillNotice])

  const matter = useMemo(
    () => matters.find((m) => m.portal_token === token) ?? null,
    [matters, token],
  )

  const documentRequestStatus = useMemo(() => {
    if (!matter) return null
    return buildClientDocumentRequestStatusView({
      matterId: matter.id,
      documentRequests,
      documents,
    })
  }, [documentRequests, documents, matter])

  const fulfillRequest = useMemo(
    () =>
      fulfillRequestId
        ? documentRequests.find((r) => r.id === fulfillRequestId) ?? null
        : null,
    [documentRequests, fulfillRequestId],
  )

  const milestoneView = useMemo(
    () => (matter ? buildPortalMilestoneView({ matter, documentRequests }) : null),
    [documentRequests, matter],
  )
  const portalStatusFallback = useMemo(
    () => (matter ? buildPortalStatusMessage(matter, documentRequests) : null),
    [documentRequests, matter],
  )
  const portalStatusPayload = useMemo(
    () => (matter ? buildPortalStatusPayload(matter, documentRequests) : null),
    [documentRequests, matter],
  )
  const statusPayloadKey = useMemo(
    () => portalStatusPayloadKey(portalStatusPayload),
    [portalStatusPayload],
  )
  const approvedPortalStatus = useApprovedPortalStatus(matter?.id ?? '', statusPayloadKey)
  const portalStatusFromAi = Boolean(approvedPortalStatus)
  const portalStatusMessage = approvedPortalStatus ?? portalStatusFallback

  if (!matter || !milestoneView || !portalStatusFallback) {
    return (
      <div style={{ minHeight: '100vh', background: '#f9fafb', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center', padding: 40 }}>
          <h1 style={{ fontSize: 24, color: '#134252', marginBottom: 8 }}>Portal not found</h1>
          <p style={{ color: '#627c71', fontSize: 14 }}>This portal link is invalid or has expired.</p>
        </div>
      </div>
    )
  }

  const nextStatus = milestoneView.nextId
  const currentLabel = milestoneView.currentLabel

  return (
    <div style={{ minHeight: '100vh', background: '#f9fafb' }}>
      {/* Header */}
      <div style={{ background: '#0f766e', color: 'white', padding: '28px 24px 24px' }}>
        <div style={{ maxWidth: 600, margin: '0 auto' }}>
          <div style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em', opacity: 0.8, marginBottom: 6 }}>
            {matter.matter_type}
          </div>
          <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700, lineHeight: 1.3 }}>
            {matter.property.address}
          </h1>
          <div style={{ marginTop: 8, fontSize: 13, opacity: 0.85 }}>
            File {matter.file_id}
          </div>
        </div>
      </div>

      {/* Content */}
      <div style={{ maxWidth: 600, margin: '0 auto', padding: 24 }}>
        <div
          data-testid="demo-portal-wire-fraud-warning"
          style={{
            background: '#fff7ed',
            border: '1px solid #fdba74',
            borderRadius: 12,
            padding: '16px 18px',
            marginBottom: 16,
            color: '#9a3412',
            fontSize: 14,
            lineHeight: 1.5,
          }}
        >
          <div style={{ fontWeight: 800, marginBottom: 6 }}>Wire-fraud warning</div>
          <p style={{ margin: 0 }}>{portalWireFraudWarningText(demoFirm.phone)}</p>
        </div>

        {/* Current status card */}
        <div style={{
          background: 'white',
          borderRadius: 12,
          boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
          padding: '20px 24px',
          marginBottom: 16,
        }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: '#627c71', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 6 }}>
            Current Status
          </div>
          <div data-testid="demo-portal-current-status" style={{ fontSize: 18, fontWeight: 700, color: '#0f766e' }}>
            {currentLabel}
          </div>
          {portalStatusMessage ? (
            <p
              data-testid="demo-portal-status-message"
              style={{ margin: '10px 0 0', fontSize: 14, color: '#134252', lineHeight: 1.5 }}
            >
              {portalStatusMessage.clientFacingSummary}
            </p>
          ) : null}
          {portalStatusFromAi ? (
            <p
              data-testid="demo-portal-status-draft-label"
              style={{ margin: '8px 0 0', fontSize: 12, color: '#627c71', lineHeight: 1.45 }}
            >
              {DEMO_PORTAL_AI_REVIEWED_LABEL}
            </p>
          ) : null}
          {milestoneView.waitingOnDocuments && (
            <div
              data-testid="demo-portal-waiting-documents"
              style={{ marginTop: 8, fontSize: 13, color: '#92400e' }}
            >
              {milestoneView.openDocumentRequestCount === 1
                ? 'Your firm is waiting on 1 requested document.'
                : `Your firm is waiting on ${milestoneView.openDocumentRequestCount} requested documents.`}
            </div>
          )}
        </div>

        {/* Expected closing date card */}
        <div style={{
          background: 'white',
          borderRadius: 12,
          boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
          padding: '20px 24px',
          marginBottom: 28,
          borderLeft: '4px solid #16a34a',
        }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: '#627c71', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 6 }}>
            Expected Closing Date
          </div>
          <div style={{ fontSize: 18, fontWeight: 700, color: '#16a34a' }}>
            {formatDemoClosingDate(matter.key_dates.closing_date, 'en-US', {
              weekday: 'long',
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            })}
          </div>
        </div>

        {/* Document request status — open + fulfilled (client-facing) */}
        {documentRequestStatus && documentRequestStatus.totalCount > 0 && (
          <div
            style={{
              background: 'white',
              borderRadius: 12,
              boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
              padding: '20px 24px',
              marginBottom: 28,
              borderLeft: '4px solid #0f766e',
            }}
          >
            <div
              style={{
                fontSize: 11,
                fontWeight: 700,
                color: '#627c71',
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
                marginBottom: 6,
              }}
            >
              Document request status
            </div>
            <div style={{ fontSize: 14, fontWeight: 700, color: '#134252', marginBottom: 6 }}>
              {documentRequestStatus.summaryLabel}
            </div>
            <div style={{ fontSize: 12, color: '#627c71', lineHeight: 1.45, marginBottom: 14 }}>
              {documentRequestStatus.disclaimer}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {documentRequestStatus.rows.map((row, idx) => (
                <div
                  key={row.id}
                  data-testid={`demo-portal-request-${row.id}`}
                  style={{
                    paddingBottom: idx < documentRequestStatus.rows.length - 1 ? 16 : 0,
                    borderBottom:
                      idx < documentRequestStatus.rows.length - 1 ? '1px solid #f3f4f6' : 'none',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 8,
                      marginBottom: 4,
                    }}
                  >
                    <div style={{ fontSize: 15, fontWeight: 700, color: '#134252' }}>{row.title}</div>
                    <span
                      style={{
                        display: 'inline-block',
                        padding: '4px 10px',
                        borderRadius: 999,
                        fontSize: 11,
                        fontWeight: 800,
                        whiteSpace: 'nowrap',
                        background: row.status === 'fulfilled' ? '#ecfdf5' : '#fff8e6',
                        color: row.status === 'fulfilled' ? '#166534' : '#b45309',
                        border:
                          row.status === 'fulfilled'
                            ? '1px solid rgba(47,133,90,0.35)'
                            : '1px solid rgba(240,180,41,0.35)',
                      }}
                    >
                      {row.statusLabel}
                    </span>
                  </div>
                  {row.description && (
                    <div style={{ fontSize: 13, color: '#627c71', marginBottom: 8, lineHeight: 1.45 }}>
                      {row.description}
                    </div>
                  )}
                  <div style={{ fontSize: 12, color: '#9ca3af', display: 'flex', flexWrap: 'wrap', gap: '8px 16px' }}>
                    <span>
                      <span style={{ color: '#627c71' }}>Category:</span> {row.category}
                    </span>
                    <span>
                      <span style={{ color: '#627c71' }}>Requested:</span>{' '}
                      {new Date(row.requestedAt).toLocaleString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                        hour: 'numeric',
                        minute: '2-digit',
                      })}
                    </span>
                    {row.fulfilledDocumentName && (
                      <span>
                        <span style={{ color: '#627c71' }}>On file:</span> {row.fulfilledDocumentName}
                      </span>
                    )}
                  </div>
                  {row.canUpload && (
                    <div style={{ marginTop: 12 }}>
                      <button
                        type="button"
                        onClick={() => {
                          setFulfillRequestId(row.id)
                          setFulfillFileName('')
                          setFulfillError(null)
                        }}
                        style={{
                          padding: '8px 14px',
                          borderRadius: 8,
                          border: 'none',
                          background: '#0f766e',
                          color: 'white',
                          fontWeight: 700,
                          fontSize: 13,
                          cursor: 'pointer',
                        }}
                      >
                        Upload document
                      </button>
                      <span style={{ marginLeft: 10, fontSize: 12, color: '#9ca3af' }}>
                        Demo: records metadata only; no real file is uploaded, stored, or downloaded.
                      </span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
        {fulfillNotice && (
          <div
            role="status"
            style={{
              background: '#ecfdf5',
              color: '#065f46',
              border: '1px solid #a7f3d0',
              borderRadius: 10,
              padding: '12px 14px',
              marginBottom: 18,
              fontSize: 13,
              fontWeight: 700,
            }}
          >
            {fulfillNotice}
          </div>
        )}

        {fulfillRequestId && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Simulate document upload"
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) closeFulfillModal()
            }}
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(0,0,0,0.45)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 18,
              zIndex: 100,
            }}
          >
            <div
              style={{
                width: '100%',
                maxWidth: 400,
                background: 'white',
                borderRadius: 12,
                boxShadow: '0 18px 40px rgba(0,0,0,0.2)',
                padding: '22px 24px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, marginBottom: 6 }}>
                <div>
                  <div style={{ fontSize: 16, fontWeight: 700, color: '#134252', marginBottom: 2 }}>Upload document</div>
                  <div style={{ fontSize: 13, color: '#627c71' }}>
                    {fulfillRequest
                      ? `For: ${fulfillRequest.title}`
                      : 'Demo only — metadata only. No real file stored.'}
                  </div>
                </div>
                <button
                  type="button"
                  aria-label="Close"
                  onClick={closeFulfillModal}
                  style={{
                    marginLeft: 'auto',
                    background: 'none',
                    border: 'none',
                    color: '#627c71',
                    cursor: 'pointer',
                    fontSize: 18,
                    fontWeight: 900,
                    lineHeight: 1,
                    padding: 0,
                  }}
                >
                  ×
                </button>
              </div>
              <div style={{ fontSize: 13, color: '#627c71', marginBottom: 16 }}>
                Enter the file name as it will appear in your closing file. Demo only — no real file is stored or
                transmitted.
              </div>
              {fulfillError && (
                <div
                  role="alert"
                  style={{
                    marginBottom: 14,
                    padding: '10px 12px',
                    borderRadius: 8,
                    background: '#fee',
                    border: '1px solid #f5c2c7',
                    color: '#842029',
                    fontSize: 13,
                    fontWeight: 700,
                  }}
                >
                  {fulfillError}
                </div>
              )}
              <label style={{ display: 'block', fontSize: 13, fontWeight: 700, color: '#134252', marginBottom: 12 }}>
                File name
                <input
                  value={fulfillFileName}
                  onChange={(e) => setFulfillFileName(e.target.value)}
                  placeholder="e.g. HUD-1 Final.pdf"
                  autoFocus
                  style={{
                    display: 'block',
                    width: '100%',
                    marginTop: 6,
                    padding: '10px 12px',
                    borderRadius: 8,
                    border: '1px solid rgba(94,82,64,0.25)',
                    fontSize: 14,
                    boxSizing: 'border-box',
                  }}
                />
              </label>
              {fulfillRequest && fulfillFileName.trim() ? (
                <div
                  data-testid="demo-upload-classification"
                  style={{
                    marginBottom: 12,
                    padding: '10px 12px',
                    borderRadius: 8,
                    background:
                      matchDocumentToRequest(fulfillFileName, fulfillRequest).status === 'match' ? '#ecfdf5' : '#fff7ed',
                    color:
                      matchDocumentToRequest(fulfillFileName, fulfillRequest).status === 'match' ? '#065f46' : '#9a3412',
                    fontSize: 13,
                    lineHeight: 1.45,
                    fontWeight: 700,
                  }}
                >
                  {matchDocumentToRequest(fulfillFileName, fulfillRequest).message}
                  {matchDocumentToRequest(fulfillFileName, fulfillRequest).status !== 'match'
                    ? ' You can still submit, and the firm will review it.'
                    : ''}
                </div>
              ) : null}
              <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 18 }}>
                <button
                  type="button"
                  onClick={closeFulfillModal}
                  style={{
                    padding: '8px 14px',
                    borderRadius: 8,
                    border: '1px solid #d1d5db',
                    background: 'white',
                    fontWeight: 600,
                    color: '#134252',
                    cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFulfillError(null)
                    const nameCheck = validateClientDocumentUploadFileName(fulfillFileName)
                    if (!nameCheck.ok) {
                      setFulfillError(nameCheck.message)
                      return
                    }
                    if (!fulfillRequestId) {
                      setFulfillError('That document request could not be found.')
                      return
                    }
                    const ok = fulfillDemoDocumentRequest({
                      portal_token: token,
                      request_id: fulfillRequestId,
                      file_name: nameCheck.fileName,
                    })
                    if (!ok) {
                      setFulfillError('Upload could not be completed. Please try again.')
                      return
                    }
                    setFulfillNotice(
                      fulfillRequest
                        ? `Submitted “${nameCheck.fileName}” for “${fulfillRequest.title}” (demo metadata only; no real file stored).`
                        : `Submitted “${nameCheck.fileName}” (demo metadata only; no real file stored).`,
                    )
                    closeFulfillModal()
                  }}
                  style={{
                    padding: '8px 14px',
                    borderRadius: 8,
                    border: 'none',
                    background: '#0f766e',
                    color: 'white',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Submit upload
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Timeline */}
        <div
          data-testid="demo-portal-progress"
          style={{
          background: 'white',
          borderRadius: 12,
          boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
          padding: '24px',
          marginBottom: 28,
        }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: '#134252', marginBottom: 20 }}>
            Transaction Progress
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
            {milestoneView.steps.map((step, idx) => {
              const status = step.id
              const isCompleted = step.completed
              const isNext = status === nextStatus
              const isLast = idx === milestoneView.steps.length - 1

              let circleStyle: React.CSSProperties
              let circleContent: string
              let labelStyle: React.CSSProperties

              if (isCompleted) {
                circleStyle = {
                  width: 28,
                  height: 28,
                  borderRadius: '50%',
                  background: '#0f766e',
                  color: 'white',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 14,
                  fontWeight: 700,
                  flexShrink: 0,
                }
                circleContent = '\u2713'
                labelStyle = { fontSize: 14, fontWeight: 600, color: '#134252' }
              } else if (isNext) {
                circleStyle = {
                  width: 28,
                  height: 28,
                  borderRadius: '50%',
                  background: 'white',
                  border: '2px solid #d97706',
                  color: '#d97706',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 14,
                  fontWeight: 700,
                  flexShrink: 0,
                }
                circleContent = '\u2192'
                labelStyle = { fontSize: 14, fontWeight: 600, color: '#d97706' }
              } else {
                circleStyle = {
                  width: 28,
                  height: 28,
                  borderRadius: '50%',
                  background: 'white',
                  border: '2px solid #d1d5db',
                  color: '#9ca3af',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 14,
                  flexShrink: 0,
                }
                circleContent = '\u25CB'
                labelStyle = { fontSize: 14, fontWeight: 500, color: '#9ca3af' }
              }

              return (
                <div key={status}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14 }}>
                    {/* Timeline connector + circle */}
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                      <div style={circleStyle}>{circleContent}</div>
                      {!isLast && (
                        <div style={{
                          width: 2,
                          height: 32,
                          background: isCompleted ? '#0f766e' : '#e5e7eb',
                        }} />
                      )}
                    </div>
                    {/* Label + meta */}
                    <div style={{ paddingTop: 3, paddingBottom: isLast ? 0 : 18 }}>
                      <div style={labelStyle} data-testid={`demo-portal-milestone-${status}`}>
                        {step.label}
                        {isNext && (
                          <span style={{
                            marginLeft: 10,
                            fontSize: 11,
                            fontWeight: 700,
                            background: '#fef3c7',
                            color: '#92400e',
                            padding: '2px 8px',
                            borderRadius: 4,
                          }}>
                            Next step
                          </span>
                        )}
                      </div>
                      {isCompleted && (step.at || step.note) && (
                        <div style={{ fontSize: 12, color: '#627c71', marginTop: 2 }}>
                          {step.at
                            ? new Date(step.at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
                            : null}
                          {step.at && step.note ? ' ' : null}
                          {step.note && <span>{step.at ? <>&mdash; {step.note}</> : step.note}</span>}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Update history */}
        {milestoneView.history.length > 0 && (
          <div
            data-testid="demo-portal-history"
            style={{
            background: 'white',
            borderRadius: 12,
            boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
            padding: '24px',
          }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: '#134252', marginBottom: 16 }}>
              Update History
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {milestoneView.history.map((step) => (
                <div key={step.id} style={{ borderBottom: '1px solid #f3f4f6', paddingBottom: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 }}>
                    <div style={{ fontSize: 14, fontWeight: 600, color: '#134252' }}>
                      {step.label}
                    </div>
                    {step.at && (
                      <div style={{ fontSize: 12, color: '#9ca3af', whiteSpace: 'nowrap' }}>
                        {new Date(step.at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                      </div>
                    )}
                  </div>
                  {step.note && (
                    <div style={{ fontSize: 13, color: '#627c71', marginTop: 4 }}>
                      {step.note}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Footer */}
        <div style={{ textAlign: 'center', marginTop: 32, paddingBottom: 40 }}>
          <div style={{ fontSize: 12, color: '#9ca3af' }}>
            Powered by LawIntake &middot; {demoSeedData.demoFirm.name}
          </div>
        </div>
      </div>
    </div>
  )
}
