'use client'

/**
 * Browser helpers for demo AI drafts (`/api/demo-ai`).
 * SSN/ITIN fields are stripped before any request leaves the client.
 */

import { useCallback, useEffect, useRef, useState } from 'react'
import {
  intakeSummaryFactsFromIntakeForm,
  intakeSummaryFactsFromMatter,
} from '@/lib/demo/intakeSummaryFacts'
import type { DemoDocumentRequest, DemoMatter } from '@/lib/demo/types'
import { recordDemoAiAuditRequest } from '@/lib/demo/demoAiAuditLog'
import {
  stripSensitiveDemoAiFields,
  type DemoAiDraftData,
  type DemoAiFeature,
  type IntakeFollowupsDraft,
  type IntakeSummaryDraft,
  type PortalStatusDraft,
} from '@/lib/demo/demoAiShared'

export type { DemoAiDraftData, DemoAiFeature, IntakeFollowupsDraft, IntakeSummaryDraft, PortalStatusDraft }

export { stripSensitiveDemoAiFields }

export type DemoAiDraftStatus = 'idle' | 'loading' | 'success' | 'error'

export type DemoAiDraftResponse = {
  ok: true
  feature: DemoAiFeature
  data: DemoAiDraftData
  source: 'mock' | 'model' | 'cache'
}

export type RequestDemoAiDraftOptions = {
  refresh?: boolean
  signal?: AbortSignal
}

function asSafePayload(payload: Record<string, unknown>): Record<string, unknown> {
  const stripped = stripSensitiveDemoAiFields(payload)
  if (stripped && typeof stripped === 'object' && !Array.isArray(stripped)) {
    return stripped as Record<string, unknown>
  }
  return {}
}

export async function requestDemoAiDraft(
  feature: DemoAiFeature,
  payload: Record<string, unknown>,
  options: RequestDemoAiDraftOptions = {},
): Promise<DemoAiDraftResponse> {
  const response = await fetch('/api/demo-ai', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      feature,
      payload: asSafePayload(payload),
      ...(options.refresh ? { refresh: true } : {}),
    }),
    signal: options.signal,
  })

  let json: unknown
  try {
    json = await response.json()
  } catch {
    throw new Error('AI draft request returned invalid JSON.')
  }

  if (!response.ok) {
    const message =
      json && typeof json === 'object' && 'message' in json && typeof (json as { message: unknown }).message === 'string'
        ? (json as { message: string }).message
        : `AI draft request failed (${response.status}).`
    throw new Error(message)
  }

  if (
    !json ||
    typeof json !== 'object' ||
    (json as { ok?: unknown }).ok !== true ||
    !('data' in json)
  ) {
    throw new Error('AI draft response was incomplete.')
  }

  const result = json as DemoAiDraftResponse
  recordDemoAiAuditRequest({
    feature,
    payload: asSafePayload(payload),
    source: result.source,
  })
  return result
}

export function buildIntakeSummaryPayloadFromMatter(
  matter: DemoMatter,
  documentRequests: readonly DemoDocumentRequest[] = [],
  fincenWorkflowEnabled = true,
): Record<string, unknown> {
  const facts = intakeSummaryFactsFromMatter(matter, documentRequests, fincenWorkflowEnabled)
  return asSafePayload({
    fileId: matter.file_id,
    status: matter.status,
    matterType: matter.matter_type,
    transactionType: matter.transactionType,
    propertyAddress: matter.property.address,
    county: matter.property.county,
    propertyType: matter.property.property_type,
    buyerName: matter.buyer.name,
    buyerEmail: matter.buyerEmail,
    buyerPhone: matter.buyerPhone,
    sellerName: matter.seller.name,
    transactionRole: 'buyer',
    purchasePrice: matter.purchasePrice,
    financingType: matter.financingType,
    assignedAttorney: matter.assignedAttorney,
    closingDate: matter.key_dates.closing_date,
    specialNotes: matter.specialNotes,
    openTasks: matter.tasks.filter((task) => task.deletedAt == null && task.status !== 'completed').map((task) => task.title),
    missingInfo: facts.missingInfo,
    flags: facts.flags,
  })
}

export type DemoIntakeSummaryFormFields = {
  clientName: string
  clientEmail: string
  clientPhone: string
  transactionRole: string
  transactionRoleOther: string
  buyerType?: string
  matterType: string
  propertyAddress: string
  propertyType: string
  county: string
  targetClosingDate: string
  notes: string
  propertyTaxEnabled?: boolean
  fincenWorkflowEnabled?: boolean
}

export function buildIntakeSummaryPayloadFromIntakeForm(values: DemoIntakeSummaryFormFields): Record<string, unknown> {
  const facts = intakeSummaryFactsFromIntakeForm({
    clientName: values.clientName,
    clientEmail: values.clientEmail,
    clientPhone: values.clientPhone,
    transactionRole: values.transactionRole,
    buyerType: values.buyerType,
    matterType: values.matterType,
    propertyAddress: values.propertyAddress,
    propertyType: values.propertyType,
    targetClosingDate: values.targetClosingDate,
    notes: values.notes,
    propertyTaxEnabled: values.propertyTaxEnabled,
    fincenWorkflowEnabled: values.fincenWorkflowEnabled,
  })
  return asSafePayload({
    clientName: values.clientName,
    clientEmail: values.clientEmail,
    clientPhone: values.clientPhone,
    transactionRole: values.transactionRole,
    transactionRoleOther: values.transactionRoleOther,
    buyerType: values.buyerType,
    matterType: values.matterType,
    propertyAddress: values.propertyAddress,
    propertyType: values.propertyType,
    county: values.county,
    targetClosingDate: values.targetClosingDate,
    notes: values.notes,
    status: 'intake',
    missingInfo: facts.missingInfo,
    flags: facts.flags,
  })
}

export type UseAiDraftResult = {
  status: DemoAiDraftStatus
  data: DemoAiDraftData | null
  error: string | null
  source: DemoAiDraftResponse['source'] | null
  regenerate: () => void
}

export function useAiDraft(
  feature: DemoAiFeature,
  payload: Record<string, unknown> | null,
  options?: { enabled?: boolean; debounceMs?: number },
): UseAiDraftResult {
  const enabled = options?.enabled ?? true
  const debounceMs = options?.debounceMs ?? 250
  const [status, setStatus] = useState<DemoAiDraftStatus>('idle')
  const [data, setData] = useState<DemoAiDraftData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [source, setSource] = useState<DemoAiDraftResponse['source'] | null>(null)
  const [refreshNonce, setRefreshNonce] = useState(0)
  const payloadKey = payload ? JSON.stringify(asSafePayload(payload)) : ''
  const abortRef = useRef<AbortController | null>(null)
  const refreshOnceRef = useRef(false)

  const regenerate = useCallback(() => {
    refreshOnceRef.current = true
    setRefreshNonce((n) => n + 1)
  }, [])

  useEffect(() => {
    if (!enabled || !payload || payloadKey === '') {
      abortRef.current?.abort()
      setStatus('idle')
      setData(null)
      setError(null)
      setSource(null)
      return
    }

    const refresh = refreshOnceRef.current
    refreshOnceRef.current = false
    const handle = window.setTimeout(() => {
      abortRef.current?.abort()
      const controller = new AbortController()
      abortRef.current = controller
      setStatus('loading')
      setError(null)

      void requestDemoAiDraft(feature, JSON.parse(payloadKey) as Record<string, unknown>, {
        refresh,
        signal: controller.signal,
      })
        .then((result) => {
          if (controller.signal.aborted) return
          setData(result.data)
          setSource(result.source)
          setStatus('success')
        })
        .catch((err: unknown) => {
          if (controller.signal.aborted) return
          if (err instanceof DOMException && err.name === 'AbortError') return
          setData(null)
          setSource(null)
          setStatus('error')
          setError(err instanceof Error ? err.message : 'AI draft failed.')
        })
    }, debounceMs)

    return () => {
      window.clearTimeout(handle)
      abortRef.current?.abort()
    }
  }, [debounceMs, enabled, feature, payload, payloadKey, refreshNonce])

  return { status, data, error, source, regenerate }
}
