'use client'

/**
 * Demo operational layer: React context, mutations, and localStorage persistence for demo data.
 * Conceptual domain map and drift notes: `lib/domain/system-contract.ts`.
 * Persistence keys and serialized shapes are stable API for existing user sessions — change only with migration.
 */

import React, { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { demoSeedData } from '@/lib/demo/demoData'
import { DEMO_MATTERS } from '@/lib/demo/demoMatters'
import { localYmd, refreshStaleSeedDates } from '@/lib/demo/demoSeedDates'
import { mergeStoredIntakeLeadsWithSeed, upsertIntakeLeadByToken } from '@/lib/demo/demoIntakeFlow'
import { refreshLegacyDemoFirmName } from '@/lib/demo/demoFirmIdentity'
import {
  defaultContractFormVersionForNewMatter,
  isContractFormVersion,
} from '@/lib/demo/contractFormVersion'
import { isRecordDate, staffInitials } from '@/lib/demo/payoffMortgageRecords'
import { notifyDemoFincenFirmSettingsChanged } from '@/lib/demo/demoFincenFirmSettings'
import { demoClientIntakeIsValid } from '@/lib/demo/demoIntakeValidation'
import { fincenCertRecipientEmailError, normalizeSandboxTin } from '@/lib/demo/fincenCertSandbox'
import type {
  DemoFinCEN,
  DemoFinCENCertRequest,
  DemoCalendarEvent,
  DemoClient,
  DemoDocument,
  DemoDocumentRequest,
  FinCENBeneficialOwner,
  FinCENPropertyInfo,
  FinCENReportStatus,
  FinCENReportingParty,
  DemoIntakeDemoDelivery,
  DemoIntakeLead,
  DemoIntakeSnapshot,
  DemoMatter,
  DemoPartyType,
  DemoPropertyTaxIssueKind,
  DemoPropertyTaxIssueStatus,
  DemoSeedData,
  DemoTaskStatus,
  DemoCondoDiligence,
  DemoCondoDiligenceDocStatus,
  DemoCondoDiligenceFinding,
  DemoCondoDiligenceMatterStatus,
  DemoCondoDiligenceRequiredDocument,
  DemoMatterReviewTask,
  DemoMatterReviewTaskStatus,
  DemoCondoDiligenceActivity,
  DemoPostClosingUndertakingsReview,
} from '@/lib/demo/types'
import { matterStage } from '@/lib/status'
import { findExistingDemoClient } from '@/lib/demo/demoIntakeFlow'
import {
  appendDemoDocumentIfValid,
  mergeStoredDocumentsWithSeed,
  type AddDemoDocumentInput,
} from '@/lib/demo/demoDocument'
import {
  appendDemoDocumentRequestIfValid,
  mergeStoredDocumentRequestsWithSeed,
  withCoercedDocumentRequestStatus,
  type AddDemoDocumentRequestInput,
} from '@/lib/demo/demoDocumentRequest'
import {
  createStaffClientDocumentRequest,
  type ClientDocumentRequestDraft,
} from '@/lib/demo/staffCreateClientDocumentRequest'
import {
  applyClientDocumentRequestEdit,
  type ClientDocumentRequestEditDraft,
} from '@/lib/demo/staffEditClientDocumentRequest'
import {
  applyCancelClientDocumentRequest,
  type ClientDocumentRequestCancelDraft,
} from '@/lib/demo/staffCancelClientDocumentRequest'
import {
  applyReactivateClientDocumentRequest,
  type ClientDocumentRequestReactivationDraft,
} from '@/lib/demo/staffReactivateClientDocumentRequest'
import { tryLinkClientUploadToDocumentRequest } from '@/lib/demo/staffClientUploadRequestLinkRepair'
import { recordDocumentRequestReceiptReview } from '@/lib/demo/staffDocumentRequestReceiptReview'
import {
  clearDocumentRequestNeedsFollowUp,
  markDocumentRequestNeedsFollowUp,
} from '@/lib/demo/staffDocumentRequestFollowUp'
import { attemptClientDocumentRequestUpload } from '@/lib/demo/clientDocumentRequestUpload'
import {
  buildDefaultCondoDiligence,
  deriveCondoDiligenceMatterStatusFromChecklist,
  isCondoDiligenceEligible,
  normalizeCondoAssociationFinancialReview,
  normalizeCondoAssociationRecordsGovernanceReview,
  normalizeCondoDisclosurePackageReview,
  normalizeCondoEstoppelReview,
  normalizeCondoQuestionnaireLenderReview,
  normalizeCondoSirsMilestoneReview,
  normalizeCondoUnitClosingDependenciesReview,
  parseCondoDiligenceFindingLinkedReviewTaskIds,
  parseDemoCondoAssociationFinancialReview,
  parseDemoCondoAssociationRecordsGovernanceReview,
  parseDemoCondoDisclosurePackageReview,
  parseDemoCondoEstoppelReview,
  parseDemoCondoQuestionnaireLenderReview,
  parseDemoCondoSirsMilestoneReview,
  parseDemoCondoUnitClosingDependenciesReview,
  parseDemoCondoLawyerReviewCheckpoint,
  normalizeCondoLawyerReviewCheckpoint,
} from '@/lib/demo/condoDiligence'
import {
  buildDefaultPostClosingUndertakingsReview,
  normalizePostClosingUndertakingsReview,
} from '@/lib/demo/postClosingUndertakings'
import {
  appendDemoMatterReviewTaskIfValid,
  listCondoDiligenceSummaryReviewTasks,
  parseStoredDemoMatterReviewTasks,
  patchDemoMatterReviewTaskStatus,
  patchDemoMatterReviewTasksStatus,
  type AddDemoMatterReviewTaskInput,
} from '@/lib/demo/demoMatterReviewTask'
import {
  appendCondoDiligenceActivitiesForBulkStatusTransition,
  appendCondoDiligenceActivityIfValid,
  buildCondoDiligenceActivityForStatusTransition,
  buildCondoDiligenceActivityForTaskCreated,
  parseStoredDemoCondoDiligenceActivities,
} from '@/lib/demo/demoCondoDiligenceActivity'
import { notifyDemoAiConsentNoticeChanged } from '@/lib/demo/demoAiConsentNotice'
import { notifyDemoAiAuditLogChanged } from '@/lib/demo/demoAiAuditLog'
import {
  DEMO_CALENDAR_EVENTS_STORAGE_KEY,
  DEMO_CLIENTS_STORAGE_KEY,
  DEMO_CONDO_DILIGENCE_ACTIVITIES_STORAGE_KEY,
  DEMO_CONDO_DILIGENCE_STORAGE_KEY,
  DEMO_DOCUMENT_REQUESTS_STORAGE_KEY,
  DEMO_DOCUMENTS_STORAGE_KEY,
  DEMO_FINCEN_CERT_STORAGE_KEY,
  DEMO_INTAKE_LEADS_STORAGE_KEY,
  DEMO_MATTER_REVIEW_TASKS_STORAGE_KEY,
  DEMO_MATTERS_STORAGE_KEY,
  DEMO_POST_CLOSING_UNDERTAKINGS_STORAGE_KEY,
  clearAllDemoPersistedState,
  readDemoPersistedData,
  safeLocalStorageGet,
  safeSessionStorageGet,
  safeSessionStorageSet,
  serializeDemoPersistedData,
  validateDemoCalendarEventsStoredArray,
  validateDemoClientsStoredArray,
  validateDemoMattersStoredArray,
  validateFinCENCertRequestsArray,
  validateIdArray,
  validateIntakeLeadsArray,
  validateObjectMap,
  writeDemoPersistedData,
} from '@/lib/demo/demoPersistence'
import {
  isPropertyTaxIssueStatus,
  normalizePropertyTaxIssue,
  patchPropertyTaxAssessmentBranch,
  patchPropertyTaxDelinquentBranch,
  patchPropertyTaxOwnershipBranch,
  propertyTaxTaxYearError,
} from '@/lib/demo/propertyTaxIssue'
import {
  buildCalendarEventsForNewMatter,
  mergeStoredCalendarEventsWithSeed,
  mergeStoredClientsWithSeed,
  reconcileDemoCalendarEventsWithMatters,
  reconcileDemoClientsWithMatters,
  reconcileIntakeLeadsLinkedClients,
} from '@/lib/demo/demoClientsCalendar'

type DemoContextType = {
  demoFirm: DemoSeedData['demoFirm']
  staff: DemoSeedData['staff']
  matters: DemoMatter[]
  clients: DemoClient[]
  calendarEvents: DemoCalendarEvent[]
  documents: DemoDocument[]
  documentRequests: DemoDocumentRequest[]
  matterReviewTasks: DemoMatterReviewTask[]
  condoDiligenceActivities: DemoCondoDiligenceActivity[]
  intakeLeads: DemoIntakeLead[]
  archivedMatters: DemoMatter[]
  archivedClients: DemoClient[]
  recentlyDeletedMatters: DemoMatter[]
  recentlyDeletedClients: DemoClient[]
  getMatterById: (matterId: string) => DemoMatter | undefined
  getArchivedMatterById: (matterId: string) => DemoMatter | undefined
  updateMatterStatus: (matterId: string, status: DemoMatter['status']) => void
  /**
   * Staff-only internal property-tax kind status (demo).
   * Operational hand-off flag — not a legal referral or filing determination.
   */
  updateMatterPropertyTaxKindStatus: (
    matterId: string,
    kind: DemoPropertyTaxIssueKind,
    status: DemoPropertyTaxIssueStatus,
  ) => boolean
  recordWireInstructionPhoneVerification: (matterId: string, staffId: string) => void
  setSellerOccupancy: (matterId: string, occupancy: DemoMatter['sellerOccupancy']) => void
  recordSellerIdentityCheck: (matterId: string, staffId: string) => void
  recordPayoffSent: (matterId: string, staffId: string, date: string) => void
  recordMortgageRecorded: (matterId: string, staffId: string, date: string) => void
  setContractFormVersion: (matterId: string, version: DemoMatter['contractFormVersion']) => void
  toggleTaskComplete: (matterId: string, taskId: string) => void
  updateTaskStatus: (matterId: string, taskId: string, status: DemoTaskStatus) => void
  addTimelineNote: (matterId: string, note: string) => void
  archiveMatter: (matterId: string) => void
  archiveClient: (clientId: string) => void
  restoreMatter: (matterId: string) => void
  restoreClient: (clientId: string) => void
  permanentlyDeleteMatter: (matterId: string) => void
  permanentlyDeleteClient: (clientId: string) => void
  createDemoMatter: (input: CreateDemoMatterInput) => void
  addDemoDocument: (input: AddDemoDocumentInput) => void
  addDemoDocumentRequest: (input: AddDemoDocumentRequestInput) => void
  /** Staff: create a client-visible ordinary document request (portal Awaiting upload). */
  createClientDocumentRequest: (input: ClientDocumentRequestDraft) => boolean
  /** Staff: edit client-facing fields on an open request before upload. */
  editClientDocumentRequest: (input: ClientDocumentRequestEditDraft) => boolean
  /** Staff: cancel an open request before upload/workflow activity. */
  cancelClientDocumentRequest: (input: ClientDocumentRequestCancelDraft) => boolean
  /** Staff: reactivate a cancelled open request before upload/workflow activity. */
  reactivateClientDocumentRequest: (input: ClientDocumentRequestReactivationDraft) => boolean
  /** Appends one `DemoDocument` (same helper as `addDemoDocument`) and marks the request fulfilled — one `setState`. */
  /** Client portal upload: appends one `DemoDocument` and marks the request fulfilled — one `setState`. Returns whether fulfillment succeeded. */
  fulfillDemoDocumentRequest: (input: { portal_token: string; request_id: string; file_name: string }) => boolean
  /** Staff acknowledgment that a client-portal upload was received for review. */
  acknowledgeClientUploadReceipt: (requestId: string) => boolean
  /** Staff records receipt review for an eligible fulfilled client-portal upload. */
  recordDocumentRequestReceiptReview: (requestId: string, documentId?: string) => boolean
  /** Staff-only: mark an ordinary document request as needing follow-up. */
  markDocumentRequestNeedsFollowUp: (requestId: string, note?: string) => boolean
  /** Staff-only: clear Needs follow-up on a document request. */
  clearDocumentRequestNeedsFollowUp: (requestId: string) => boolean
  /** Staff repair: link an eligible client-portal upload to an open same-matter document request. */
  linkClientUploadToDocumentRequest: (documentId: string, requestId: string) => boolean
  addMatterReviewTask: (input: AddDemoMatterReviewTaskInput) => void
  updateMatterReviewTaskStatus: (taskId: string, status: DemoMatterReviewTaskStatus) => void
  /** Atomically updates multiple review-task statuses (e.g. bulk mark in review). */
  updateMatterReviewTasksStatus: (taskIds: string[], status: DemoMatterReviewTaskStatus) => number
  listMatterReviewTasksForMatter: (matterId: string) => DemoMatterReviewTask[]
  getCondoDiligence: (matterId: string) => DemoCondoDiligence | undefined
  ensureCondoDiligence: (matterId: string) => void
  patchCondoDiligence: (matterId: string, patch: Partial<DemoCondoDiligence>) => void
  /** Matter-scoped Post-Closing Undertakings map (internal demo persistence). */
  postClosingUndertakingsByMatterId: Record<string, DemoPostClosingUndertakingsReview>
  getPostClosingUndertakings: (matterId: string) => DemoPostClosingUndertakingsReview | undefined
  ensurePostClosingUndertakings: (matterId: string) => void
  patchPostClosingUndertakings: (matterId: string, patch: DemoPostClosingUndertakingsReview) => void
  registerIntakeLead: (input: {
    token: string
    fileReference: string
    emailRecipientName: string
    emailRecipientEmail: string
    emailSubject: string
    emailBody: string
    intakeUrl: string
    demoDelivery: DemoIntakeDemoDelivery
    intake: DemoIntakeSnapshot
  }) => void
  submitDemoIntakeLead: (token: string, intake: DemoIntakeSnapshot) => void
  getIntakeLeadByToken: (token: string) => DemoIntakeLead | undefined
  patchIntakeLead: (
    leadId: string,
    patch: Partial<Pick<DemoIntakeLead, 'linkedMatterFileId' | 'linkedClientId' | 'conflict_check_status' | 'conflict_check_completed_at' | 'conflict_check_note' | 'conflictCheckReview'>>
  ) => void
  createDemoClientIfNotExists: (input: {
    full_name: string
    email: string
    phone: string
    linkMatterFileId?: string | null
  }) => { created: boolean; client: DemoClient }
  linkDemoClientToMatterByFileId: (clientId: string, fileId: string) => void
  fincenCertRequests: DemoFinCENCertRequest[]
  initFinCENReport: (matterId: string) => void
  updateFinCENReportingParty: (matterId: string, patch: Partial<FinCENReportingParty>) => void
  updateFinCENPropertyInfo: (matterId: string, patch: Partial<FinCENPropertyInfo>) => void
  updateFinCENData: (matterId: string, patch: Partial<DemoFinCEN>) => void
  addFinCENBeneficialOwner: (matterId: string) => void
  updateFinCENBeneficialOwner: (
    matterId: string,
    ownerId: string,
    patch: Partial<FinCENBeneficialOwner>
  ) => void
  removeFinCENBeneficialOwner: (matterId: string, ownerId: string) => void
  registerFinCENCertRequest: (input: {
    matterId: string
    recipientName: string
    recipientEmail: string
  }) => { token: string; certUrl: string }
  submitFinCENCert: (token: string, owners: FinCENBeneficialOwner[]) => void
  getFinCENCertByToken: (token: string) => DemoFinCENCertRequest | undefined
  cancelPendingFinCENCert: (matterId: string) => void
  /**
   * Increments when demo data is reset so list UI (filters, selection) can clear.
   * Persisted demo slices survive refresh; use `resetDemoData` to restore fixtures.
   */
  demoEpoch: number
  /** Clears all demo localStorage/sessionStorage keys and restores canonical seed fixtures. */
  resetDemoData: () => void
}


type CreateDemoMatterInput = {
  file_id: string
  matter_type: string
  transactionType: string
  purchasePrice: number
  property_address: string
  property_type: DemoMatter['property']['property_type']
  county: string
  closing_date: string // YYYY-MM-DD
  buyer_name: string
  seller_name: string
  /** Maps to `matter.buyer.type` */
  buyer_type: DemoPartyType
  buyer_email?: string
  buyer_phone?: string
  special_notes?: string
  /** Optional Florida property-tax / tax-deed facts from intake. */
  propertyTaxIssue?: DemoMatter['propertyTaxIssue']
  /** Optional operational triage classification from intake. */
  transactionContext?: DemoMatter['transactionContext']
  onCreated?: (r: { matterId: string; fileId: string }) => void
}

const DemoContext = createContext<DemoContextType | null>(null)

function persistDemoMatters(matters: DemoMatter[]) {
  writeDemoPersistedData(DEMO_MATTERS_STORAGE_KEY, matters)
}

function persistDemoDocuments(documents: DemoDocument[]) {
  writeDemoPersistedData(DEMO_DOCUMENTS_STORAGE_KEY, documents)
}

function persistDemoDocumentRequests(rows: DemoDocumentRequest[]) {
  writeDemoPersistedData(DEMO_DOCUMENT_REQUESTS_STORAGE_KEY, rows)
}

function persistDemoPostClosingUndertakingsReview(map: Record<string, DemoPostClosingUndertakingsReview>) {
  writeDemoPersistedData(DEMO_POST_CLOSING_UNDERTAKINGS_STORAGE_KEY, map)
}

function persistDemoCondoDiligence(map: Record<string, DemoCondoDiligence>) {
  writeDemoPersistedData(DEMO_CONDO_DILIGENCE_STORAGE_KEY, map)
}

function persistDemoMatterReviewTasks(tasks: DemoMatterReviewTask[]) {
  writeDemoPersistedData(DEMO_MATTER_REVIEW_TASKS_STORAGE_KEY, tasks)
}

function persistDemoCondoDiligenceActivities(activities: DemoCondoDiligenceActivity[]) {
  writeDemoPersistedData(DEMO_CONDO_DILIGENCE_ACTIVITIES_STORAGE_KEY, activities)
}

function persistDemoClients(clients: DemoClient[]) {
  writeDemoPersistedData(DEMO_CLIENTS_STORAGE_KEY, clients)
}

function persistDemoCalendarEvents(events: DemoCalendarEvent[]) {
  writeDemoPersistedData(DEMO_CALENDAR_EVENTS_STORAGE_KEY, events)
}

function isDemoCondoDiligenceDocStatus(s: unknown): s is DemoCondoDiligenceDocStatus {
  return s === 'outstanding' || s === 'requested' || s === 'received'
}

function isDemoCondoDiligenceMatterStatus(s: unknown): s is DemoCondoDiligenceMatterStatus {
  return s === 'not_started' || s === 'in_progress' || s === 'under_review' || s === 'cleared' || s === 'flagged'
}

function parseDemoCondoDiligenceRow(raw: unknown): DemoCondoDiligence | null {
  if (!raw || typeof raw !== 'object') return null
  const o = raw as Record<string, unknown>
  if (typeof o.applicable !== 'boolean') return null
  if (!isDemoCondoDiligenceMatterStatus(o.status)) return null
  if (typeof o.updated_at !== 'string' || !o.updated_at.trim()) return null
  if (typeof o.notes !== 'string') return null
  if (!Array.isArray(o.requiredDocuments) || !Array.isArray(o.findings)) return null

  const requiredDocuments: DemoCondoDiligenceRequiredDocument[] = []
  for (const item of o.requiredDocuments) {
    if (!item || typeof item !== 'object') continue
    const d = item as Record<string, unknown>
    const id = typeof d.id === 'string' ? d.id.trim() : ''
    const label = typeof d.label === 'string' ? d.label.trim() : ''
    if (!id || !label) continue
    if (!isDemoCondoDiligenceDocStatus(d.status)) continue
    const detail =
      d.detail === null || d.detail === undefined
        ? null
        : typeof d.detail === 'string'
          ? d.detail
          : null
    requiredDocuments.push({ id, label, status: d.status, detail })
  }
  if (requiredDocuments.length === 0) return null

  const findings: DemoCondoDiligenceFinding[] = []
  for (const item of o.findings) {
    if (!item || typeof item !== 'object') continue
    const f = item as Record<string, unknown>
    const id = typeof f.id === 'string' ? f.id.trim() : ''
    const text = typeof f.text === 'string' ? f.text : ''
    if (!id) continue
    const linkedReviewTaskIds = parseCondoDiligenceFindingLinkedReviewTaskIds(f.linkedReviewTaskIds)
    findings.push({
      id,
      text,
      ...(linkedReviewTaskIds && linkedReviewTaskIds.length > 0 ? { linkedReviewTaskIds } : {}),
    })
  }

  const estoppelReview = parseDemoCondoEstoppelReview(o.estoppelReview)
  const sirsMilestoneReview = parseDemoCondoSirsMilestoneReview(o.sirsMilestoneReview)
  const associationFinancialReview = parseDemoCondoAssociationFinancialReview(o.associationFinancialReview)
  const associationRecordsGovernanceReview = parseDemoCondoAssociationRecordsGovernanceReview(
    o.associationRecordsGovernanceReview,
  )
  const disclosurePackageReview = parseDemoCondoDisclosurePackageReview(o.disclosurePackageReview)
  const questionnaireLenderReview = parseDemoCondoQuestionnaireLenderReview(o.questionnaireLenderReview)
  const unitClosingDependenciesReview = parseDemoCondoUnitClosingDependenciesReview(o.unitClosingDependenciesReview)
  const lawyerReviewCheckpoint = parseDemoCondoLawyerReviewCheckpoint(o.lawyerReviewCheckpoint)

  return {
    applicable: o.applicable,
    status: o.status,
    requiredDocuments,
    findings,
    notes: o.notes,
    updated_at: o.updated_at.trim(),
    ...(estoppelReview ? { estoppelReview } : {}),
    ...(sirsMilestoneReview ? { sirsMilestoneReview } : {}),
    ...(associationFinancialReview ? { associationFinancialReview } : {}),
    ...(associationRecordsGovernanceReview ? { associationRecordsGovernanceReview } : {}),
    ...(disclosurePackageReview ? { disclosurePackageReview } : {}),
    ...(questionnaireLenderReview ? { questionnaireLenderReview } : {}),
    ...(unitClosingDependenciesReview ? { unitClosingDependenciesReview } : {}),
    ...(lawyerReviewCheckpoint ? { lawyerReviewCheckpoint } : {}),
  }
}

function parseCondoDiligenceMapFromStorage(raw: string): Record<string, DemoCondoDiligence> | null {
  const parsed = readDemoPersistedData(raw, validateObjectMap)
  if (!parsed) return null
  const out: Record<string, DemoCondoDiligence> = {}
  for (const [k, v] of Object.entries(parsed)) {
    const matterId = k.trim()
    if (!matterId) continue
    const row = parseDemoCondoDiligenceRow(v)
    if (row) out[matterId] = row
  }
  return Object.keys(out).length > 0 ? out : null
}

/** Read matters from localStorage (e.g. cert page before React state hydrates). */
export function readDemoMattersFromStorage(): DemoMatter[] {
  const raw = safeLocalStorageGet(DEMO_MATTERS_STORAGE_KEY)
  const rows = readDemoPersistedData(raw, validateDemoMattersStoredArray)
  if (!rows) return []
  return (rows.filter((m): m is DemoMatter => m != null && typeof m.id === 'string') as DemoMatter[]).map((matter) =>
    refreshLegacyDemoFirmName(
      refreshStaleSeedDates(
        matter,
        DEMO_MATTERS.find((seed) => seed.id === matter.id),
      ),
    ),
  )
}

function hydrateDemoIntakeLeads(stored: DemoIntakeLead[], seed: DemoIntakeLead[]): DemoIntakeLead[] {
  return mergeStoredIntakeLeadsWithSeed(stored, seed).map((lead) =>
    refreshStaleSeedDates(
      lead,
      seed.find((row) => row.id === lead.id),
    ),
  )
}

/** Stored rows win on id collision so FinCEN updates persist; seed fills any missing ids. */
function mergeStoredMattersWithSeed(stored: DemoMatter[], seed: DemoMatter[]): DemoMatter[] {
  const map = new Map<string, DemoMatter>()
  for (const m of seed) {
    if (m != null && typeof m.id === 'string') map.set(m.id, m)
  }
  for (const m of stored) {
    if (m != null && typeof m.id === 'string') map.set(m.id, m)
  }
  return Array.from(map.values())
}

export function normalizeFinCenMatterKey(id: unknown): string {
  return String(id ?? '').trim()
}

function fincenRequestMatchesMatter(req: DemoFinCENCertRequest, matterId: string): boolean {
  return normalizeFinCenMatterKey(req.matterId) === normalizeFinCenMatterKey(matterId)
}

function normalizeFinCENCertRequestsMatterIds(requests: DemoFinCENCertRequest[]): DemoFinCENCertRequest[] {
  return requests.map((r) => ({ ...r, matterId: normalizeFinCenMatterKey(r.matterId) }))
}

function persistFinCENCertRequests(requests: DemoFinCENCertRequest[]) {
  const normalized = normalizeFinCENCertRequestsMatterIds(requests)
  writeDemoPersistedData(DEMO_FINCEN_CERT_STORAGE_KEY, normalized)
}

/** Stored cert requests, including an empty list after reset. Null when the key is missing or unreadable. */
function readStoredFinCENCertRequests(raw: string | null): DemoFinCENCertRequest[] | null {
  if (!raw) return null
  const parsed = readDemoPersistedData(raw, validateFinCENCertRequestsArray)
  if (!parsed) return null
  return normalizeFinCENCertRequestsMatterIds(parsed as unknown as DemoFinCENCertRequest[])
}

function mattersFromStoredRows(storedRows: Array<{ id: string } & Record<string, unknown>>): DemoMatter[] {
  const stored = storedRows.filter((m): m is DemoMatter => m != null && typeof m.id === 'string') as DemoMatter[]
  return mergeStoredMattersWithSeed(stored, [...DEMO_MATTERS]).map((matter) =>
    refreshLegacyDemoFirmName(
      refreshStaleSeedDates(
        matter,
        DEMO_MATTERS.find((seed) => seed.id === matter.id),
      ),
    ),
  )
}

function mattersFromStorageOrSeed(): DemoMatter[] {
  const rawMatters = safeLocalStorageGet(DEMO_MATTERS_STORAGE_KEY)
  const storedRows = rawMatters ? readDemoPersistedData(rawMatters, validateDemoMattersStoredArray) : null
  if (storedRows && storedRows.length > 0) return mattersFromStoredRows(storedRows)
  return cloneSeedData().matters
}

/** Synchronous read for client-only routes before DemoProvider hydration runs. */
export function readFinCENCertRequestFromStorage(token: string): DemoFinCENCertRequest | undefined {
  const raw = safeLocalStorageGet(DEMO_FINCEN_CERT_STORAGE_KEY)
  const parsed = readDemoPersistedData(raw, validateFinCENCertRequestsArray)
  if (!parsed) return undefined
  const normalized = normalizeFinCENCertRequestsMatterIds(parsed as unknown as DemoFinCENCertRequest[])
  return normalized.find((r) => r.token === token)
}

function persistIntakeLeads(leads: DemoIntakeLead[]) {
  writeDemoPersistedData(DEMO_INTAKE_LEADS_STORAGE_KEY, leads)
  // Legacy mirror for older tabs that still listen on sessionStorage.
  safeSessionStorageSet(DEMO_INTAKE_LEADS_STORAGE_KEY, serializeDemoPersistedData(leads))
}

function createInitialDemoRuntimeState() {
  return {
    ...cloneSeedData(),
    recentlyDeletedMatters: [] as DemoMatter[],
    recentlyDeletedClients: [] as DemoClient[],
    condoDiligenceByMatterId: {} as Record<string, DemoCondoDiligence>,
    postClosingUndertakingsByMatterId: {} as Record<string, DemoPostClosingUndertakingsReview>,
    matterReviewTasks: [] as DemoMatterReviewTask[],
    condoDiligenceActivities: [] as DemoCondoDiligenceActivity[],
  }
}

function cloneSeedData(): DemoSeedData {
  const seed = typeof structuredClone === 'function'
    ? structuredClone(demoSeedData)
    : (JSON.parse(JSON.stringify(demoSeedData)) as DemoSeedData)
  // Always rehydrate matters from the canonical fixture module to prevent list/detail drift.
  seed.matters = structuredClone
    ? structuredClone(DEMO_MATTERS as DemoMatter[])
    : (JSON.parse(JSON.stringify(DEMO_MATTERS)) as DemoMatter[])
  return seed
}

function inferTransactionTypeFromIntake(intake: DemoIntakeSnapshot): string {
  const isRefi = intake.matterType.includes('Refinance') || intake.matterType.toLowerCase().includes('refinance')
  if (isRefi) return 'Refinance'
  if (intake.transactionRole === 'seller') return 'Sale'
  if (intake.transactionRole === 'both') return 'Both'
  return 'Purchase'
}

function upsertSpecialNotesLine(notes: string, label: string, value: string): string {
  const pattern = new RegExp(`(?:^|\\n)${label}:.*?(?=\\n|$)`, 'i')
  const trimmed = notes.trim()
  const cleaned = trimmed.replace(pattern, '').replace(/\n{3,}/g, '\n\n').trim()
  if (!value.trim()) return cleaned
  return cleaned ? `${label}: ${value.trim()}.\n\n${cleaned}` : `${label}: ${value.trim()}.`
}

function deriveFinCENReportStatus(completed: number): FinCENReportStatus {
  if (completed >= 111) return 'ready'
  if (completed > 0) return 'in_progress'
  return 'not_started'
}

function computeFinCENCompletedFields(fincen: DemoFinCEN): number {
  let score = 0
  const rp = fincen.reportingParty
  if (rp?.firmName?.trim()) score += 20
  if (rp?.firmAddress?.trim()) score += 20
  if (rp?.firmEin?.trim()) score += 20
  if (rp?.filingAttorney?.trim()) score += 20

  const pi = fincen.propertyInfo
  if (pi?.purchaserEntityName?.trim()) score += 3
  if (pi?.purchaserEntityType?.trim()) score += 3
  if (pi?.purchaserEin?.trim()) score += 3
  if (pi?.stateOfFormation?.trim()) score += 3
  if (pi?.totalCashAmount?.trim()) score += 3

  if ((pi?.paymentMethods?.length ?? 0) > 0) score += 2

  for (const owner of fincen.beneficialOwners ?? []) {
    if (!owner.certifiedAt) continue
    const fields = [
      owner.fullName,
      owner.dob,
      owner.address,
      owner.citizenship,
      owner.tin,
      owner.govIdType,
      owner.govIdNumber,
      owner.govIdIssuer,
    ]
    for (const f of fields) {
      if (String(f ?? '').trim()) score += 1.4
    }
  }

  return Math.min(111, Math.round(score))
}

function recomputeFinCEN(fincen: DemoFinCEN): DemoFinCEN {
  const completedFields = computeFinCENCompletedFields(fincen)
  return {
    ...fincen,
    completedFields,
    reportStatus: deriveFinCENReportStatus(completedFields),
  }
}

/** Merge stored cert requests into matters (pending certRequest + submitted beneficial owners). */
function syncMattersWithCertRequests(matters: DemoMatter[], requests: DemoFinCENCertRequest[]): DemoMatter[] {
  const safeMatters = matters.filter((m): m is DemoMatter => m != null && typeof m.id === 'string')
  const reqs = normalizeFinCENCertRequestsMatterIds(requests)
  return safeMatters.map((m) => {
    try {
      if (!m.fincen) return m
      const pending = reqs.find((r) => r.status === 'pending_client' && fincenRequestMatchesMatter(r, m.id))
      if (pending) {
        return { ...m, fincen: { ...m.fincen, certRequest: pending } }
      }
      const latest = [...reqs]
        .filter(
          (r) =>
            fincenRequestMatchesMatter(r, m.id) &&
            r.status === 'submitted' &&
            r.submittedOwners &&
            r.submittedOwners.length > 0
        )
        .sort((a, b) => (b.submittedAt ?? '').localeCompare(a.submittedAt ?? ''))[0]
      if (!latest?.submittedOwners) return m
      const submittedIds = new Set(latest.submittedOwners.map((o) => o.id))
      const retained = m.fincen.beneficialOwners.filter((o) => o.certifiedAt && !submittedIds.has(o.id))
      const mergedOwners = [...retained, ...latest.submittedOwners]
      let nextFincen: DemoFinCEN = {
        ...m.fincen,
        beneficialOwners: mergedOwners,
        certRequest: latest,
      }
      nextFincen = recomputeFinCEN(nextFincen)
      return { ...m, fincen: nextFincen }
    } catch {
      return m
    }
  })
}

export function DemoProvider({ children }: { children: React.ReactNode }) {
  // Matters + FinCEN cert requests hydrate from localStorage; seed fills missing ids on first load.
  const [state, setState] = useState(createInitialDemoRuntimeState)
  const [demoEpoch, setDemoEpoch] = useState(0)
  // Persist only after the first storage read, so a mount write cannot replace saved demo data with seed fixtures.
  const [storageReady, setStorageReady] = useState(false)

  useEffect(() => {
    try {
      const rawLocal = safeLocalStorageGet(DEMO_INTAKE_LEADS_STORAGE_KEY)
      const rawSession = safeSessionStorageGet(DEMO_INTAKE_LEADS_STORAGE_KEY)
      const raw = rawLocal ?? rawSession
      if (!raw) return
      const parsed = readDemoPersistedData(raw, validateIntakeLeadsArray)
      if (!parsed) return
      if (!rawLocal && rawSession) {
        writeDemoPersistedData(DEMO_INTAKE_LEADS_STORAGE_KEY, parsed)
      }
      const merged = hydrateDemoIntakeLeads(
        parsed as unknown as DemoIntakeLead[],
        demoSeedData.intakeLeads,
      )
      persistIntakeLeads(merged)
      setState((prev) => ({
        ...prev,
        intakeLeads: merged,
      }))
    } catch {
      /* ignore — keep seed */
    }
  }, [])

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== DEMO_INTAKE_LEADS_STORAGE_KEY || !e.newValue) return
      const parsed = readDemoPersistedData(e.newValue, validateIntakeLeadsArray)
      if (!parsed) return
      setState((prev) => ({
        ...prev,
        intakeLeads: hydrateDemoIntakeLeads(parsed as unknown as DemoIntakeLead[], demoSeedData.intakeLeads),
      }))
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  /** Hydrate persisted demo slices from localStorage (same session / after refresh / new tab). */
  useEffect(() => {
    try {
      const rawMatters = safeLocalStorageGet(DEMO_MATTERS_STORAGE_KEY)
      const rawFincen = safeLocalStorageGet(DEMO_FINCEN_CERT_STORAGE_KEY)
      const rawDocuments = safeLocalStorageGet(DEMO_DOCUMENTS_STORAGE_KEY)
      const rawDocumentRequests = safeLocalStorageGet(DEMO_DOCUMENT_REQUESTS_STORAGE_KEY)
      const rawCondoDiligence = safeLocalStorageGet(DEMO_CONDO_DILIGENCE_STORAGE_KEY)
      const rawPostClosingUndertakings = safeLocalStorageGet(DEMO_POST_CLOSING_UNDERTAKINGS_STORAGE_KEY)
      const rawMatterReviewTasks = safeLocalStorageGet(DEMO_MATTER_REVIEW_TASKS_STORAGE_KEY)
      const rawCondoDiligenceActivities = safeLocalStorageGet(DEMO_CONDO_DILIGENCE_ACTIVITIES_STORAGE_KEY)
      const rawClients = safeLocalStorageGet(DEMO_CLIENTS_STORAGE_KEY)
      const rawCalendarEvents = safeLocalStorageGet(DEMO_CALENDAR_EVENTS_STORAGE_KEY)
      if (
        !rawMatters &&
        !rawFincen &&
        !rawDocuments &&
        !rawDocumentRequests &&
        !rawCondoDiligence &&
        !rawPostClosingUndertakings &&
        !rawMatterReviewTasks &&
        !rawCondoDiligenceActivities &&
        !rawClients &&
        !rawCalendarEvents
      ) {
        setStorageReady(true)
        return
      }
      setState((prev) => {
        let matters = prev.matters
        if (rawMatters) {
          const storedRows = readDemoPersistedData(rawMatters, validateDemoMattersStoredArray)
          if (storedRows && storedRows.length > 0) {
            const stored = storedRows.filter((m): m is DemoMatter => m != null && typeof m.id === 'string') as DemoMatter[]
            matters = mergeStoredMattersWithSeed(stored, [...DEMO_MATTERS]).map((matter) =>
              refreshLegacyDemoFirmName(
                refreshStaleSeedDates(
                  matter,
                  DEMO_MATTERS.find((seed) => seed.id === matter.id),
                ),
              ),
            )
          }
        }
        let fincenCertRequests = prev.fincenCertRequests
        if (rawFincen) {
          const storedCerts = readStoredFinCENCertRequests(rawFincen)
          if (storedCerts) {
            fincenCertRequests = storedCerts
          }
        }
        matters = syncMattersWithCertRequests(matters, fincenCertRequests)
        let documents = prev.documents
        if (rawDocuments) {
          const storedRows = readDemoPersistedData(rawDocuments, validateIdArray)
          if (storedRows && storedRows.length > 0) {
            const stored = storedRows.filter((d): d is DemoDocument => d != null && typeof d.id === 'string') as DemoDocument[]
            documents = mergeStoredDocumentsWithSeed(stored, prev.documents)
          }
        }
        let documentRequests = prev.documentRequests
        if (rawDocumentRequests) {
          const storedRows = readDemoPersistedData(rawDocumentRequests, validateIdArray)
          if (storedRows && storedRows.length > 0) {
            const stored = storedRows
              .filter((r): r is DemoDocumentRequest => r != null && typeof r.id === 'string')
              .map(withCoercedDocumentRequestStatus) as DemoDocumentRequest[]
            documentRequests = mergeStoredDocumentRequestsWithSeed(stored, prev.documentRequests)
          }
        }
        let condoDiligenceByMatterId = prev.condoDiligenceByMatterId
        if (rawCondoDiligence) {
          const storedMap = parseCondoDiligenceMapFromStorage(rawCondoDiligence)
          if (storedMap) {
            condoDiligenceByMatterId = { ...prev.condoDiligenceByMatterId, ...storedMap }
          }
        }
        let postClosingUndertakingsByMatterId = prev.postClosingUndertakingsByMatterId
        if (rawPostClosingUndertakings) {
          const parsed = readDemoPersistedData(rawPostClosingUndertakings, validateObjectMap)
          if (parsed) {
            const next: Record<string, DemoPostClosingUndertakingsReview> = {
              ...prev.postClosingUndertakingsByMatterId,
            }
            for (const [matterId, row] of Object.entries(parsed)) {
              if (!matterId.trim()) continue
              next[matterId] = normalizePostClosingUndertakingsReview(
                row as DemoPostClosingUndertakingsReview,
              )
            }
            postClosingUndertakingsByMatterId = next
          }
        }
        let matterReviewTasks = prev.matterReviewTasks
        if (rawMatterReviewTasks) {
          const parsed = readDemoPersistedData(rawMatterReviewTasks, (data) =>
            Array.isArray(data) ? data : null,
          )
          if (parsed) {
            matterReviewTasks = parseStoredDemoMatterReviewTasks(parsed)
          }
        }
        let condoDiligenceActivities = prev.condoDiligenceActivities
        if (rawCondoDiligenceActivities) {
          const parsed = readDemoPersistedData(rawCondoDiligenceActivities, (data) =>
            Array.isArray(data) ? data : null,
          )
          if (parsed) {
            condoDiligenceActivities = parseStoredDemoCondoDiligenceActivities(parsed)
          }
        }
        let clients = prev.clients
        if (rawClients) {
          const storedRows = readDemoPersistedData(rawClients, validateDemoClientsStoredArray)
          if (storedRows && storedRows.length > 0) {
            const stored = storedRows.filter(
              (c): c is DemoClient => c != null && typeof c.id === 'string',
            ) as DemoClient[]
            clients = mergeStoredClientsWithSeed(stored, prev.clients)
          }
        }
        let calendarEvents = prev.calendarEvents
        if (rawCalendarEvents) {
          const storedRows = readDemoPersistedData(rawCalendarEvents, validateDemoCalendarEventsStoredArray)
          if (storedRows && storedRows.length > 0) {
            const stored = storedRows.filter(
              (e): e is DemoCalendarEvent => e != null && typeof e.id === 'string',
            ) as DemoCalendarEvent[]
            calendarEvents = mergeStoredCalendarEventsWithSeed(stored, prev.calendarEvents).map((event) =>
              refreshStaleSeedDates(
                event,
                demoSeedData.calendarEvents.find((seed) => seed.id === event.id),
              ),
            )
          }
        }
        matters = matters.map((matter) => ({
          ...matter,
          status: matterStage(matter.status),
        }))
        clients = reconcileDemoClientsWithMatters(clients, matters)
        calendarEvents = reconcileDemoCalendarEventsWithMatters(calendarEvents, matters)
        const rawIntakeLeads = safeLocalStorageGet(DEMO_INTAKE_LEADS_STORAGE_KEY) ?? safeSessionStorageGet(DEMO_INTAKE_LEADS_STORAGE_KEY)
        const storedIntakeLeads = readDemoPersistedData(rawIntakeLeads, validateIntakeLeadsArray)
        const intakeLeads = reconcileIntakeLeadsLinkedClients(
          storedIntakeLeads
            ? hydrateDemoIntakeLeads(storedIntakeLeads as unknown as DemoIntakeLead[], demoSeedData.intakeLeads)
            : prev.intakeLeads,
          clients,
        )
        return {
          ...prev,
          matters,
          fincenCertRequests,
          documents,
          documentRequests,
          condoDiligenceByMatterId,
          postClosingUndertakingsByMatterId,
          matterReviewTasks,
          condoDiligenceActivities,
          clients,
          calendarEvents,
          intakeLeads,
        }
      })
    } catch {
      /* ignore — keep seed; never blank the demo */
    }
    setStorageReady(true)
  }, [])

  useEffect(() => {
    if (!storageReady) return
    try {
      persistDemoMatters(state.matters)
    } catch {
      /* ignore */
    }
  }, [storageReady, state.matters])

  useEffect(() => {
    if (!storageReady) return
    try {
      persistDemoDocuments(state.documents)
    } catch {
      /* ignore */
    }
  }, [storageReady, state.documents])

  useEffect(() => {
    if (!storageReady) return
    try {
      persistDemoDocumentRequests(state.documentRequests)
    } catch {
      /* ignore */
    }
  }, [storageReady, state.documentRequests])

  useEffect(() => {
    if (!storageReady) return
    try {
      persistDemoCondoDiligence(state.condoDiligenceByMatterId)
    } catch {
      /* ignore */
    }
  }, [storageReady, state.condoDiligenceByMatterId])

  useEffect(() => {
    if (!storageReady) return
    try {
      persistDemoPostClosingUndertakingsReview(state.postClosingUndertakingsByMatterId)
    } catch {
      /* ignore */
    }
  }, [storageReady, state.postClosingUndertakingsByMatterId])

  useEffect(() => {
    if (!storageReady) return
    try {
      persistDemoMatterReviewTasks(state.matterReviewTasks)
    } catch {
      /* ignore */
    }
  }, [storageReady, state.matterReviewTasks])

  useEffect(() => {
    if (!storageReady) return
    try {
      persistDemoCondoDiligenceActivities(state.condoDiligenceActivities)
    } catch {
      /* ignore */
    }
  }, [storageReady, state.condoDiligenceActivities])

  useEffect(() => {
    if (!storageReady) return
    try {
      persistDemoClients(state.clients)
    } catch {
      /* ignore */
    }
  }, [storageReady, state.clients])

  useEffect(() => {
    if (!storageReady) return
    try {
      persistDemoCalendarEvents(state.calendarEvents)
    } catch {
      /* ignore */
    }
  }, [storageReady, state.calendarEvents])

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== DEMO_FINCEN_CERT_STORAGE_KEY || !e.newValue) return
      const parsed = readDemoPersistedData(e.newValue, validateFinCENCertRequestsArray)
      if (!parsed) return
      const normalized = normalizeFinCENCertRequestsMatterIds(parsed as unknown as DemoFinCENCertRequest[])
      setState((prev) => {
        // Rebuild from the stored matter snapshot so a reset in another tab is not
        // overwritten by certification owners that were already merged into memory.
        const matters = syncMattersWithCertRequests(mattersFromStorageOrSeed(), normalized).map((matter) => ({
          ...matter,
          status: matterStage(matter.status),
        }))
        return {
          ...prev,
          fincenCertRequests: normalized,
          matters,
        }
      })
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== DEMO_MATTERS_STORAGE_KEY || !e.newValue) return
      const sanitizedRows = readDemoPersistedData(e.newValue, validateDemoMattersStoredArray)
      if (!sanitizedRows) return
      setState((prev) => {
        // An empty or missing cert list is authoritative after reset. Keeping the
        // previous in-memory requests would reattach submitted owners onto seed matters.
        const storedCerts = readStoredFinCENCertRequests(safeLocalStorageGet(DEMO_FINCEN_CERT_STORAGE_KEY))
        const fincenCertRequests = storedCerts ?? []
        const matters = syncMattersWithCertRequests(mattersFromStoredRows(sanitizedRows), fincenCertRequests).map(
          (matter) => ({
            ...matter,
            status: matterStage(matter.status),
          }),
        )
        return { ...prev, matters, fincenCertRequests }
      })
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== DEMO_DOCUMENTS_STORAGE_KEY || !e.newValue) return
      const sanitizedRows = readDemoPersistedData(e.newValue, validateIdArray)
      if (!sanitizedRows) return
      const sanitized = sanitizedRows.filter(
        (d): d is DemoDocument => d != null && typeof d.id === 'string',
      ) as DemoDocument[]
      setState((prev) => ({
        ...prev,
        documents: mergeStoredDocumentsWithSeed(sanitized, demoSeedData.documents),
      }))
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== DEMO_DOCUMENT_REQUESTS_STORAGE_KEY || !e.newValue) return
      const sanitizedRows = readDemoPersistedData(e.newValue, validateIdArray)
      if (!sanitizedRows) return
      const sanitized = sanitizedRows
        .filter((r): r is DemoDocumentRequest => r != null && typeof r.id === 'string')
        .map(withCoercedDocumentRequestStatus) as DemoDocumentRequest[]
      setState((prev) => ({
        ...prev,
        documentRequests: mergeStoredDocumentRequestsWithSeed(sanitized, demoSeedData.documentRequests),
      }))
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== DEMO_CONDO_DILIGENCE_STORAGE_KEY || !e.newValue) return
      const storedMap = parseCondoDiligenceMapFromStorage(e.newValue)
      if (!storedMap) return
      setState((prev) => ({
        ...prev,
        condoDiligenceByMatterId: storedMap,
      }))
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== DEMO_MATTER_REVIEW_TASKS_STORAGE_KEY || !e.newValue) return
      const parsed = readDemoPersistedData(e.newValue, (data) => (Array.isArray(data) ? data : null))
      if (!parsed) return
      const matterReviewTasks = parseStoredDemoMatterReviewTasks(parsed)
      setState((prev) => ({ ...prev, matterReviewTasks }))
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== DEMO_POST_CLOSING_UNDERTAKINGS_STORAGE_KEY || !e.newValue) return
      const parsed = readDemoPersistedData(e.newValue, validateObjectMap)
      if (!parsed) return
      const next: Record<string, DemoPostClosingUndertakingsReview> = {}
      for (const [matterId, row] of Object.entries(parsed)) {
        if (!matterId.trim()) continue
        next[matterId] = normalizePostClosingUndertakingsReview(row as DemoPostClosingUndertakingsReview)
      }
      setState((prev) => ({
        ...prev,
        postClosingUndertakingsByMatterId: next,
      }))
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== DEMO_CONDO_DILIGENCE_ACTIVITIES_STORAGE_KEY || !e.newValue) return
      const parsed = readDemoPersistedData(e.newValue, (data) => (Array.isArray(data) ? data : null))
      if (!parsed) return
      const condoDiligenceActivities = parseStoredDemoCondoDiligenceActivities(parsed)
      setState((prev) => ({ ...prev, condoDiligenceActivities }))
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== DEMO_CLIENTS_STORAGE_KEY || !e.newValue) return
      const storedRows = readDemoPersistedData(e.newValue, validateDemoClientsStoredArray)
      if (!storedRows || storedRows.length === 0) return
      const stored = storedRows.filter(
        (c): c is DemoClient => c != null && typeof c.id === 'string',
      ) as DemoClient[]
      setState((prev) => {
        const merged = mergeStoredClientsWithSeed(stored, demoSeedData.clients)
        const clients = reconcileDemoClientsWithMatters(merged, prev.matters)
        return {
          ...prev,
          clients,
          intakeLeads: reconcileIntakeLeadsLinkedClients(prev.intakeLeads, clients),
        }
      })
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== DEMO_CALENDAR_EVENTS_STORAGE_KEY || !e.newValue) return
      const storedRows = readDemoPersistedData(e.newValue, validateDemoCalendarEventsStoredArray)
      if (!storedRows || storedRows.length === 0) return
      const stored = storedRows.filter(
        (row): row is DemoCalendarEvent => row != null && typeof row.id === 'string',
      ) as DemoCalendarEvent[]
      setState((prev) => {
        const merged = mergeStoredCalendarEventsWithSeed(stored, demoSeedData.calendarEvents).map((event) =>
          refreshStaleSeedDates(
            event,
            demoSeedData.calendarEvents.find((seed) => seed.id === event.id),
          ),
        )
        return {
          ...prev,
          calendarEvents: reconcileDemoCalendarEventsWithMatters(merged, prev.matters),
        }
      })
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const resetDemoData = React.useCallback(() => {
    clearAllDemoPersistedState()
    const next = createInitialDemoRuntimeState()
    setState(next)
    setDemoEpoch((n) => n + 1)
    // Re-write seed snapshots so other tabs / sync readers see fixtures immediately.
    // Write cert requests before matters so another open tab does not sync seed
    // matters against a certification that reset already cleared.
    persistFinCENCertRequests(next.fincenCertRequests)
    persistDemoMatters(next.matters)
    persistDemoDocuments(next.documents)
    persistDemoDocumentRequests(next.documentRequests)
    persistDemoCondoDiligence(next.condoDiligenceByMatterId)
    persistDemoPostClosingUndertakingsReview(next.postClosingUndertakingsByMatterId)
    persistDemoMatterReviewTasks(next.matterReviewTasks)
    persistDemoCondoDiligenceActivities(next.condoDiligenceActivities)
    persistDemoClients(next.clients)
    persistDemoCalendarEvents(next.calendarEvents)
    persistIntakeLeads(next.intakeLeads)
    notifyDemoAiConsentNoticeChanged()
    notifyDemoAiAuditLogChanged()
    notifyDemoFincenFirmSettingsChanged()
  }, [])

  const value = useMemo<DemoContextType>(() => {
    return {
      demoEpoch,
      resetDemoData,
      demoFirm: state.demoFirm,
      staff: state.staff,
      matters: state.matters
        .filter((m): m is DemoMatter => m != null && typeof m.id === 'string')
        .filter((m) => !m.deletedAt),
      clients: state.clients.filter((c) => !c.deletedAt),
      calendarEvents: state.calendarEvents.filter((e) => !e.deletedAt),
      documents: state.documents.filter((d) => !d.deletedAt),
      documentRequests: state.documentRequests,
      matterReviewTasks: state.matterReviewTasks,
      condoDiligenceActivities: state.condoDiligenceActivities,
      intakeLeads: state.intakeLeads,
      fincenCertRequests: state.fincenCertRequests,
      archivedMatters: state.matters
        .filter((m): m is DemoMatter => m != null && typeof m.id === 'string')
        .filter((m) => Boolean(m.deletedAt)),
      archivedClients: state.clients.filter((c) => Boolean(c.deletedAt)),
      recentlyDeletedMatters: state.recentlyDeletedMatters,
      recentlyDeletedClients: state.recentlyDeletedClients,
      getMatterById: (matterId) =>
        state.matters
          .filter((m): m is DemoMatter => m != null && typeof m.id === 'string')
          .find((m) => m.id === matterId && !m.deletedAt),
      getArchivedMatterById: (matterId) =>
        state.matters
          .filter((m): m is DemoMatter => m != null && typeof m.id === 'string')
          .find((m) => m.id === matterId && Boolean(m.deletedAt)),
      updateMatterStatus: (matterId, status) => {
        setState((prev) => ({
          ...prev,
          matters: prev.matters.map((m) =>
            m.id === matterId && !m.deletedAt ? { ...m, status: matterStage(status) } : m,
          ),
        }))
      },
      setSellerOccupancy: (matterId, occupancy) => {
        const next =
          occupancy === 'owner_occupied' || occupancy === 'non_owner_occupied' ? occupancy : 'unknown'
        setState((prev) => ({
          ...prev,
          matters: prev.matters.map((m) =>
            m.id === matterId && !m.deletedAt ? { ...m, sellerOccupancy: next } : m,
          ),
        }))
      },
      recordPayoffSent: (matterId, staffId, date) => {
        const actor = staffId.trim()
        const sentDate = date.trim()
        if (!actor || !isRecordDate(sentDate)) return
        const person = state.staff.find((row) => row.id === actor)
        const initial = staffInitials(person?.full_name ?? '')
        if (!initial) return
        setState((prev) => ({
          ...prev,
          matters: prev.matters.map((m) =>
            m.id === matterId && !m.deletedAt
              ? {
                  ...m,
                  payoffSentDate: sentDate,
                  payoffSentByStaffId: actor,
                  payoffSentByInitial: initial,
                }
              : m,
          ),
        }))
      },
      recordMortgageRecorded: (matterId, staffId, date) => {
        const actor = staffId.trim()
        const recordedDate = date.trim()
        if (!actor || !isRecordDate(recordedDate)) return
        const person = state.staff.find((row) => row.id === actor)
        const initial = staffInitials(person?.full_name ?? '')
        if (!initial) return
        setState((prev) => ({
          ...prev,
          matters: prev.matters.map((m) =>
            m.id === matterId && !m.deletedAt
              ? {
                  ...m,
                  mortgageRecordedDate: recordedDate,
                  mortgageRecordedByStaffId: actor,
                  mortgageRecordedByInitial: initial,
                }
              : m,
          ),
        }))
      },
      setContractFormVersion: (matterId, version) => {
        const next = isContractFormVersion(version) ? version : 'unknown'
        setState((prev) => ({
          ...prev,
          matters: prev.matters.map((m) =>
            m.id === matterId && !m.deletedAt ? { ...m, contractFormVersion: next } : m,
          ),
        }))
      },
      recordSellerIdentityCheck: (matterId, staffId) => {
        const actor = staffId.trim()
        if (!actor) return
        const checkedAt = new Date().toISOString()
        setState((prev) => ({
          ...prev,
          matters: prev.matters.map((m) =>
            m.id === matterId && !m.deletedAt
              ? {
                  ...m,
                  sellerIdentityCheckedAt: checkedAt,
                  sellerIdentityCheckedByStaffId: actor,
                }
              : m,
          ),
        }))
      },
      recordWireInstructionPhoneVerification: (matterId, staffId) => {
        const actor = staffId.trim()
        if (!actor) return
        const verifiedAt = new Date().toISOString()
        setState((prev) => ({
          ...prev,
          matters: prev.matters.map((m) =>
            m.id === matterId && !m.deletedAt
              ? {
                  ...m,
                  wireInstructionPhoneVerifiedAt: verifiedAt,
                  wireInstructionPhoneVerifiedByStaffId: actor,
                }
              : m,
          ),
        }))
      },
      updateMatterPropertyTaxKindStatus: (matterId, kind, status) => {
        if (!isPropertyTaxIssueStatus(status)) return false
        let updated = false
        setState((prev) => {
          const matters = prev.matters.map((m) => {
            if (m.id !== matterId || m.deletedAt || !m.propertyTaxIssue) return m
            const current = normalizePropertyTaxIssue(m.propertyTaxIssue)
            if (!current.kinds.includes(kind)) return m
            let nextIssue = current
            if (kind === 'assessment_vab') {
              nextIssue = patchPropertyTaxAssessmentBranch(current, { status })
            } else if (kind === 'ownership_change_tax_risk') {
              nextIssue = patchPropertyTaxOwnershipBranch(current, { status })
            } else {
              nextIssue = patchPropertyTaxDelinquentBranch(current, { status })
            }
            updated = true
            return { ...m, propertyTaxIssue: nextIssue }
          })
          if (updated) queueMicrotask(() => persistDemoMatters(matters))
          return updated ? { ...prev, matters } : prev
        })
        return updated
      },
      toggleTaskComplete: (matterId, taskId) => {
        setState((prev) => ({
          ...prev,
          matters: prev.matters.map((m) => {
            if (m.id !== matterId) return m
            const tasksNext = m.tasks.map((task) => {
              if (task.id !== taskId) return task
              if (task.deletedAt) return task
              const nextStatus: DemoTaskStatus = task.status === 'completed' ? 'not_started' : 'completed'
              return { ...task, status: nextStatus }
            })
            return { ...m, tasks: tasksNext }
          }),
        }))
      },
      updateTaskStatus: (matterId, taskId, status) => {
        setState((prev) => ({
          ...prev,
          matters: prev.matters.map((m) => {
            if (m.id !== matterId) return m
            const tasksNext = m.tasks.map((task) =>
              task.id === taskId && !task.deletedAt ? { ...task, status } : task
            )
            return { ...m, tasks: tasksNext }
          }),
        }))
      },
      addTimelineNote: (matterId, note) => {
        if (!note.trim()) return
        const timestamp = new Date().toISOString().slice(0, 16).replace('T', ' ')
        setState((prev) => ({
          ...prev,
          matters: prev.matters.map((m) => {
            if (m.id !== matterId) return m
            return {
              ...m,
              timeline: [
                {
                  id: `note-${Date.now()}`,
                  at: timestamp,
                  note: note.trim(),
                  deletedAt: null,
                },
                ...m.timeline,
              ],
            }
          }),
        }))
      },
      archiveMatter: (matterId) => {
        const deletedAt = new Date().toISOString()
        setState((prev) => {
          const matters = prev.matters.map((m) => {
            if (m.id !== matterId || m.deletedAt) return m
            return {
              ...m,
              deletedAt,
              tasks: m.tasks.map((task) => ({ ...task, deletedAt })),
              timeline: m.timeline.map((evt) => ({ ...evt, deletedAt })),
            }
          })
          const calendarEvents = prev.calendarEvents.map((evt) =>
            evt.matter_id === matterId && !evt.deletedAt ? { ...evt, deletedAt } : evt
          )
          const documents = prev.documents.map((doc) =>
            doc.matter_id === matterId && !doc.deletedAt ? { ...doc, deletedAt } : doc
          )
          // Persist immediately so a refresh cannot bring the archived matter back.
          persistDemoMatters(matters)
          persistDemoCalendarEvents(calendarEvents)
          persistDemoDocuments(documents)
          return { ...prev, matters, calendarEvents, documents }
        })
      },
      archiveClient: (clientId) => {
        const deletedAt = new Date().toISOString()
        setState((prev) => {
          const clients = prev.clients.map((client) => {
            if (client.id !== clientId || client.deletedAt) return client
            return { ...client, deletedAt }
          })
          persistDemoClients(clients)
          return { ...prev, clients }
        })
      },
      restoreMatter: (matterId) => {
        setState((prev) => {
          const matters = prev.matters.map((m) => {
            if (m.id !== matterId || !m.deletedAt) return m
            return {
              ...m,
              deletedAt: null,
              tasks: m.tasks.map((task) => ({ ...task, deletedAt: null })),
              timeline: m.timeline.map((evt) => ({ ...evt, deletedAt: null })),
            }
          })
          const calendarEvents = prev.calendarEvents.map((evt) =>
            evt.matter_id === matterId ? { ...evt, deletedAt: null } : evt
          )
          const documents = prev.documents.map((doc) =>
            doc.matter_id === matterId ? { ...doc, deletedAt: null } : doc
          )
          persistDemoMatters(matters)
          persistDemoCalendarEvents(calendarEvents)
          persistDemoDocuments(documents)
          return { ...prev, matters, calendarEvents, documents }
        })
      },
      restoreClient: (clientId) => {
        setState((prev) => {
          const clients = prev.clients.map((client) =>
            client.id === clientId ? { ...client, deletedAt: null } : client
          )
          persistDemoClients(clients)
          return { ...prev, clients }
        })
      },
      permanentlyDeleteMatter: (matterId) => {
        setState((prev) => {
          const target = prev.matters.find((m) => m.id === matterId)
          if (!target) return prev
          const removedAt = target.deletedAt ?? new Date().toISOString()
          const condoDiligenceByMatterId = Object.fromEntries(
            Object.entries(prev.condoDiligenceByMatterId).filter(([k]) => k !== matterId),
          ) as Record<string, DemoCondoDiligence>
          const postClosingUndertakingsByMatterId = Object.fromEntries(
            Object.entries(prev.postClosingUndertakingsByMatterId).filter(([k]) => k !== matterId),
          ) as Record<string, DemoPostClosingUndertakingsReview>
          const matters = prev.matters.filter((m) => m.id !== matterId)
          const calendarEvents = prev.calendarEvents.filter((evt) => evt.matter_id !== matterId)
          const documents = prev.documents.filter((doc) => doc.matter_id !== matterId)
          const clients = prev.clients.map((client) => ({
            ...client,
            linked_matter_ids: client.linked_matter_ids.filter((id) => id !== matterId),
          }))
          persistDemoMatters(matters)
          persistDemoCalendarEvents(calendarEvents)
          persistDemoDocuments(documents)
          persistDemoClients(clients)
          persistDemoCondoDiligence(condoDiligenceByMatterId)
          persistDemoPostClosingUndertakingsReview(postClosingUndertakingsByMatterId)
          return {
            ...prev,
            matters,
            calendarEvents,
            documents,
            clients,
            condoDiligenceByMatterId,
            postClosingUndertakingsByMatterId,
            recentlyDeletedMatters: [
              { ...target, deletedAt: removedAt },
              ...prev.recentlyDeletedMatters.filter((m) => m.id !== matterId),
            ],
          }
        })
      },
      permanentlyDeleteClient: (clientId) => {
        setState((prev) => {
          const target = prev.clients.find((client) => client.id === clientId)
          if (!target) return prev
          const removedAt = target.deletedAt ?? new Date().toISOString()
          const clients = prev.clients.filter((client) => client.id !== clientId)
          persistDemoClients(clients)
          return {
            ...prev,
            clients,
            recentlyDeletedClients: [
              { ...target, deletedAt: removedAt },
              ...prev.recentlyDeletedClients.filter((c) => c.id !== clientId),
            ],
          }
        })
      },
      getIntakeLeadByToken: (token) => state.intakeLeads.find((l) => l.token === token),
      registerIntakeLead: (input) => {
        const id = `intake-lead-${Date.now()}`
        const lead: DemoIntakeLead = {
          id,
          token: input.token,
          createdAt: new Date().toISOString(),
          fileReference: input.fileReference,
          emailRecipientName: input.emailRecipientName,
          emailRecipientEmail: input.emailRecipientEmail,
          emailSubject: input.emailSubject,
          emailBody: input.emailBody,
          intakeUrl: input.intakeUrl,
          demoDelivery: input.demoDelivery,
          intake: input.intake,
          status: 'pending_client',
          clientSubmittedAt: null,
          submittedIntake: null,
        }
        setState((prev) => {
          const intakeLeads = upsertIntakeLeadByToken(prev.intakeLeads, lead)
          persistIntakeLeads(intakeLeads)
          return { ...prev, intakeLeads }
        })
      },
      submitDemoIntakeLead: (token, intake) => {
        if (!demoClientIntakeIsValid(intake)) return
        if (propertyTaxTaxYearError(intake.propertyTaxIssue, intake.propertyAddress)) return
        const at = new Date().toISOString()
        setState((prev) => {
          const lead = prev.intakeLeads.find((l) => l.token === token)
          if (!lead) return prev

          const normalizedIntake: DemoIntakeSnapshot = {
            ...intake,
            transactionRole: intake.transactionRole ?? 'buyer',
            transactionRoleOther: intake.transactionRole === 'other' ? intake.transactionRoleOther ?? '' : '',
          }
          const buyerSide = normalizedIntake.transactionRole === 'buyer' || normalizedIntake.transactionRole === 'both'

          const intakeLeads = prev.intakeLeads.map((l) =>
            l.token === token
              ? { ...l, status: 'submitted' as const, submittedIntake: normalizedIntake, clientSubmittedAt: at }
              : l
          )

          const clients = lead.linkedClientId
            ? prev.clients.map((client) =>
                client.id === lead.linkedClientId && !client.deletedAt
                  ? {
                      ...client,
                      full_name: normalizedIntake.clientName.trim() || client.full_name,
                      email: normalizedIntake.clientEmail.trim() || client.email,
                      phone: normalizedIntake.clientPhone.trim() || client.phone,
                    }
                  : client
              )
            : prev.clients

          const matters = lead.linkedMatterFileId
            ? prev.matters.map((matter) => {
                if (matter.file_id !== lead.linkedMatterFileId || matter.deletedAt) return matter

                const buyerName =
                  normalizedIntake.transactionRole === 'buyer' || normalizedIntake.transactionRole === 'both'
                    ? normalizedIntake.clientName.trim() || matter.buyer.name
                    : matter.buyer.name
                const sellerName =
                  normalizedIntake.transactionRole === 'seller' || normalizedIntake.transactionRole === 'both'
                    ? normalizedIntake.clientName.trim() || matter.seller.name
                    : matter.seller.name
                const buyerEmail =
                  normalizedIntake.transactionRole === 'buyer' || normalizedIntake.transactionRole === 'both'
                    ? normalizedIntake.clientEmail.trim() || matter.buyerEmail
                    : matter.buyerEmail
                const sellerEmail =
                  normalizedIntake.transactionRole === 'seller' || normalizedIntake.transactionRole === 'both'
                    ? normalizedIntake.clientEmail.trim() || matter.sellerEmail
                    : matter.sellerEmail
                const buyerPhone =
                  normalizedIntake.transactionRole === 'buyer' || normalizedIntake.transactionRole === 'both'
                    ? normalizedIntake.clientPhone.trim() || matter.buyerPhone
                    : matter.buyerPhone
                const sellerPhone =
                  normalizedIntake.transactionRole === 'seller' || normalizedIntake.transactionRole === 'both'
                    ? normalizedIntake.clientPhone.trim() || matter.sellerPhone
                    : matter.sellerPhone

                let specialNotes = matter.specialNotes
                specialNotes = upsertSpecialNotesLine(
                  specialNotes,
                  'Other Title',
                  normalizedIntake.transactionRole === 'other' ? normalizedIntake.transactionRoleOther : ''
                )
                specialNotes = upsertSpecialNotesLine(
                  specialNotes,
                  "Title's Name",
                  normalizedIntake.transactionRole === 'other' ? normalizedIntake.clientName : ''
                )

                return {
                  ...matter,
                  matter_type: normalizedIntake.matterType.trim() || matter.matter_type,
                  property: {
                    ...matter.property,
                    address: normalizedIntake.propertyAddress.trim() || matter.property.address,
                    county: normalizedIntake.county.trim() || matter.property.county,
                  },
                  buyer: {
                    ...matter.buyer,
                    name: buyerName,
                    email: buyerEmail,
                    phone: buyerPhone,
                    ...(buyerSide && normalizedIntake.buyerType ? { type: normalizedIntake.buyerType } : {}),
                  },
                  seller: {
                    ...matter.seller,
                    name: sellerName,
                    email: sellerEmail,
                    phone: sellerPhone,
                  },
                  transactionType: inferTransactionTypeFromIntake(normalizedIntake),
                  buyerEmail,
                  buyerPhone,
                  sellerEmail,
                  sellerPhone,
                  possessionDate: normalizedIntake.targetClosingDate.trim() || matter.possessionDate,
                  specialNotes,
                  key_dates: {
                    ...matter.key_dates,
                    closing_date: normalizedIntake.targetClosingDate.trim() || matter.key_dates.closing_date,
                  },
                }
              })
            : prev.matters

          persistIntakeLeads(intakeLeads)
          return { ...prev, intakeLeads, clients, matters }
        })
      },
      patchIntakeLead: (leadId, patch) => {
        setState((prev) => {
          const intakeLeads = prev.intakeLeads.map((l) => (l.id === leadId ? { ...l, ...patch } : l))
          persistIntakeLeads(intakeLeads)
          return { ...prev, intakeLeads }
        })
      },
      createDemoClientIfNotExists: (input) => {
        const linkedMatterId =
          input.linkMatterFileId
            ? state.matters.find((x) => x.file_id === input.linkMatterFileId && !x.deletedAt)?.id ?? null
            : null
        const active = state.clients.filter((c) => !c.deletedAt)
        const existing = findExistingDemoClient(active, {
          email: input.email,
          full_name: input.full_name,
          phone: input.phone,
        })

        if (existing) {
          const client =
            linkedMatterId && !existing.linked_matter_ids.includes(linkedMatterId)
              ? { ...existing, linked_matter_ids: [...existing.linked_matter_ids, linkedMatterId] }
              : existing
          if (client !== existing) {
            setState((prev) => {
              const clients = prev.clients.map((c) => (c.id === existing.id ? client : c))
              persistDemoClients(clients)
              return { ...prev, clients }
            })
          }
          return { created: false, client }
        }

        const ts = Date.now()
        const client: DemoClient = {
          id: `client-${ts}`,
          full_name: input.full_name,
          email: input.email.trim() || `client-${ts}@demo.example`,
          phone: input.phone,
          kyc_status: 'pending',
          type: 'individual',
          linked_matter_ids: linkedMatterId ? [linkedMatterId] : [],
          created_at: new Date().toISOString(),
          deletedAt: null,
        }
        setState((prev) => {
          const clients = [...prev.clients, client]
          persistDemoClients(clients)
          return { ...prev, clients }
        })
        return { created: true, client }
      },
      linkDemoClientToMatterByFileId: (clientId, fileId) => {
        setState((prev) => {
          const matterId = prev.matters.find((m) => m.file_id === fileId && !m.deletedAt)?.id
          if (!matterId) return prev
          const clients = prev.clients.map((client) =>
            client.id === clientId && !client.deletedAt && !client.linked_matter_ids.includes(matterId)
              ? { ...client, linked_matter_ids: [...client.linked_matter_ids, matterId] }
              : client
          )
          persistDemoClients(clients)
          return {
            ...prev,
            clients,
          }
        })
      },
      initFinCENReport: (matterId) => {
        setState((prev) => {
          const matter = prev.matters.find((m) => m.id === matterId && !m.deletedAt)
          if (!matter || matter.fincen) return prev

          const closing = matter.key_dates?.closing_date ?? ''
          let retentionDeadline: string | null = null
          if (closing) {
            const d = new Date(`${closing}T00:00:00`)
            if (!Number.isNaN(d.getTime())) {
              d.setFullYear(d.getFullYear() + 5)
              retentionDeadline = d.toISOString().slice(0, 10)
            }
          }

          let fincen: DemoFinCEN = {
            reportStatus: 'not_started',
            completedFields: 0,
            reportingParty: {
              firmName: prev.demoFirm.name,
              firmAddress: prev.demoFirm.office_location,
              firmEin: '',
              filingAttorney: matter.assignedAttorney,
            },
            propertyInfo: {
              purchaserEntityName: matter.buyer.name,
              purchaserEntityType: '',
              purchaserEin: '',
              stateOfFormation: '',
              paymentMethods: [],
              totalCashAmount: String(matter.purchasePrice ?? ''),
            },
            beneficialOwners: [],
            certRequest: null,
            retentionDeadline,
          }
          fincen = recomputeFinCEN(fincen)

          return {
            ...prev,
            matters: prev.matters.map((m) => (m.id === matterId ? { ...m, fincen } : m)),
          }
        })
      },
      updateFinCENReportingParty: (matterId, patch) => {
        setState((prev) => ({
          ...prev,
          matters: prev.matters.map((matter) => {
            if (matter.id !== matterId || matter.deletedAt || !matter.fincen) return matter
            const nextFincen = recomputeFinCEN({
              ...matter.fincen,
              reportingParty: { ...matter.fincen.reportingParty, ...patch },
            })
            return { ...matter, fincen: nextFincen }
          }),
        }))
      },
      updateFinCENPropertyInfo: (matterId, patch) => {
        setState((prev) => ({
          ...prev,
          matters: prev.matters.map((matter) => {
            if (matter.id !== matterId || matter.deletedAt || !matter.fincen) return matter
            const nextFincen = recomputeFinCEN({
              ...matter.fincen,
              propertyInfo: { ...matter.fincen.propertyInfo, ...patch },
            })
            return { ...matter, fincen: nextFincen }
          }),
        }))
      },
      updateFinCENData: (matterId, patch) => {
        setState((prev) => ({
          ...prev,
          matters: prev.matters.map((matter) => {
            if (matter.id !== matterId || matter.deletedAt || !matter.fincen) return matter
            const rp = patch.reportingParty
              ? { ...matter.fincen.reportingParty, ...patch.reportingParty }
              : matter.fincen.reportingParty
            const pi = patch.propertyInfo
              ? { ...matter.fincen.propertyInfo, ...patch.propertyInfo }
              : matter.fincen.propertyInfo
            let nextFincen: DemoFinCEN = {
              ...matter.fincen,
              ...patch,
              reportingParty: rp,
              propertyInfo: pi,
              beneficialOwners: patch.beneficialOwners ?? matter.fincen.beneficialOwners,
            }
            nextFincen = recomputeFinCEN(nextFincen)
            return { ...matter, fincen: nextFincen }
          }),
        }))
      },
      addFinCENBeneficialOwner: (matterId) => {
        const owner: FinCENBeneficialOwner = {
          id: `bo-${Date.now()}`,
          fullName: '',
          dob: '',
          address: '',
          citizenship: '',
          tin: '',
          govIdType: '',
          govIdNumber: '',
          govIdIssuer: '',
          certifiedAt: null,
        }
        setState((prev) => ({
          ...prev,
          matters: prev.matters.map((matter) => {
            if (matter.id !== matterId || matter.deletedAt || !matter.fincen) return matter
            const nextFincen = recomputeFinCEN({
              ...matter.fincen,
              beneficialOwners: [...matter.fincen.beneficialOwners, owner],
            })
            return { ...matter, fincen: nextFincen }
          }),
        }))
      },
      updateFinCENBeneficialOwner: (matterId, ownerId, patch) => {
        setState((prev) => ({
          ...prev,
          matters: prev.matters.map((matter) => {
            if (matter.id !== matterId || matter.deletedAt || !matter.fincen) return matter
            const nextFincen = recomputeFinCEN({
              ...matter.fincen,
              beneficialOwners: matter.fincen.beneficialOwners.map((owner) =>
                owner.id === ownerId ? { ...owner, ...patch } : owner
              ),
            })
            return { ...matter, fincen: nextFincen }
          }),
        }))
      },
      removeFinCENBeneficialOwner: (matterId, ownerId) => {
        setState((prev) => ({
          ...prev,
          matters: prev.matters.map((matter) => {
            if (matter.id !== matterId || matter.deletedAt || !matter.fincen) return matter
            const nextFincen = recomputeFinCEN({
              ...matter.fincen,
              beneficialOwners: matter.fincen.beneficialOwners.filter((owner) => owner.id !== ownerId),
            })
            return { ...matter, fincen: nextFincen }
          }),
        }))
      },
      registerFinCENCertRequest: ({ matterId, recipientName, recipientEmail }) => {
        if (fincenCertRecipientEmailError(recipientEmail)) {
          return { token: '', certUrl: '' }
        }
        const token = `fincen-cert-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
        const certUrl = `/demo/fincen-cert/${token}`
        const reqId = `fincen-cert-req-${Date.now()}`
        const idKey = normalizeFinCenMatterKey(matterId)
        const req: DemoFinCENCertRequest = {
          id: reqId,
          token,
          matterId: idKey,
          createdAt: new Date().toISOString(),
          recipientName,
          recipientEmail,
          certUrl,
          status: 'pending_client',
          submittedAt: null,
          submittedOwners: null,
        }
        setState((prev) => {
          const nextRequests = [
            ...prev.fincenCertRequests.filter(
              (r) => !(fincenRequestMatchesMatter(r, idKey) && r.status === 'pending_client')
            ),
            req,
          ]
          persistFinCENCertRequests(nextRequests)
          const nextMatters = prev.matters
            .filter((m): m is DemoMatter => m != null && typeof m.id === 'string')
            .map((m) => {
              if (normalizeFinCenMatterKey(m.id) !== idKey || !m.fincen) return m
              return { ...m, fincen: { ...m.fincen, certRequest: req } }
            })
          queueMicrotask(() => persistDemoMatters(nextMatters))
          return {
            ...prev,
            fincenCertRequests: nextRequests,
            matters: nextMatters,
          }
        })
        return { token, certUrl }
      },
      submitFinCENCert: (token, owners) => {
        const sandboxOwners: FinCENBeneficialOwner[] = []
        for (const owner of owners) {
          const tin = normalizeSandboxTin(owner.tin)
          if (!tin) return
          sandboxOwners.push({ ...owner, tin })
        }
        const submittedAt = new Date().toISOString()
        const ownersWithTimestamp: FinCENBeneficialOwner[] = sandboxOwners.map((owner) => ({
          ...owner,
          id:
            owner.id?.trim() && owner.id.trim().length > 0
              ? owner.id
              : `bo-cert-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          certifiedAt: submittedAt,
        }))
        const submittedIds = new Set(ownersWithTimestamp.map((o) => o.id))

        setState((prev) => {
          let requests = prev.fincenCertRequests
          let certRequest = requests.find((r) => r.token === token)
          if (!certRequest) {
            const fromStorage = readFinCENCertRequestFromStorage(token)
            if (!fromStorage) return prev
            requests = [...requests, fromStorage]
            certRequest = requests.find((r) => r.token === token)
            if (!certRequest) return prev
          }

          const matterIdKey = normalizeFinCenMatterKey(certRequest.matterId)
          const updatedReq: DemoFinCENCertRequest = {
            ...certRequest,
            matterId: matterIdKey,
            status: 'submitted',
            submittedAt,
            submittedOwners: ownersWithTimestamp,
          }
          const nextRequests = normalizeFinCENCertRequestsMatterIds(
            requests.map((req) => (req.token === token ? updatedReq : req))
          )
          persistFinCENCertRequests(nextRequests)

          const nextMatters = prev.matters
            .filter((m): m is DemoMatter => m != null && typeof m.id === 'string')
            .map((matter) => {
              if (normalizeFinCenMatterKey(matter.id) !== matterIdKey || matter.deletedAt || !matter.fincen)
                return matter
              try {
                const existingOwners = matter.fincen.beneficialOwners ?? []
                const retained = existingOwners.filter((o) => o.certifiedAt && !submittedIds.has(o.id))
                const mergedOwners = [...retained, ...ownersWithTimestamp]
                let nextFincen: DemoFinCEN = {
                  ...matter.fincen,
                  beneficialOwners: mergedOwners,
                  certRequest: matter.fincen.certRequest
                    ? { ...matter.fincen.certRequest, ...updatedReq }
                    : updatedReq,
                }
                nextFincen = recomputeFinCEN(nextFincen)
                return { ...matter, fincen: nextFincen }
              } catch {
                return matter
              }
            })
          queueMicrotask(() => persistDemoMatters(nextMatters))
          return {
            ...prev,
            fincenCertRequests: nextRequests,
            matters: nextMatters,
          }
        })
      },
      getFinCENCertByToken: (token) => state.fincenCertRequests.find((r) => r.token === token),
      cancelPendingFinCENCert: (matterId) => {
        setState((prev) => {
          const idKey = normalizeFinCenMatterKey(matterId)
          const matter = prev.matters
            .filter((m): m is DemoMatter => m != null && typeof m.id === 'string')
            .find((m) => normalizeFinCenMatterKey(m.id) === idKey && !m.deletedAt)
          const tok = matter?.fincen?.certRequest?.token
          if (!tok || matter?.fincen?.certRequest?.status !== 'pending_client') return prev
          const nextRequests = prev.fincenCertRequests.filter((r) => r.token !== tok)
          persistFinCENCertRequests(nextRequests)
          const nextMatters = prev.matters
            .filter((m): m is DemoMatter => m != null && typeof m.id === 'string')
            .map((m) => {
              if (normalizeFinCenMatterKey(m.id) !== idKey || !m.fincen || m.fincen.certRequest?.token !== tok)
                return m
              return { ...m, fincen: { ...m.fincen, certRequest: null } }
            })
          queueMicrotask(() => persistDemoMatters(nextMatters))
          return {
            ...prev,
            fincenCertRequests: nextRequests,
            matters: nextMatters,
          }
        })
      },
      createDemoMatter: (input) => {
        const ymd = (dt: Date) => dt.toISOString().slice(0, 10)
        const addDays = (date: Date, days: number) => new Date(date.getTime() + days * 24 * 60 * 60 * 1000)
        let createdInfo: { matterId: string; fileId: string } | null = null

        setState((prev) => {
          const ts = Date.now()
          const staff = prev.staff
          const attorney =
            staff.find((s) => s.role.toLowerCase().includes('attorney'))?.full_name ?? staff[0]?.full_name ?? ''
          const paralegal =
            staff.find((s) => s.role.toLowerCase().includes('paralegal'))?.full_name ?? staff[1]?.full_name ?? attorney

          const closingDate = input.closing_date || ymd(new Date())
          const closingDt = new Date(`${closingDate}T00:00:00`)
          const safeClosing = Number.isNaN(closingDt.getTime()) ? ymd(new Date()) : closingDate

          const contractDate = ymd(addDays(new Date(`${safeClosing}T00:00:00`), -24))
          const inspectionDeadline = ymd(addDays(new Date(`${safeClosing}T00:00:00`), -9))
          const financingDeadline = ymd(addDays(new Date(`${safeClosing}T00:00:00`), -7))
          const titleCommitmentDeadline = ymd(addDays(new Date(`${safeClosing}T00:00:00`), -5))
          const possessionDate = safeClosing
          const fileOpenedDate = ymd(addDays(new Date(`${safeClosing}T00:00:00`), -24))

          const financingType =
            input.matter_type === 'Cash Residential Purchase' ? 'Cash' : input.matter_type === 'Residential Purchase - New File' ? 'FHA' : 'Conventional'
          const loanNumber = financingType === 'Cash' ? '' : `LN-${safeClosing.slice(0, 4)}-${Math.floor(10000 + Math.random() * 90000)}`
          const lenderName = financingType === 'Cash' ? '' : 'Demo Lender'
          const lenderEmail = financingType === 'Cash' ? '' : 'lender@demo.example'

          const normalizeEmail = (name: string, fallback: string) => {
            const safe = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '.').replace(/^\.+/, '').replace(/\.+$/, '')
            return `${safe || fallback}@demo.example`
          }

          const buyerName = input.buyer_name.trim()
          const sellerName = input.seller_name.trim()
          const buyerEmail = input.buyer_email?.trim() || (buyerName ? normalizeEmail(buyerName, 'buyer') : '')
          const buyerPhone = input.buyer_phone?.trim() || ''
          const sellerEmail = sellerName ? normalizeEmail(sellerName, 'seller') : ''
          const sellerPhone = ''

          const hoaFlag = input.property_type === 'Condo' || input.property_type === 'Townhouse'

          const tasks: DemoMatter['tasks'] = [
            { id: `t-${ts}-1`, title: 'Receive executed contract', status: 'not_started', deletedAt: null },
            { id: `t-${ts}-2`, title: 'Open file & send welcome email', status: 'not_started', deletedAt: null },
            { id: `t-${ts}-3`, title: 'Order title search', status: 'not_started', deletedAt: null },
            { id: `t-${ts}-4`, title: 'Order municipal lien/search', status: 'not_started', deletedAt: null },
            { id: `t-${ts}-5`, title: 'Request payoff from seller lender', status: 'not_started', deletedAt: null },
            { id: `t-${ts}-6`, title: 'Prepare Closing Disclosure/ALTA', status: 'not_started', deletedAt: null },
            { id: `t-${ts}-7`, title: 'Schedule signing', status: 'not_started', deletedAt: null },
          ]

          const status = 'Intake' as const

          const buyerId = `buyer-${ts}-1`
          const sellerId = `seller-${ts}-1`
          const matterId = `matter-${ts}`

          const nextMatter: DemoMatter = {
            id: matterId,
            file_id: input.file_id,
            status,
            deletedAt: null,
            matter_type: input.matter_type,
            portal_token: `demo-portal-${matterId}`,
            property: {
              address: input.property_address,
              county: input.county,
              property_type: input.property_type,
            },
            buyer: {
              id: buyerId,
              name: buyerName,
              type: input.buyer_type ?? 'individual',
              email: buyerEmail,
              phone: buyerPhone,
            },
            seller: {
              id: sellerId,
              name: sellerName,
              type: 'individual',
              email: sellerEmail,
              phone: sellerPhone,
            },
            transactionType: input.transactionType,
            purchasePrice: input.purchasePrice,
            financingType,
            loanNumber,
            lenderName,
            lenderEmail,
            buyerEmail,
            buyerPhone,
            sellerEmail,
            sellerPhone,
            buyerAgent: 'Demo Agent',
            listingAgent: 'Demo Listing Agent',
            assignedAttorney: attorney,
            assignedParalegal: paralegal,
            contractDate,
            inspectionDeadline,
            financingDeadline,
            titleCommitmentDeadline,
            possessionDate,
            fileOpenedDate,
            hoaFlag,
            referralSource: 'Demo mode',
            specialNotes: input.special_notes?.trim() ?? '',
            sellerOccupancy: 'unknown',
            contractFormVersion: defaultContractFormVersionForNewMatter(input.property_type, localYmd()),
            key_dates: {
              effective_date: contractDate,
              inspection_deadline: inspectionDeadline,
              loan_approval_deadline: financingDeadline,
              closing_date: safeClosing,
            },
            tasks,
            timeline: [
              {
                id: `e-${ts}-1`,
                at: `${fileOpenedDate} 09:00`,
                note: 'File opened in demo mode.',
                deletedAt: null,
              },
            ],
            ...(input.propertyTaxIssue ? { propertyTaxIssue: input.propertyTaxIssue } : {}),
            ...(input.transactionContext ? { transactionContext: input.transactionContext } : {}),
          }

          createdInfo = { matterId: nextMatter.id, fileId: nextMatter.file_id }

          const condoDiligenceByMatterId =
            isCondoDiligenceEligible(nextMatter) && !prev.condoDiligenceByMatterId[nextMatter.id]
              ? { ...prev.condoDiligenceByMatterId, [nextMatter.id]: buildDefaultCondoDiligence() }
              : prev.condoDiligenceByMatterId

          const assignedStaffId =
            staff.find((s) => s.role.toLowerCase().includes('attorney'))?.id ??
            staff.find((s) => s.role.toLowerCase().includes('paralegal'))?.id ??
            staff[0]?.id ??
            ''

          const newCalendarEvents = buildCalendarEventsForNewMatter({
            matterId: nextMatter.id,
            fileId: nextMatter.file_id,
            closingDate: safeClosing,
            financingDeadline,
            inspectionDeadline,
            financingType,
            assignedStaffId,
            ts,
            propertyAddress: nextMatter.property.address,
          })

          return {
            ...prev,
            matters: [...prev.matters, nextMatter],
            condoDiligenceByMatterId,
            calendarEvents: [...prev.calendarEvents, ...newCalendarEvents],
          }
        })
        if (createdInfo) input.onCreated?.(createdInfo)
      },
      addDemoDocument: (input) => {
        setState((prev) => {
          const documents = appendDemoDocumentIfValid(prev.documents, input)
          if (documents === prev.documents) return prev
          return { ...prev, documents }
        })
      },
      addDemoDocumentRequest: (input) => {
        setState((prev) => {
          const documentRequests = appendDemoDocumentRequestIfValid(prev.documentRequests, input)
          if (documentRequests === prev.documentRequests) return prev
          // Persist immediately so a refresh or portal visit cannot drop the new request.
          persistDemoDocumentRequests(documentRequests)
          return { ...prev, documentRequests }
        })
      },
      createClientDocumentRequest: (input) => {
        let succeeded = false
        setState((prev) => {
          const documentRequests = createStaffClientDocumentRequest(
            prev.matters,
            prev.documentRequests,
            prev.staff,
            input,
          )
          if (documentRequests === prev.documentRequests) return prev
          succeeded = true
          persistDemoDocumentRequests(documentRequests)
          return { ...prev, documentRequests }
        })
        return succeeded
      },

      editClientDocumentRequest: (input) => {
        let succeeded = false
        setState((prev) => {
          const documentRequests = applyClientDocumentRequestEdit(
            prev.documentRequests,
            prev.matters,
            input,
          )
          if (documentRequests === prev.documentRequests) return prev
          succeeded = true
          persistDemoDocumentRequests(documentRequests)
          return { ...prev, documentRequests }
        })
        return succeeded
      },

      cancelClientDocumentRequest: (input) => {
        let succeeded = false
        setState((prev) => {
          const documentRequests = applyCancelClientDocumentRequest(
            prev.documentRequests,
            prev.matters,
            prev.staff,
            input,
          )
          if (documentRequests === prev.documentRequests) return prev
          succeeded = true
          // A cancelled request must disappear from the client portal even if the page reloads immediately.
          persistDemoDocumentRequests(documentRequests)
          return { ...prev, documentRequests }
        })
        return succeeded
      },

      reactivateClientDocumentRequest: (input) => {
        let succeeded = false
        setState((prev) => {
          const documentRequests = applyReactivateClientDocumentRequest(
            prev.documentRequests,
            prev.matters,
            prev.staff,
            input,
          )
          if (documentRequests === prev.documentRequests) return prev
          succeeded = true
          persistDemoDocumentRequests(documentRequests)
          return { ...prev, documentRequests }
        })
        return succeeded
      },
      fulfillDemoDocumentRequest: (input) => {
        let succeeded = false
        setState((prev) => {
          // Demo-mode fallback uploader for portal-simulated uploads.
          const uploadedByStaffId = prev.staff[0]?.id ?? ''
          if (!uploadedByStaffId.trim()) return prev
          const result = attemptClientDocumentRequestUpload(
            prev.matters,
            prev.documents,
            prev.documentRequests,
            {
              portalToken: input.portal_token,
              requestId: input.request_id,
              fileName: input.file_name,
              uploadedByStaffId,
            },
          )
          if (!result.ok) return prev
          succeeded = true
          // Write both slices immediately so a quick portal → staff navigation cannot
          // persist the new document while the matching request is still unfulfilled.
          persistDemoDocuments(result.documents)
          persistDemoDocumentRequests(result.documentRequests)
          return {
            ...prev,
            documents: result.documents,
            documentRequests: result.documentRequests,
          }
        })
        return succeeded
      },
      acknowledgeClientUploadReceipt: (requestId) => {
        // Compute eligibility against current state first so the boolean return is not a
        // setState updater side effect (Strict Mode may double-invoke updaters).
        const staffId = state.staff[0]?.id ?? ''
        const request = state.documentRequests.find((r) => r.id === requestId)
        const documentId = request?.fulfilled_document_id ?? ''
        const preview = recordDocumentRequestReceiptReview(
          state.matters,
          state.documents,
          state.documentRequests,
          { requestId, documentId, staffId },
        )
        if (preview === state.documentRequests) return false
        setState((prev) => {
          const nextStaffId = prev.staff[0]?.id ?? ''
          const nextRequest = prev.documentRequests.find((r) => r.id === requestId)
          const nextDocumentId = nextRequest?.fulfilled_document_id ?? ''
          const documentRequests = recordDocumentRequestReceiptReview(
            prev.matters,
            prev.documents,
            prev.documentRequests,
            { requestId, documentId: nextDocumentId, staffId: nextStaffId },
          )
          if (documentRequests === prev.documentRequests) return prev
          persistDemoDocumentRequests(documentRequests)
          return { ...prev, documentRequests }
        })
        return true
      },
      recordDocumentRequestReceiptReview: (requestId, documentId) => {
        let succeeded = false
        setState((prev) => {
          const staffId = prev.staff[0]?.id ?? ''
          const request = prev.documentRequests.find((r) => r.id === requestId)
          const resolvedDocumentId = (documentId ?? request?.fulfilled_document_id ?? '').trim()
          const documentRequests = recordDocumentRequestReceiptReview(
            prev.matters,
            prev.documents,
            prev.documentRequests,
            { requestId, documentId: resolvedDocumentId, staffId },
          )
          if (documentRequests === prev.documentRequests) return prev
          succeeded = true
          persistDemoDocumentRequests(documentRequests)
          return { ...prev, documentRequests }
        })
        return succeeded
      },
      markDocumentRequestNeedsFollowUp: (requestId, note) => {
        let succeeded = false
        setState((prev) => {
          const staffId = prev.staff[0]?.id ?? ''
          const documentRequests = markDocumentRequestNeedsFollowUp(
            prev.matters,
            prev.documentRequests,
            prev.staff,
            { requestId, staffId, note },
          )
          if (documentRequests === prev.documentRequests) return prev
          succeeded = true
          persistDemoDocumentRequests(documentRequests)
          return { ...prev, documentRequests }
        })
        return succeeded
      },
      clearDocumentRequestNeedsFollowUp: (requestId) => {
        let succeeded = false
        setState((prev) => {
          const documentRequests = clearDocumentRequestNeedsFollowUp(prev.matters, prev.documentRequests, {
            requestId,
          })
          if (documentRequests === prev.documentRequests) return prev
          succeeded = true
          persistDemoDocumentRequests(documentRequests)
          return { ...prev, documentRequests }
        })
        return succeeded
      },
      linkClientUploadToDocumentRequest: (documentId, requestId) => {
        let succeeded = false
        setState((prev) => {
          const result = tryLinkClientUploadToDocumentRequest(
            prev.matters,
            prev.documents,
            prev.documentRequests,
            { documentId, requestId },
          )
          if (!result.ok) return prev
          succeeded = true
          persistDemoDocumentRequests(result.documentRequests)
          return { ...prev, documentRequests: result.documentRequests }
        })
        return succeeded
      },
      addMatterReviewTask: (input) => {
        setState((prev) => {
          const matterReviewTasks = appendDemoMatterReviewTaskIfValid(prev.matterReviewTasks, input)
          if (matterReviewTasks === prev.matterReviewTasks) return prev
          const created = matterReviewTasks[matterReviewTasks.length - 1]
          const activity = created ? buildCondoDiligenceActivityForTaskCreated(created) : null
          const condoDiligenceActivities = appendCondoDiligenceActivityIfValid(
            prev.condoDiligenceActivities,
            activity,
          )
          return { ...prev, matterReviewTasks, condoDiligenceActivities }
        })
      },
      updateMatterReviewTaskStatus: (taskId, status) => {
        setState((prev) => {
          const before = prev.matterReviewTasks.find((t) => t.id === taskId)
          const matterReviewTasks = patchDemoMatterReviewTaskStatus(prev.matterReviewTasks, taskId, status)
          if (matterReviewTasks === prev.matterReviewTasks) return prev
          const after = matterReviewTasks.find((t) => t.id === taskId)
          const activity = buildCondoDiligenceActivityForStatusTransition(before, after)
          const condoDiligenceActivities = appendCondoDiligenceActivityIfValid(
            prev.condoDiligenceActivities,
            activity,
          )
          return { ...prev, matterReviewTasks, condoDiligenceActivities }
        })
      },
      updateMatterReviewTasksStatus: (taskIds, status) => {
        let updatedCount = 0
        setState((prev) => {
          const result = patchDemoMatterReviewTasksStatus(prev.matterReviewTasks, taskIds, status)
          updatedCount = result.updatedCount
          if (result.tasks === prev.matterReviewTasks) return prev
          const condoDiligenceActivities = appendCondoDiligenceActivitiesForBulkStatusTransition(
            prev.condoDiligenceActivities,
            prev.matterReviewTasks,
            result.tasks,
            result.updatedTaskIds,
          )
          return { ...prev, matterReviewTasks: result.tasks, condoDiligenceActivities }
        })
        return updatedCount
      },
      listMatterReviewTasksForMatter: (matterId) =>
        listCondoDiligenceSummaryReviewTasks(state.matterReviewTasks, matterId),
      getCondoDiligence: (matterId) => {
        const id = matterId.trim()
        if (!id) return undefined
        return state.condoDiligenceByMatterId[id]
      },
      ensureCondoDiligence: (matterId) => {
        const id = matterId.trim()
        if (!id) return
        setState((prev) => {
          if (prev.condoDiligenceByMatterId[id]) return prev
          const matter = prev.matters.find((m) => m.id === id && !m.deletedAt)
          if (!matter || !isCondoDiligenceEligible(matter)) return prev
          return {
            ...prev,
            condoDiligenceByMatterId: {
              ...prev.condoDiligenceByMatterId,
              [id]: buildDefaultCondoDiligence(),
            },
          }
        })
      },
      patchCondoDiligence: (matterId, patch) => {
        const id = matterId.trim()
        if (!id) return
        setState((prev) => {
          const existing = prev.condoDiligenceByMatterId[id]
          if (!existing) return prev
          const definedEntries = Object.fromEntries(
            Object.entries(patch).filter(([, v]) => v !== undefined),
          ) as Partial<DemoCondoDiligence>
          const {
            estoppelReview: estoppelPatch,
            sirsMilestoneReview: sirsPatch,
            associationFinancialReview: financialPatch,
            associationRecordsGovernanceReview: governancePatch,
            disclosurePackageReview: disclosurePatch,
            questionnaireLenderReview: questionnairePatch,
            unitClosingDependenciesReview: unitClosingPatch,
            lawyerReviewCheckpoint: lawyerCheckpointPatch,
            ...restPatch
          } = definedEntries
          const nextBase: DemoCondoDiligence = {
            ...existing,
            ...restPatch,
            updated_at: new Date().toISOString(),
          }
          if ('estoppelReview' in definedEntries) {
            nextBase.estoppelReview = estoppelPatch
              ? {
                  ...normalizeCondoEstoppelReview(existing.estoppelReview),
                  ...estoppelPatch,
                }
              : undefined
          }
          if ('sirsMilestoneReview' in definedEntries) {
            nextBase.sirsMilestoneReview = sirsPatch
              ? {
                  ...normalizeCondoSirsMilestoneReview(existing.sirsMilestoneReview),
                  ...sirsPatch,
                }
              : undefined
          }
          if ('associationFinancialReview' in definedEntries) {
            nextBase.associationFinancialReview = financialPatch
              ? {
                  ...normalizeCondoAssociationFinancialReview(existing.associationFinancialReview),
                  ...financialPatch,
                }
              : undefined
          }
          if ('associationRecordsGovernanceReview' in definedEntries) {
            nextBase.associationRecordsGovernanceReview = governancePatch
              ? {
                  ...normalizeCondoAssociationRecordsGovernanceReview(existing.associationRecordsGovernanceReview),
                  ...governancePatch,
                }
              : undefined
          }
          if ('disclosurePackageReview' in definedEntries) {
            nextBase.disclosurePackageReview = disclosurePatch
              ? {
                  ...normalizeCondoDisclosurePackageReview(existing.disclosurePackageReview),
                  ...disclosurePatch,
                }
              : undefined
          }
          if ('questionnaireLenderReview' in definedEntries) {
            nextBase.questionnaireLenderReview = questionnairePatch
              ? {
                  ...normalizeCondoQuestionnaireLenderReview(existing.questionnaireLenderReview),
                  ...questionnairePatch,
                }
              : undefined
          }
          if ('unitClosingDependenciesReview' in definedEntries) {
            nextBase.unitClosingDependenciesReview = unitClosingPatch
              ? {
                  ...normalizeCondoUnitClosingDependenciesReview(existing.unitClosingDependenciesReview),
                  ...unitClosingPatch,
                }
              : undefined
          }
          if ('lawyerReviewCheckpoint' in definedEntries) {
            nextBase.lawyerReviewCheckpoint = lawyerCheckpointPatch
              ? {
                  ...normalizeCondoLawyerReviewCheckpoint(existing.lawyerReviewCheckpoint),
                  ...lawyerCheckpointPatch,
                }
              : undefined
          }
          const shouldDeriveMatterStatus =
            'requiredDocuments' in definedEntries || 'findings' in definedEntries
          const next: DemoCondoDiligence = shouldDeriveMatterStatus
            ? {
                ...nextBase,
                status: deriveCondoDiligenceMatterStatusFromChecklist({
                  requiredDocuments: nextBase.requiredDocuments,
                  findings: nextBase.findings,
                }),
              }
            : nextBase
          return {
            ...prev,
            condoDiligenceByMatterId: { ...prev.condoDiligenceByMatterId, [id]: next },
          }
        })
      },
      postClosingUndertakingsByMatterId: state.postClosingUndertakingsByMatterId,
      getPostClosingUndertakings: (matterId) => {
        const id = matterId.trim()
        if (!id) return undefined
        return state.postClosingUndertakingsByMatterId[id]
      },
      ensurePostClosingUndertakings: (matterId) => {
        const id = matterId.trim()
        if (!id) return
        setState((prev) => {
          if (prev.postClosingUndertakingsByMatterId[id]) return prev
          const matter = prev.matters.find((m) => m.id === id && !m.deletedAt)
          if (!matter) return prev
          return {
            ...prev,
            postClosingUndertakingsByMatterId: {
              ...prev.postClosingUndertakingsByMatterId,
              [id]: buildDefaultPostClosingUndertakingsReview(),
            },
          }
        })
      },
      patchPostClosingUndertakings: (matterId, patch) => {
        const id = matterId.trim()
        if (!id) return
        setState((prev) => {
          const existing = prev.postClosingUndertakingsByMatterId[id]
          if (!existing) return prev
          const next = normalizePostClosingUndertakingsReview({
            ...existing,
            ...patch,
            undertakings: Array.isArray(patch.undertakings)
              ? patch.undertakings
              : existing.undertakings,
          })
          const postClosingUndertakingsByMatterId = {
            ...prev.postClosingUndertakingsByMatterId,
            [id]: next,
          }
          persistDemoPostClosingUndertakingsReview(postClosingUndertakingsByMatterId)
          return {
            ...prev,
            postClosingUndertakingsByMatterId,
          }
        })
      },
    }
  }, [state, demoEpoch, resetDemoData])

  return <DemoContext.Provider value={value}>{children}</DemoContext.Provider>
}

export function useDemoStore() {
  const ctx = useContext(DemoContext)
  if (!ctx) {
    throw new Error('useDemoStore must be used inside DemoProvider')
  }
  return ctx
}
