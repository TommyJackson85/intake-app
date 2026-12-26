'use client'

import type { CSSProperties } from 'react'
import {
  useAiDraft,
  type DemoAiDraftData,
  type DemoAiFeature,
  type IntakeFollowupsDraft,
  type IntakeSummaryDraft,
  type PortalStatusDraft,
} from '@/lib/demo/ai'
import { DEMO_AI_DRAFT_DISCLOSURE, DEMO_AI_LAWYER_MUST_REVIEW } from '@/lib/demo/demoAiDisclosure'

const cardStyle: CSSProperties = {
  border: '1px solid rgba(94,82,64,0.18)',
  borderRadius: 8,
  padding: '12px 14px',
  background: '#fbfaf6',
}

function isIntakeSummary(data: DemoAiDraftData): data is IntakeSummaryDraft {
  return 'summary' in data && 'missingInfo' in data && 'flags' in data
}

function FactList({
  title,
  items,
  testId,
}: {
  title: string
  items: string[]
  testId: string
}) {
  return (
    <div data-testid={testId}>
      <div style={{ fontWeight: 800, fontSize: 12, color: '#627c71', marginBottom: 4 }}>{title}</div>
      {items.length > 0 ? (
        <ul style={{ margin: 0, paddingLeft: 18 }}>
          {items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      ) : (
        <div style={{ color: '#627c71' }}>None noted.</div>
      )}
    </div>
  )
}

function isPortalStatus(data: DemoAiDraftData): data is PortalStatusDraft {
  return 'statusLabel' in data && 'clientFacingSummary' in data
}

function isIntakeFollowups(data: DemoAiDraftData): data is IntakeFollowupsDraft {
  return 'followups' in data
}

function DraftBody({ data }: { data: DemoAiDraftData }) {
  if (isIntakeSummary(data)) {
    return (
      <div data-testid="demo-ai-draft-body" style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13, color: '#134252' }}>
        <p data-testid="demo-ai-intake-summary" style={{ margin: 0, lineHeight: 1.45 }}>{data.summary}</p>
        <FactList title="Missing info" items={data.missingInfo} testId="demo-ai-missing-info" />
        <FactList title="Flags" items={data.flags} testId="demo-ai-flags" />
      </div>
    )
  }

  if (isPortalStatus(data)) {
    return (
      <div data-testid="demo-ai-draft-body" style={{ fontSize: 13, color: '#134252' }}>
        <div style={{ fontWeight: 800, marginBottom: 6 }}>{data.statusLabel}</div>
        <p style={{ margin: '0 0 8px', lineHeight: 1.45 }}>{data.clientFacingSummary}</p>
        <ul style={{ margin: 0, paddingLeft: 18 }}>
          {data.pendingItems.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>
    )
  }

  if (isIntakeFollowups(data)) {
    return (
      <ul data-testid="demo-ai-draft-body" style={{ margin: 0, paddingLeft: 18, fontSize: 13, color: '#134252' }}>
        {data.followups.map((item) => (
          <li key={item.question} style={{ marginBottom: 6 }}>
            <strong>{item.question}</strong> {item.reason}
          </li>
        ))}
      </ul>
    )
  }

  return null
}

export default function DemoAiDraftCard({
  feature,
  payload,
  enabled = true,
}: {
  feature: DemoAiFeature
  payload: Record<string, unknown> | null
  enabled?: boolean
}) {
  const { status, data, error, regenerate } = useAiDraft(feature, payload, { enabled })

  return (
    <div data-testid="demo-ai-draft-card" style={cardStyle}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 8 }}>
        <div data-testid="demo-ai-draft-label" style={{ fontSize: 12, fontWeight: 900, color: '#7c2d12' }}>
          AI draft - staff to review
        </div>
        <button
          type="button"
          data-testid="demo-ai-draft-regenerate"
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
      <p
        data-testid="demo-ai-draft-disclosure"
        style={{ margin: '0 0 8px', fontSize: 12, color: '#627c71', lineHeight: 1.45 }}
      >
        {DEMO_AI_DRAFT_DISCLOSURE} {DEMO_AI_LAWYER_MUST_REVIEW}
      </p>
      {status === 'loading' || status === 'idle' ? (
        <div style={{ fontSize: 13, color: '#627c71' }}>Preparing draft…</div>
      ) : null}
      {status === 'error' ? (
        <div role="alert" style={{ fontSize: 13, color: '#9b1c1c' }}>
          {error ?? 'AI draft failed.'}
        </div>
      ) : null}
      {status === 'success' && data ? <DraftBody data={data} /> : null}
    </div>
  )
}
