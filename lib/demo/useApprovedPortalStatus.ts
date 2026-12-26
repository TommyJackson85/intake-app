'use client'

import { useCallback, useEffect, useState } from 'react'
import {
  getApprovedPortalStatus,
  readPortalStatusApprovals,
} from '@/lib/demo/demoPortalStatusReview'
import type { PortalStatusDraft } from '@/lib/demo/demoAiShared'
import { DEMO_PORTAL_STATUS_APPROVALS_STORAGE_KEY } from '@/lib/demo/demoPersistence'

export function useApprovedPortalStatus(matterId: string, payloadKey: string): PortalStatusDraft | null {
  const read = useCallback(
    () => getApprovedPortalStatus(matterId, payloadKey, readPortalStatusApprovals()),
    [matterId, payloadKey],
  )
  const [approved, setApproved] = useState<PortalStatusDraft | null>(null)

  useEffect(() => {
    setApproved(read())
    const onStorage = (event: StorageEvent) => {
      if (event.key && event.key !== DEMO_PORTAL_STATUS_APPROVALS_STORAGE_KEY) return
      setApproved(read())
    }
    window.addEventListener('storage', onStorage)
    window.addEventListener('lawintake-demo-portal-status-approved', onStorage as EventListener)
    return () => {
      window.removeEventListener('storage', onStorage)
      window.removeEventListener('lawintake-demo-portal-status-approved', onStorage as EventListener)
    }
  }, [read])

  return approved
}

export function notifyPortalStatusApprovalChanged(): void {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new Event('lawintake-demo-portal-status-approved'))
}
