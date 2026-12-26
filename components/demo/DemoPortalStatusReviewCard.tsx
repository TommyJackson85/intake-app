'use client'

import { useEffect, useMemo, useState } from 'react'
import { useAiDraft, type PortalStatusDraft } from '@/lib/demo/ai'
import { DEMO_AI_DRAFT_DISCLOSURE, DEMO_AI_LAWYER_MUST_REVIEW } from '@/lib/demo/demoAiDisclosure'
import {
  approvePortalStatusDraft,
  getApprovedPortalStatus,
  portalStatusPayloadKey,
  readPortalStatusApprovals,
} from '@/lib/demo/demoPortalStatusReview'
import { notifyPortalStatusApprovalChanged } from '@/lib/demo/useApprovedPortalStatus'

export default function DemoPortalStatusReviewCard({
  matterId,
  payload,
  staffId,
  enabled = true,
}: {
  matterId: string
  payload: Record<string, unknown> | null
  staffId: string
  enabled?: boolean
}) {
  const { status, data, error, regenerate } = useAiDraft('portalStatus', payload, { enabled })
  const payloadKey = useMemo(() => portalStatusPayloadKey(payload), [payload])
  const [approvalTick, setApprovalTick] = useState(0)
  const approved = useMemo(() => {
    void approvalTick
    return getApprovedPortalStatus(matterId, payloadKey, readPortalStatusApprovals())
  }, [approvalTick, matterId, payloadKey])

  useEffect(() => {
    setApprovalTick((n) => n + 1)
  }, [matterId, payloadKey])

  const draft =
    status === 'success' && data && 'clientFacingSummary' in data ? (data as PortalStatusDraft) : null
  const draftMatchesApproval =
    Boolean(approved && draft) &&
    approved?.clientFacingSummary === draft?.clientFacingSummary &&
    approved?.statusLabel === draft?.statusLabel

  const approve = () => {
    if (!draft || !payloadKey || !staffId.trim()) return
    const saved = approvePortalStatusDraft({
      matterId,
      payloadKey,
      draft,
      staffId,
    })
    if (!saved) return
    notifyPortalStatusApprovalChanged()
    setApprovalTick((n) => n + 1)
  }

  return (
    <div
      data-testid="demo-portal-status-review-card"
      style={{
        border: '1px solid rgba(94,82,64,0.18)',
        borderRadius: 8,
        padding: '12px 14px',
        background: '#fbfaf6',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 8 }}>
        <div data-testid="demo-portal-status-review-label" style={{ fontSize: 12, fontWeight: 900, color: '#7c2d12' }}>
          {draftMatchesApproval ? 'Portal status approved' : 'AI draft - staff to review'}
        </div>
        <button
          type="button"
          data-testid="demo-portal-status-review-regenerate"
          onClick={regenerate}
          disabled={status === 'loading'}
          style={{
            background: 'white',
            color: '#134252',
            border: '1px solid rgba(94,82,64,0.25)',
            borderRadius: 6,
            padding: '4px 8px',
            fontSize: 12,
            fontWeight: 800,
            cursor: status === 'loading' ? 'wait' : 'pointer',
          }}
        >
          Regenerate
        </button>
      </div>
      <p style={{ margin: '0 0 8px', fontSize: 12, color: '#627c71', lineHeight: 1.45 }}>
        {draftMatchesApproval
          ? 'The client portal shows this approved wording, with a note that the firm reviewed it.'
          : 'The client portal keeps this wording as a draft until staff approve it.'}
      </p>
      {draftMatchesApproval ? null : (
        <p
          data-testid="demo-portal-status-review-disclosure"
          style={{ margin: '0 0 8px', fontSize: 12, color: '#627c71', lineHeight: 1.45 }}
        >
          {DEMO_AI_DRAFT_DISCLOSURE} {DEMO_AI_LAWYER_MUST_REVIEW}
        </p>
      )}
      {status === 'loading' || status === 'idle' ? (
        <div style={{ fontSize: 13, color: '#627c71' }}>Preparing draft…</div>
      ) : null}
      {status === 'error' ? (
        <div role="alert" style={{ fontSize: 13, color: '#9b1c1c' }}>
          {error ?? 'AI draft failed.'}
        </div>
      ) : null}
      {draft ? (
        <div data-testid="demo-portal-status-review-body" style={{ fontSize: 13, color: '#134252' }}>
          <div style={{ fontWeight: 800, marginBottom: 6 }}>{draft.statusLabel}</div>
          <p style={{ margin: '0 0 8px', lineHeight: 1.45 }}>{draft.clientFacingSummary}</p>
        </div>
      ) : null}
      <button
        type="button"
        data-testid="demo-portal-status-approve"
        onClick={approve}
        disabled={!draft || draftMatchesApproval}
        style={{
          marginTop: 4,
          background: draft && !draftMatchesApproval ? '#208096' : '#e8f5f0',
          color: draft && !draftMatchesApproval ? 'white' : '#627c71',
          border: 'none',
          borderRadius: 6,
          padding: '6px 10px',
          fontSize: 12,
          fontWeight: 800,
          cursor: draft && !draftMatchesApproval ? 'pointer' : 'default',
        }}
      >
        {draftMatchesApproval ? 'Approved for the client portal' : 'Approve for client portal'}
      </button>
    </div>
  )
}
