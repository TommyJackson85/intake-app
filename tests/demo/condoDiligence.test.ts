import { describe, expect, it } from 'vitest'
import {
  CORE_CONDO_DILIGENCE_DOC_PACK_IDS,
  ORIGINAL_CONDO_DILIGENCE_REQUIRED_DOC_IDS,
  buildCondoDiligenceInternalReport,
  buildCondoDiligenceOperationalSummary,
  buildCondoDiligenceReviewDashboard,
  buildCondoDiligenceSummaryDraftDocumentInput,
  buildCondoDiligenceReviewMemo,
  buildCondoDiligenceReviewMemoDraftDocumentInput,
  CONDO_DILIGENCE_INTERNAL_SUMMARY_SUBTYPE,
  CONDO_DILIGENCE_REVIEW_MEMO_SUBTYPE,
  isCondoDiligenceInternalSummaryDocument,
  isCondoDiligenceReviewMemoDocument,
  listCondoDiligenceInternalSummaryDocuments,
  listCondoDiligenceReviewMemoDocuments,
  parseCondoDiligenceInternalSummaryPlainText,
  compareCondoDiligenceInternalSummaryPlainText,
  buildDefaultCondoAssociationFinancialReview,
  buildDefaultCondoAssociationRecordsGovernanceReview,
  buildDefaultCondoDiligence,
  buildDefaultCondoDisclosurePackageReview,
  buildDefaultCondoEstoppelReview,
  buildDefaultCondoQuestionnaireLenderReview,
  buildDefaultCondoSirsMilestoneReview,
  buildDefaultCondoUnitClosingDependenciesReview,
  buildCondoDiligenceFindingFollowUpTaskPrefill,
  condoDiligenceMatterStatusPresentation,
  condoDisclosurePackageCompletenessPresentation,
  condoDisclosurePackageDeliveryMethodLabel,
  condoDisclosurePackageRequestStatusPresentation,
  condoDisclosurePackageTypeLabel,
  condoEstoppelDueDateWarning,
  condoEstoppelReviewStatusPresentation,
  condoFinancialDocReviewStatusPresentation,
  condoFinancialRiskLevelPresentation,
  condoGovernanceConcernLevelPresentation,
  condoQuestionnaireApplicabilityPresentation,
  condoQuestionnaireDocumentMatchesHaystack,
  condoQuestionnaireFinancingEligibilityPresentation,
  condoQuestionnaireLenderIssueStatusPresentation,
  condoQuestionnaireStatusPresentation,
  condoRequiredDocMatchesLinkageHaystack,
  condoTitleReviewStatusPresentation,
  condoUnitClosingDependenciesDocumentMatchesHaystack,
  condoRequiredDocSavedStatusAfterLinkedSync,
  condoSirsApplicabilityPresentation,
  condoSirsDocumentStatusPresentation,
  condoSirsResultPresentation,
  condoSirsRiskLevelPresentation,
  deriveCondoDiligenceMatterStatusFromChecklist,
  deriveCondoRequiredDocumentStatus,
  formatCondoDiligenceSummaryTargetDate,
  isCondoAssociationFinancialReviewUntouched,
  isCondoAssociationRecordsGovernanceReviewUntouched,
  isCondoDiligenceUntouched,
  isCondoDiligenceEligible,
  isCondoDisclosurePackageReviewUntouched,
  isCondoEstoppelReviewUntouched,
  isCondoOrCoopMatter,
  isCondoQuestionnaireLenderReviewUntouched,
  isCondoSirsMilestoneReviewUntouched,
  isCondoUnitClosingDependenciesReviewUntouched,
  isFloridaPropertyAddress,
  listLinkableCondoDiligenceReviewTasksForFinding,
  normalizeCondoAssociationFinancialReview,
  normalizeCondoAssociationRecordsGovernanceReview,
  normalizeCondoDisclosurePackageReview,
  normalizeCondoEstoppelReview,
  normalizeCondoQuestionnaireLenderReview,
  normalizeCondoSirsMilestoneReview,
  normalizeCondoUnitClosingDependenciesReview,
  parseDemoCondoAssociationFinancialReview,
  parseDemoCondoAssociationRecordsGovernanceReview,
  parseDemoCondoDisclosurePackageReview,
  parseDemoCondoEstoppelReview,
  parseDemoCondoQuestionnaireLenderReview,
  parseDemoCondoSirsMilestoneReview,
  parseDemoCondoUnitClosingDependenciesReview,
  parseCondoDiligenceFindingLinkedReviewTaskIds,
  resolveCondoQuestionnaireFinancingEligibility,
  shouldShowCondoQuestionnaireLenderReviewForm,
  syncRequiredDocumentsFromDerivedLinkage,
  withCondoDiligenceFindingLinkedReviewTaskId,
  captureCondoLawyerReviewCheckpointCounts,
  condoLawyerReviewCheckpointStatusPresentation,
  isCondoLawyerReviewCheckpointUntouched,
  parseDemoCondoLawyerReviewCheckpoint,
  normalizeCondoLawyerReviewCheckpoint,
  buildDefaultCondoLawyerReviewCheckpoint,
} from '@/lib/demo/condoDiligence'
import type {
  DemoCondoDiligence,
  DemoDocument,
  DemoDocumentRequest,
  DemoMatter,
  DemoMatterReviewTask,
} from '@/lib/demo/types'

function matter(partial: Partial<DemoMatter> & Pick<DemoMatter, 'matter_type' | 'property'>): DemoMatter {
  return {
    id: 'm-test',
    file_id: 'FL-TEST',
    status: 'Title Search',
    deletedAt: null,
    portal_token: 'demo-portal-test',
    buyer: { id: 'b', name: 'B', email: '', phone: '' },
    seller: { id: 's', name: 'S', email: '', phone: '' },
    transactionType: 'Purchase',
    purchasePrice: 100000,
    financingType: 'Cash',
    loanNumber: '',
    lenderName: '',
    lenderEmail: '',
    buyerEmail: '',
    buyerPhone: '',
    sellerEmail: '',
    sellerPhone: '',
    buyerAgent: '',
    listingAgent: '',
    assignedAttorney: '',
    assignedParalegal: '',
    contractDate: '',
    inspectionDeadline: '',
    financingDeadline: '',
    titleCommitmentDeadline: '',
    possessionDate: '',
    fileOpenedDate: '',
    hoaFlag: false,
    referralSource: '',
    specialNotes: '',
    key_dates: {
      effective_date: '',
      inspection_deadline: '',
      loan_approval_deadline: '',
      closing_date: '2026-12-01',
    },
    tasks: [],
    timeline: [],
    ...partial,
  }
}

describe('condoDiligence', () => {
  describe('isFloridaPropertyAddress', () => {
    it('detects FL in typical demo addresses', () => {
      expect(isFloridaPropertyAddress('88 Gulf View Ct Unit 5B, Sarasota, FL 34236')).toBe(true)
    })
    it('returns false when no Florida marker', () => {
      expect(isFloridaPropertyAddress('123 Main St, Los Angeles, CA 90001')).toBe(false)
    })
    it('detects Florida when the state is spelled out', () => {
      expect(isFloridaPropertyAddress('10 Ocean Drive, Miami, Florida 33139')).toBe(true)
      expect(isFloridaPropertyAddress('10 Ocean Drive, Miami, florida')).toBe(true)
    })
  })

  describe('isCondoOrCoopMatter', () => {
    it('is true for Condo property type', () => {
      expect(
        isCondoOrCoopMatter({
          matter_type: 'Cash Residential Purchase',
          property: { address: 'x', county: 'Orange County', property_type: 'Condo' },
        }),
      ).toBe(true)
    })
    it('is true when matter_type mentions co-op', () => {
      expect(
        isCondoOrCoopMatter({
          matter_type: 'Co-op purchase',
          property: { address: 'x', county: 'x', property_type: 'Townhouse' },
        }),
      ).toBe(true)
    })
    it('is false for single-family without co-op wording', () => {
      expect(
        isCondoOrCoopMatter({
          matter_type: 'Financed Residential Purchase',
          property: { address: 'x', county: 'x', property_type: 'Single-Family Home' },
        }),
      ).toBe(false)
    })
  })

  describe('isCondoDiligenceEligible', () => {
    it('eligible for Florida condo (seed-style matter)', () => {
      expect(
        isCondoDiligenceEligible(
          matter({
            matter_type: 'Cash Residential Purchase',
            property: {
              address: '88 Gulf View Ct Unit 5B, Sarasota, FL 34236',
              county: 'Sarasota County',
              property_type: 'Condo',
            },
          }),
        ),
      ).toBe(true)
    })

    it('eligible when a condo address spells out Florida', () => {
      expect(
        isCondoDiligenceEligible(
          matter({
            matter_type: 'Cash Residential Purchase',
            property: {
              address: '10 Ocean Drive, Miami, Florida 33139',
              county: 'Miami-Dade County',
              property_type: 'Condo',
            },
          }),
        ),
      ).toBe(true)
    })

    it('not eligible: condo outside Florida', () => {
      expect(
        isCondoDiligenceEligible(
          matter({
            matter_type: 'Purchase',
            property: {
              address: '100 Bay St, Toronto, ON M5J 2R8',
              county: '',
              property_type: 'Condo',
            },
          }),
        ),
      ).toBe(false)
    })

    it('not eligible: Florida single-family', () => {
      expect(
        isCondoDiligenceEligible(
          matter({
            matter_type: 'Financed Residential Purchase',
            property: {
              address: '1427 Orange Blossom Dr, Winter Garden, FL 34787',
              county: 'Orange County',
              property_type: 'Single-Family Home',
            },
          }),
        ),
      ).toBe(false)
    })

    it('not eligible: Florida townhouse without co-op wording', () => {
      expect(
        isCondoDiligenceEligible(
          matter({
            matter_type: 'Purchase',
            property: {
              address: '1 Example Rd, Miami, FL 33101',
              county: 'Miami-Dade County',
              property_type: 'Townhouse',
            },
          }),
        ),
      ).toBe(false)
    })
  })

  describe('deriveCondoRequiredDocumentStatus', () => {
    const base = {
      matterId: 'matter-002',
      condoDocId: 'estoppel',
      storedStatus: 'outstanding' as const,
      documents: [] as Array<{
        matter_id: string
        name: string
        category: 'Compliance' | 'Contract' | 'Title' | 'Closing' | 'Post-Closing'
        document_subtype: string | null
        description: string | null
        deletedAt: string | null
      }>,
      documentRequests: [] as {
        matter_id: string
        title: string
        description: string | null
        category: 'Compliance' | 'Contract' | 'Title' | 'Closing' | 'Post-Closing'
        status: 'open' | 'fulfilled'
      }[],
    }

    it('returns received when a matter document matches the condo checklist id', () => {
      expect(
        deriveCondoRequiredDocumentStatus({
          ...base,
          documents: [
            {
              matter_id: 'matter-002',
              name: 'Condo Estoppel Certificate.pdf',
              category: 'Compliance',
              document_subtype: null,
              description: null,
              deletedAt: null,
            },
          ],
        }),
      ).toBe('received')
    })

    it('returns requested when an open document request matches', () => {
      expect(
        deriveCondoRequiredDocumentStatus({
          ...base,
          documentRequests: [
            {
              matter_id: 'matter-002',
              title: 'Please upload estoppel certificate',
              description: null,
              category: 'Compliance',
              status: 'open',
            },
          ],
        }),
      ).toBe('requested')
    })

    it('prefers received over requested when both match', () => {
      expect(
        deriveCondoRequiredDocumentStatus({
          ...base,
          documents: [
            {
              matter_id: 'matter-002',
              name: 'Estoppel.pdf',
              category: 'Title',
              document_subtype: null,
              description: null,
              deletedAt: null,
            },
          ],
          documentRequests: [
            {
              matter_id: 'matter-002',
              title: 'Estoppel still needed',
              description: null,
              category: 'Compliance',
              status: 'open',
            },
          ],
        }),
      ).toBe('received')
    })

    it('ignores fulfilled requests for linkage', () => {
      expect(
        deriveCondoRequiredDocumentStatus({
          ...base,
          documentRequests: [
            {
              matter_id: 'matter-002',
              title: 'Estoppel certificate',
              description: null,
              category: 'Compliance',
              status: 'fulfilled',
            },
          ],
        }),
      ).toBe('outstanding')
    })

    it('falls back to stored status when no document or open request matches', () => {
      expect(
        deriveCondoRequiredDocumentStatus({
          ...base,
          storedStatus: 'requested',
          documents: [
            {
              matter_id: 'matter-002',
              name: 'Random.pdf',
              category: 'Contract',
              document_subtype: null,
              description: null,
              deletedAt: null,
            },
          ],
        }),
      ).toBe('requested')
    })

    it('ignores documents for other matters', () => {
      expect(
        deriveCondoRequiredDocumentStatus({
          ...base,
          documents: [
            {
              matter_id: 'matter-001',
              name: 'Condo Estoppel Certificate.pdf',
              category: 'Compliance',
              document_subtype: null,
              description: null,
              deletedAt: null,
            },
          ],
        }),
      ).toBe('outstanding')
    })

    it('links core doc-pack rows without changing existing estoppel matching', () => {
      expect(
        deriveCondoRequiredDocumentStatus({
          ...base,
          condoDocId: 'association_financial_statements',
          documents: [
            {
              matter_id: 'matter-002',
              name: 'Association financial statements 2025.pdf',
              category: 'Compliance',
              document_subtype: null,
              description: null,
              deletedAt: null,
            },
          ],
        }),
      ).toBe('received')
      expect(
        deriveCondoRequiredDocumentStatus({
          ...base,
          condoDocId: 'estoppel',
          documents: [
            {
              matter_id: 'matter-002',
              name: 'Association financial statements 2025.pdf',
              category: 'Compliance',
              document_subtype: null,
              description: null,
              deletedAt: null,
            },
          ],
        }),
      ).toBe('outstanding')
    })
  })

  describe('condoRequiredDocSavedStatusAfterLinkedSync', () => {
    it('copies received and requested from linkage; leaves saved when linkage is outstanding', () => {
      expect(condoRequiredDocSavedStatusAfterLinkedSync('received', 'outstanding')).toBe('received')
      expect(condoRequiredDocSavedStatusAfterLinkedSync('requested', 'outstanding')).toBe('requested')
      expect(condoRequiredDocSavedStatusAfterLinkedSync('outstanding', 'received')).toBe('received')
      expect(condoRequiredDocSavedStatusAfterLinkedSync('outstanding', 'requested')).toBe('requested')
    })
  })

  describe('syncRequiredDocumentsFromDerivedLinkage', () => {
    it('updates only rows where linkage implies received or requested', () => {
      const required = buildDefaultCondoDiligence({ nowIso: () => '2026-01-01T00:00:00.000Z' }).requiredDocuments
      const next = syncRequiredDocumentsFromDerivedLinkage(required, {
        matterId: 'matter-002',
        documents: [
          {
            matter_id: 'matter-002',
            name: 'Condo Estoppel Certificate.pdf',
            category: 'Compliance',
            document_subtype: null,
            description: null,
            deletedAt: null,
          },
        ],
        documentRequests: [
          {
            matter_id: 'matter-002',
            title: 'Please upload HOA budget',
            description: null,
            category: 'Compliance',
            status: 'open',
          },
        ],
      })
      const estoppel = next.find((d) => d.id === 'estoppel')
      const budget = next.find((d) => d.id === 'current_budget')
      expect(estoppel?.status).toBe('received')
      expect(budget?.status).toBe('requested')
      expect(next.find((d) => d.id === 'milestone_inspection_summary')?.status).toBe('outstanding')
      expect(next.find((d) => d.id === 'association_financial_statements')?.status).toBe('outstanding')
    })
  })

  describe('condoRequiredDocMatchesLinkageHaystack', () => {
    it('matches milestone and SIRS phrases without cross-contamination on simple strings', () => {
      expect(condoRequiredDocMatchesLinkageHaystack('milestone inspection summary 2024', 'milestone_inspection_summary')).toBe(
        true,
      )
      expect(condoRequiredDocMatchesLinkageHaystack('SIRS / reserve study package', 'sirs_reserve_study')).toBe(true)
      expect(condoRequiredDocMatchesLinkageHaystack('milestone inspection summary 2024', 'sirs_reserve_study')).toBe(false)
    })

    it('matches core doc-pack phrases without stealing SIRS / reserve study', () => {
      expect(
        condoRequiredDocMatchesLinkageHaystack('reserve schedule / funding detail', 'reserve_schedule_funding_detail'),
      ).toBe(true)
      expect(condoRequiredDocMatchesLinkageHaystack('SIRS / reserve study package', 'reserve_schedule_funding_detail')).toBe(
        false,
      )
      expect(
        condoRequiredDocMatchesLinkageHaystack('declaration bylaws and amendments', 'declaration_bylaws_rules_amendments'),
      ).toBe(true)
      expect(
        condoRequiredDocMatchesLinkageHaystack('special assessment notice schedule', 'special_assessment_notice_schedule'),
      ).toBe(true)
      expect(
        condoRequiredDocMatchesLinkageHaystack('pending litigation and DBPR disclosure', 'litigation_claims_arbitration_dbpr'),
      ).toBe(true)
      expect(
        condoRequiredDocMatchesLinkageHaystack(
          'association approval & leasing restrictions package',
          'association_approval_leasing_restrictions',
        ),
      ).toBe(true)
      expect(
        condoRequiredDocMatchesLinkageHaystack('management company and association contacts', 'management_association_contacts'),
      ).toBe(true)
    })
  })

  describe('condoDiligenceMatterStatusPresentation', () => {
    it('returns expected labels for each matter status', () => {
      expect(condoDiligenceMatterStatusPresentation('not_started').label).toBe('Not started')
      expect(condoDiligenceMatterStatusPresentation('in_progress').label).toBe('In progress')
      expect(condoDiligenceMatterStatusPresentation('under_review').label).toBe('Under review')
      expect(condoDiligenceMatterStatusPresentation('cleared').label).toBe('Cleared')
      expect(condoDiligenceMatterStatusPresentation('flagged').label).toBe('Flagged')
    })
  })

  describe('deriveCondoDiligenceMatterStatusFromChecklist', () => {
    const defaultStatuses = () =>
      buildDefaultCondoDiligence({ nowIso: () => '2026-01-01T00:00:00.000Z' }).requiredDocuments.map((d) => ({
        status: d.status,
      }))

    it('returns not_started when all required docs are outstanding', () => {
      expect(
        deriveCondoDiligenceMatterStatusFromChecklist({ requiredDocuments: defaultStatuses(), findings: [] }),
      ).toBe('not_started')
    })

    it('returns cleared when every required doc is received', () => {
      expect(
        deriveCondoDiligenceMatterStatusFromChecklist({
          requiredDocuments: defaultStatuses().map(() => ({ status: 'received' as const })),
          findings: [],
        }),
      ).toBe('cleared')
    })

    it('returns in_progress when there is a mix of outstanding and requested', () => {
      const rows = defaultStatuses()
      rows[0] = { status: 'requested' }
      expect(deriveCondoDiligenceMatterStatusFromChecklist({ requiredDocuments: rows, findings: [] })).toBe(
        'in_progress',
      )
    })

    it('returns under_review when nothing is outstanding, something is requested, and not all received', () => {
      const rows: Array<{ status: 'outstanding' | 'requested' | 'received' }> = defaultStatuses().map(() => ({
        status: 'received',
      }))
      rows[0] = { status: 'requested' }
      expect(deriveCondoDiligenceMatterStatusFromChecklist({ requiredDocuments: rows, findings: [] })).toBe(
        'under_review',
      )
    })

    it('returns flagged when a finding matches the demo flag signal', () => {
      expect(
        deriveCondoDiligenceMatterStatusFromChecklist({
          requiredDocuments: defaultStatuses(),
          findings: [{ text: 'Seller disclosure looks fine' }, { text: 'This item should be flagged for counsel.' }],
        }),
      ).toBe('flagged')
    })

    it('returns not_started for an empty requiredDocuments list', () => {
      expect(deriveCondoDiligenceMatterStatusFromChecklist({ requiredDocuments: [], findings: [] })).toBe(
        'not_started',
      )
    })

    it('still derives status for older six-row saved checklists', () => {
      const olderSix: Array<{ status: 'outstanding' | 'requested' | 'received' }> =
        ORIGINAL_CONDO_DILIGENCE_REQUIRED_DOC_IDS.map(() => ({ status: 'outstanding' }))
      olderSix[0] = { status: 'requested' }
      expect(deriveCondoDiligenceMatterStatusFromChecklist({ requiredDocuments: olderSix, findings: [] })).toBe(
        'in_progress',
      )
    })
  })

  describe('isCondoDiligenceUntouched', () => {
    it('is true for the seeded default condo diligence row', () => {
      const d = buildDefaultCondoDiligence({ nowIso: () => '2026-04-27T12:00:00.000Z' })
      expect(isCondoDiligenceUntouched(d)).toBe(true)
    })

    it('is false when notes, findings, or checklist progress exist', () => {
      const base = buildDefaultCondoDiligence({ nowIso: () => '2026-04-27T12:00:00.000Z' })
      expect(isCondoDiligenceUntouched({ ...base, notes: 'Call HOA tomorrow.' })).toBe(false)
      expect(isCondoDiligenceUntouched({ ...base, findings: [{ id: 'f1', text: 'Potential issue' }] })).toBe(false)
      expect(
        isCondoDiligenceUntouched({
          ...base,
          findings: [{ id: 'f1', text: '', linkedReviewTaskIds: ['review-task-1'] }],
        }),
      ).toBe(false)
      expect(
        isCondoDiligenceUntouched({
          ...base,
          requiredDocuments: base.requiredDocuments.map((d, i) => (i === 0 ? { ...d, status: 'requested' } : d)),
          status: 'in_progress',
        }),
      ).toBe(false)
    })

    it('treats older saved six-row checklists as untouched when still at defaults', () => {
      const older: DemoCondoDiligence = {
        applicable: true,
        status: 'not_started',
        notes: '',
        findings: [],
        updated_at: '2026-01-01T00:00:00.000Z',
        requiredDocuments: ORIGINAL_CONDO_DILIGENCE_REQUIRED_DOC_IDS.map((id) => ({
          id,
          label: id,
          status: 'outstanding' as const,
          detail: null,
        })),
      }
      expect(isCondoDiligenceUntouched(older)).toBe(true)
      expect(
        isCondoDiligenceUntouched({
          ...older,
          requiredDocuments: older.requiredDocuments.map((d, i) => (i === 0 ? { ...d, status: 'received' } : d)),
          status: 'in_progress',
        }),
      ).toBe(false)
    })
  })

  describe('buildDefaultCondoDiligence', () => {
    it('returns seeded checklist with stable ids and empty findings', () => {
      const d = buildDefaultCondoDiligence({ nowIso: () => '2026-04-27T12:00:00.000Z' })
      expect(d.applicable).toBe(true)
      expect(d.status).toBe('not_started')
      expect(d.notes).toBe('')
      expect(d.findings).toEqual([])
      expect(d.updated_at).toBe('2026-04-27T12:00:00.000Z')
      expect(d.requiredDocuments.map((x) => x.id)).toEqual([
        ...ORIGINAL_CONDO_DILIGENCE_REQUIRED_DOC_IDS,
        ...CORE_CONDO_DILIGENCE_DOC_PACK_IDS,
      ])
      expect(d.requiredDocuments.every((x) => x.status === 'outstanding')).toBe(true)
      expect(d.estoppelReview).toEqual(buildDefaultCondoEstoppelReview())
      expect(isCondoEstoppelReviewUntouched(d.estoppelReview)).toBe(true)
      expect(d.sirsMilestoneReview).toEqual(buildDefaultCondoSirsMilestoneReview())
      expect(isCondoSirsMilestoneReviewUntouched(d.sirsMilestoneReview)).toBe(true)
      expect(d.associationFinancialReview).toEqual(buildDefaultCondoAssociationFinancialReview())
      expect(isCondoAssociationFinancialReviewUntouched(d.associationFinancialReview)).toBe(true)
      expect(d.associationRecordsGovernanceReview).toEqual(buildDefaultCondoAssociationRecordsGovernanceReview())
      expect(isCondoAssociationRecordsGovernanceReviewUntouched(d.associationRecordsGovernanceReview)).toBe(true)
      expect(d.disclosurePackageReview).toEqual(buildDefaultCondoDisclosurePackageReview())
      expect(isCondoDisclosurePackageReviewUntouched(d.disclosurePackageReview)).toBe(true)
      expect(d.questionnaireLenderReview).toEqual(buildDefaultCondoQuestionnaireLenderReview())
      expect(isCondoQuestionnaireLenderReviewUntouched(d.questionnaireLenderReview)).toBe(true)
      expect(d.unitClosingDependenciesReview).toEqual(buildDefaultCondoUnitClosingDependenciesReview())
      expect(isCondoUnitClosingDependenciesReviewUntouched(d.unitClosingDependenciesReview)).toBe(true)
    })

    it('keeps the original six rows and adds exactly seven new core doc-pack rows without duplicates', () => {
      const d = buildDefaultCondoDiligence({ nowIso: () => '2026-04-27T12:00:00.000Z' })
      const ids = d.requiredDocuments.map((x) => x.id)
      const labels = d.requiredDocuments.map((x) => x.label)

      for (const id of ORIGINAL_CONDO_DILIGENCE_REQUIRED_DOC_IDS) {
        expect(ids).toContain(id)
      }
      expect(CORE_CONDO_DILIGENCE_DOC_PACK_IDS).toHaveLength(7)
      for (const id of CORE_CONDO_DILIGENCE_DOC_PACK_IDS) {
        expect(ids).toContain(id)
      }
      expect(ids).toHaveLength(ORIGINAL_CONDO_DILIGENCE_REQUIRED_DOC_IDS.length + CORE_CONDO_DILIGENCE_DOC_PACK_IDS.length)
      expect(new Set(ids).size).toBe(ids.length)
      expect(new Set(labels).size).toBe(labels.length)

      expect(d.requiredDocuments.find((x) => x.id === 'association_financial_statements')?.label).toBe(
        'Association financial statements',
      )
      expect(d.requiredDocuments.find((x) => x.id === 'declaration_bylaws_rules_amendments')?.label).toBe(
        'Declaration, bylaws, rules & amendments',
      )
      expect(d.requiredDocuments.find((x) => x.id === 'reserve_schedule_funding_detail')?.label).toBe(
        'Reserve schedule / funding detail',
      )
      expect(d.requiredDocuments.find((x) => x.id === 'special_assessment_notice_schedule')?.label).toBe(
        'Special assessment notice / schedule',
      )
      expect(d.requiredDocuments.find((x) => x.id === 'litigation_claims_arbitration_dbpr')?.label).toBe(
        'Litigation, claims, arbitration or DBPR disclosure',
      )
      expect(d.requiredDocuments.find((x) => x.id === 'association_approval_leasing_restrictions')?.label).toBe(
        'Association approval & leasing restrictions',
      )
      expect(d.requiredDocuments.find((x) => x.id === 'management_association_contacts')?.label).toBe(
        'Management & association contacts',
      )
    })
  })

  describe('estoppelReview', () => {
    it('parses missing or invalid estoppelReview as undefined for older persisted rows', () => {
      expect(parseDemoCondoEstoppelReview(undefined)).toBeUndefined()
      expect(parseDemoCondoEstoppelReview(null)).toBeUndefined()
      expect(parseDemoCondoEstoppelReview('nope')).toBeUndefined()
      expect(parseDemoCondoEstoppelReview([])).toBeUndefined()
    })

    it('fills defaults for partial valid estoppelReview objects', () => {
      expect(
        parseDemoCondoEstoppelReview({
          requestDate: '2026-05-01',
          amountDue: 450.5,
          reviewStatus: 'requested',
        }),
      ).toEqual({
        ...buildDefaultCondoEstoppelReview(),
        requestDate: '2026-05-01',
        amountDue: 450.5,
        reviewStatus: 'requested',
      })
    })

    it('normalizeCondoEstoppelReview merges onto defaults', () => {
      expect(normalizeCondoEstoppelReview(undefined)).toEqual(buildDefaultCondoEstoppelReview())
      expect(normalizeCondoEstoppelReview({ notes: 'Wire instructions pending' })).toEqual({
        ...buildDefaultCondoEstoppelReview(),
        notes: 'Wire instructions pending',
      })
    })

    it('marks diligence as touched when estoppel review has progress', () => {
      const base = buildDefaultCondoDiligence({ nowIso: () => '2026-04-27T12:00:00.000Z' })
      expect(isCondoDiligenceUntouched(base)).toBe(true)
      expect(
        isCondoDiligenceUntouched({
          ...base,
          estoppelReview: {
            ...buildDefaultCondoEstoppelReview(),
            reviewStatus: 'requested',
            requestDate: '2026-05-01',
          },
        }),
      ).toBe(false)
    })

    it('keeps older six-row saved checklists without estoppelReview loadable and untouched', () => {
      const older: DemoCondoDiligence = {
        applicable: true,
        status: 'not_started',
        notes: '',
        findings: [],
        updated_at: '2026-01-01T00:00:00.000Z',
        requiredDocuments: ORIGINAL_CONDO_DILIGENCE_REQUIRED_DOC_IDS.map((id) => ({
          id,
          label: id,
          status: 'outstanding' as const,
          detail: null,
        })),
      }
      expect(older.estoppelReview).toBeUndefined()
      expect(isCondoDiligenceUntouched(older)).toBe(true)
      expect(deriveCondoDiligenceMatterStatusFromChecklist({ requiredDocuments: older.requiredDocuments, findings: [] })).toBe(
        'not_started',
      )
    })

    it('derives due-date warnings without changing checklist matter-status rules', () => {
      const now = new Date('2026-05-10T12:00:00')
      expect(condoEstoppelDueDateWarning('2026-05-01', { now })?.kind).toBe('overdue')
      expect(condoEstoppelDueDateWarning('2026-05-11', { now })?.kind).toBe('due_soon')
      expect(condoEstoppelDueDateWarning('2026-05-10', { now })?.label).toBe('Due today')
      expect(condoEstoppelDueDateWarning('2026-06-01', { now })).toBeNull()
      expect(condoEstoppelDueDateWarning('', { now })).toBeNull()

      const checklist = buildDefaultCondoDiligence({ nowIso: () => '2026-01-01T00:00:00.000Z' }).requiredDocuments
      expect(
        deriveCondoDiligenceMatterStatusFromChecklist({
          requiredDocuments: checklist,
          findings: [],
        }),
      ).toBe('not_started')
      expect(condoEstoppelReviewStatusPresentation('issue_found').label).toBe('Issue found')
    })

    it('does not change estoppel document linkage matching', () => {
      expect(condoRequiredDocMatchesLinkageHaystack('Condo Estoppel Certificate.pdf', 'estoppel')).toBe(true)
      expect(condoRequiredDocMatchesLinkageHaystack('Association financial statements', 'estoppel')).toBe(false)
    })
  })

  describe('sirsMilestoneReview', () => {
    it('parses missing or invalid sirsMilestoneReview as undefined for older persisted rows', () => {
      expect(parseDemoCondoSirsMilestoneReview(undefined)).toBeUndefined()
      expect(parseDemoCondoSirsMilestoneReview(null)).toBeUndefined()
      expect(parseDemoCondoSirsMilestoneReview('nope')).toBeUndefined()
      expect(parseDemoCondoSirsMilestoneReview([])).toBeUndefined()
    })

    it('fills defaults for partial valid sirsMilestoneReview objects', () => {
      expect(
        parseDemoCondoSirsMilestoneReview({
          applicability: 'applicable',
          completionDate: '2026-06-01',
          reserveRiskLevel: 'elevated',
        }),
      ).toEqual({
        ...buildDefaultCondoSirsMilestoneReview(),
        applicability: 'applicable',
        completionDate: '2026-06-01',
        reserveRiskLevel: 'elevated',
      })
    })

    it('normalizeCondoSirsMilestoneReview merges onto defaults', () => {
      expect(normalizeCondoSirsMilestoneReview(undefined)).toEqual(buildDefaultCondoSirsMilestoneReview())
      expect(normalizeCondoSirsMilestoneReview({ notes: 'Phase 2 follow-up needed' })).toEqual({
        ...buildDefaultCondoSirsMilestoneReview(),
        notes: 'Phase 2 follow-up needed',
      })
    })

    it('marks diligence as touched when SIRS / Milestone review has progress', () => {
      const base = buildDefaultCondoDiligence({ nowIso: () => '2026-04-27T12:00:00.000Z' })
      expect(isCondoDiligenceUntouched(base)).toBe(true)
      expect(
        isCondoDiligenceUntouched({
          ...base,
          sirsMilestoneReview: {
            ...buildDefaultCondoSirsMilestoneReview(),
            applicability: 'applicable',
            documentStatus: 'received',
          },
        }),
      ).toBe(false)
    })

    it('keeps older saved checklists without sirsMilestoneReview loadable and untouched', () => {
      const older: DemoCondoDiligence = {
        applicable: true,
        status: 'not_started',
        notes: '',
        findings: [],
        updated_at: '2026-01-01T00:00:00.000Z',
        requiredDocuments: ORIGINAL_CONDO_DILIGENCE_REQUIRED_DOC_IDS.map((id) => ({
          id,
          label: id,
          status: 'outstanding' as const,
          detail: null,
        })),
      }
      expect(older.sirsMilestoneReview).toBeUndefined()
      expect(isCondoDiligenceUntouched(older)).toBe(true)
      expect(isCondoSirsMilestoneReviewUntouched(older.sirsMilestoneReview)).toBe(true)
      expect(deriveCondoDiligenceMatterStatusFromChecklist({ requiredDocuments: older.requiredDocuments, findings: [] })).toBe(
        'not_started',
      )
    })

    it('presentation helpers stay operational and do not change matter-status derivation', () => {
      expect(condoSirsApplicabilityPresentation('needs_confirmation').label).toBe('Needs confirmation')
      expect(condoSirsDocumentStatusPresentation('received').label).toBe('Received')
      expect(condoSirsResultPresentation('pass_with_findings').label).toBe('Pass with findings')
      expect(condoSirsRiskLevelPresentation('high').label).toBe('High')

      const checklist = buildDefaultCondoDiligence({ nowIso: () => '2026-01-01T00:00:00.000Z' }).requiredDocuments
      expect(
        deriveCondoDiligenceMatterStatusFromChecklist({
          requiredDocuments: checklist,
          findings: [],
        }),
      ).toBe('not_started')
    })

    it('does not change milestone or SIRS document linkage matching', () => {
      expect(condoRequiredDocMatchesLinkageHaystack('milestone inspection summary 2024', 'milestone_inspection_summary')).toBe(
        true,
      )
      expect(condoRequiredDocMatchesLinkageHaystack('SIRS / reserve study package', 'sirs_reserve_study')).toBe(true)
      expect(condoRequiredDocMatchesLinkageHaystack('SIRS / reserve study package', 'milestone_inspection_summary')).toBe(false)
    })
  })

  describe('associationFinancialReview', () => {
    it('parses missing or invalid associationFinancialReview as undefined for older persisted rows', () => {
      expect(parseDemoCondoAssociationFinancialReview(undefined)).toBeUndefined()
      expect(parseDemoCondoAssociationFinancialReview(null)).toBeUndefined()
      expect(parseDemoCondoAssociationFinancialReview('nope')).toBeUndefined()
      expect(parseDemoCondoAssociationFinancialReview([])).toBeUndefined()
    })

    it('fills defaults for partial valid associationFinancialReview objects', () => {
      expect(
        parseDemoCondoAssociationFinancialReview({
          duesAmount: 625.5,
          duesFrequency: 'monthly',
          financialRiskLevel: 'medium',
          specialAssessmentStatus: 'proposed_or_pending',
        }),
      ).toEqual({
        ...buildDefaultCondoAssociationFinancialReview(),
        duesAmount: 625.5,
        duesFrequency: 'monthly',
        financialRiskLevel: 'medium',
        specialAssessmentStatus: 'proposed_or_pending',
      })
    })

    it('normalizeCondoAssociationFinancialReview merges onto defaults', () => {
      expect(normalizeCondoAssociationFinancialReview(undefined)).toEqual(buildDefaultCondoAssociationFinancialReview())
      expect(normalizeCondoAssociationFinancialReview({ notes: 'Budget shortfall noted' })).toEqual({
        ...buildDefaultCondoAssociationFinancialReview(),
        notes: 'Budget shortfall noted',
      })
    })

    it('marks diligence as touched when association financial review has progress', () => {
      const base = buildDefaultCondoDiligence({ nowIso: () => '2026-04-27T12:00:00.000Z' })
      expect(isCondoDiligenceUntouched(base)).toBe(true)
      expect(
        isCondoDiligenceUntouched({
          ...base,
          associationFinancialReview: {
            ...buildDefaultCondoAssociationFinancialReview(),
            budgetReviewStatus: 'reviewed',
            financialRiskLevel: 'low',
          },
        }),
      ).toBe(false)
    })

    it('keeps older saved checklists without associationFinancialReview loadable and untouched', () => {
      const older: DemoCondoDiligence = {
        applicable: true,
        status: 'not_started',
        notes: '',
        findings: [],
        updated_at: '2026-01-01T00:00:00.000Z',
        requiredDocuments: ORIGINAL_CONDO_DILIGENCE_REQUIRED_DOC_IDS.map((id) => ({
          id,
          label: id,
          status: 'outstanding' as const,
          detail: null,
        })),
      }
      expect(older.associationFinancialReview).toBeUndefined()
      expect(isCondoDiligenceUntouched(older)).toBe(true)
      expect(isCondoAssociationFinancialReviewUntouched(older.associationFinancialReview)).toBe(true)
      expect(deriveCondoDiligenceMatterStatusFromChecklist({ requiredDocuments: older.requiredDocuments, findings: [] })).toBe(
        'not_started',
      )
    })

    it('presentation helpers stay operational and do not change matter-status derivation', () => {
      expect(condoFinancialDocReviewStatusPresentation('issue_found').label).toBe('Issue found')
      expect(condoFinancialRiskLevelPresentation('high').label).toBe('High')

      const checklist = buildDefaultCondoDiligence({ nowIso: () => '2026-01-01T00:00:00.000Z' }).requiredDocuments
      expect(
        deriveCondoDiligenceMatterStatusFromChecklist({
          requiredDocuments: checklist,
          findings: [],
        }),
      ).toBe('not_started')
    })

    it('does not change association financial document linkage matching', () => {
      expect(condoRequiredDocMatchesLinkageHaystack('Current operating budget 2026', 'current_budget')).toBe(true)
      expect(
        condoRequiredDocMatchesLinkageHaystack('Association financial statements FY2025', 'association_financial_statements'),
      ).toBe(true)
      expect(
        condoRequiredDocMatchesLinkageHaystack('reserve schedule / funding detail', 'reserve_schedule_funding_detail'),
      ).toBe(true)
      expect(
        condoRequiredDocMatchesLinkageHaystack('special assessment notice schedule', 'special_assessment_notice_schedule'),
      ).toBe(true)
      expect(condoRequiredDocMatchesLinkageHaystack('Condo Estoppel Certificate.pdf', 'current_budget')).toBe(false)
    })
  })

  describe('associationRecordsGovernanceReview', () => {
    it('parses missing or invalid associationRecordsGovernanceReview as undefined for older persisted rows', () => {
      expect(parseDemoCondoAssociationRecordsGovernanceReview(undefined)).toBeUndefined()
      expect(parseDemoCondoAssociationRecordsGovernanceReview(null)).toBeUndefined()
      expect(parseDemoCondoAssociationRecordsGovernanceReview('nope')).toBeUndefined()
      expect(parseDemoCondoAssociationRecordsGovernanceReview([])).toBeUndefined()
    })

    it('fills defaults for partial valid associationRecordsGovernanceReview objects', () => {
      expect(
        parseDemoCondoAssociationRecordsGovernanceReview({
          governingDocumentsReviewStatus: 'reviewed',
          rentalRestrictionStatus: 'restriction_noted',
          governanceConcernLevel: 'medium',
          managementContactName: 'Bay Management Co',
        }),
      ).toEqual({
        ...buildDefaultCondoAssociationRecordsGovernanceReview(),
        governingDocumentsReviewStatus: 'reviewed',
        rentalRestrictionStatus: 'restriction_noted',
        governanceConcernLevel: 'medium',
        managementContactName: 'Bay Management Co',
      })
    })

    it('normalizeCondoAssociationRecordsGovernanceReview merges onto defaults', () => {
      expect(normalizeCondoAssociationRecordsGovernanceReview(undefined)).toEqual(
        buildDefaultCondoAssociationRecordsGovernanceReview(),
      )
      expect(normalizeCondoAssociationRecordsGovernanceReview({ notes: 'Approval package pending' })).toEqual({
        ...buildDefaultCondoAssociationRecordsGovernanceReview(),
        notes: 'Approval package pending',
      })
    })

    it('marks diligence as touched when records/governance review has progress', () => {
      const base = buildDefaultCondoDiligence({ nowIso: () => '2026-04-27T12:00:00.000Z' })
      expect(isCondoDiligenceUntouched(base)).toBe(true)
      expect(
        isCondoDiligenceUntouched({
          ...base,
          associationRecordsGovernanceReview: {
            ...buildDefaultCondoAssociationRecordsGovernanceReview(),
            insuranceReviewStatus: 'received',
            insuranceConcernLevel: 'low',
          },
        }),
      ).toBe(false)
    })

    it('keeps older saved checklists without associationRecordsGovernanceReview loadable and untouched', () => {
      const older: DemoCondoDiligence = {
        applicable: true,
        status: 'not_started',
        notes: '',
        findings: [],
        updated_at: '2026-01-01T00:00:00.000Z',
        requiredDocuments: ORIGINAL_CONDO_DILIGENCE_REQUIRED_DOC_IDS.map((id) => ({
          id,
          label: id,
          status: 'outstanding' as const,
          detail: null,
        })),
      }
      expect(older.associationRecordsGovernanceReview).toBeUndefined()
      expect(isCondoDiligenceUntouched(older)).toBe(true)
      expect(isCondoAssociationRecordsGovernanceReviewUntouched(older.associationRecordsGovernanceReview)).toBe(true)
      expect(deriveCondoDiligenceMatterStatusFromChecklist({ requiredDocuments: older.requiredDocuments, findings: [] })).toBe(
        'not_started',
      )
    })

    it('presentation helpers stay operational and do not change matter-status derivation', () => {
      expect(condoFinancialDocReviewStatusPresentation('reviewed').label).toBe('Reviewed')
      expect(condoGovernanceConcernLevelPresentation('high').label).toBe('High')

      const checklist = buildDefaultCondoDiligence({ nowIso: () => '2026-01-01T00:00:00.000Z' }).requiredDocuments
      expect(
        deriveCondoDiligenceMatterStatusFromChecklist({
          requiredDocuments: checklist,
          findings: [],
        }),
      ).toBe('not_started')
    })

    it('does not change association records/governance document linkage matching', () => {
      expect(
        condoRequiredDocMatchesLinkageHaystack('declaration bylaws and amendments', 'declaration_bylaws_rules_amendments'),
      ).toBe(true)
      expect(condoRequiredDocMatchesLinkageHaystack('master policy insurance summary', 'insurance_summary')).toBe(true)
      expect(condoRequiredDocMatchesLinkageHaystack('recent board minutes', 'recent_board_minutes')).toBe(true)
      expect(
        condoRequiredDocMatchesLinkageHaystack(
          'association approval leasing restrictions',
          'association_approval_leasing_restrictions',
        ),
      ).toBe(true)
      expect(
        condoRequiredDocMatchesLinkageHaystack('pending litigation and DBPR disclosure', 'litigation_claims_arbitration_dbpr'),
      ).toBe(true)
      expect(
        condoRequiredDocMatchesLinkageHaystack('management company and association contacts', 'management_association_contacts'),
      ).toBe(true)
      expect(condoRequiredDocMatchesLinkageHaystack('Condo Estoppel Certificate.pdf', 'insurance_summary')).toBe(false)
    })
  })

  describe('disclosurePackageReview', () => {
    it('parses missing or invalid disclosurePackageReview as undefined for older persisted rows', () => {
      expect(parseDemoCondoDisclosurePackageReview(undefined)).toBeUndefined()
      expect(parseDemoCondoDisclosurePackageReview(null)).toBeUndefined()
      expect(parseDemoCondoDisclosurePackageReview('nope')).toBeUndefined()
      expect(parseDemoCondoDisclosurePackageReview([])).toBeUndefined()
    })

    it('fills defaults for partial valid disclosurePackageReview objects', () => {
      expect(
        parseDemoCondoDisclosurePackageReview({
          reviewStatus: 'received',
          packageRequestStatus: 'requested',
          packageType: 'resale',
          deliveryMethod: 'email',
          packageCompletenessStatus: 'partial_or_incomplete',
          followUpNeeded: true,
          missingItemsNotes: 'Need FAQ',
          notes: 'Need FAQ',
        }),
      ).toEqual({
        ...buildDefaultCondoDisclosurePackageReview(),
        reviewStatus: 'received',
        packageRequestStatus: 'requested',
        packageType: 'resale',
        deliveryMethod: 'email',
        packageCompletenessStatus: 'partial_or_incomplete',
        followUpNeeded: true,
        missingItemsNotes: 'Need FAQ',
        notes: 'Need FAQ',
      })
    })

    it('normalizeCondoDisclosurePackageReview merges onto defaults', () => {
      expect(normalizeCondoDisclosurePackageReview(undefined)).toEqual(buildDefaultCondoDisclosurePackageReview())
      expect(normalizeCondoDisclosurePackageReview({ packageReceivedDate: '2026-09-01' })).toEqual({
        ...buildDefaultCondoDisclosurePackageReview(),
        packageReceivedDate: '2026-09-01',
      })
    })

    it('marks diligence as touched when disclosure package review has progress', () => {
      const base = buildDefaultCondoDiligence({ nowIso: () => '2026-04-27T12:00:00.000Z' })
      expect(isCondoDiligenceUntouched(base)).toBe(true)
      expect(
        isCondoDiligenceUntouched({
          ...base,
          disclosurePackageReview: {
            ...buildDefaultCondoDisclosurePackageReview(),
            packageRequestStatus: 'requested',
            reviewStatus: 'requested',
            followUpNeeded: true,
          },
        }),
      ).toBe(false)
    })

    it('keeps older saved checklists without disclosurePackageReview loadable and untouched', () => {
      const older: DemoCondoDiligence = {
        applicable: true,
        status: 'not_started',
        notes: '',
        findings: [],
        updated_at: '2026-01-01T00:00:00.000Z',
        requiredDocuments: ORIGINAL_CONDO_DILIGENCE_REQUIRED_DOC_IDS.map((id) => ({
          id,
          label: id,
          status: 'outstanding' as const,
          detail: null,
        })),
      }
      expect(older.disclosurePackageReview).toBeUndefined()
      expect(isCondoDiligenceUntouched(older)).toBe(true)
      expect(isCondoDisclosurePackageReviewUntouched(older.disclosurePackageReview)).toBe(true)
    })

    it('presentation helpers stay operational and do not change matter-status derivation', () => {
      expect(condoDisclosurePackageCompletenessPresentation('appears_complete').label).toBe('Appears complete')
      expect(condoDisclosurePackageCompletenessPresentation('lawyer_review_required').label).toBe(
        'Lawyer review required',
      )
      expect(condoDisclosurePackageRequestStatusPresentation('requested').label).toBe('Requested')
      expect(condoDisclosurePackageTypeLabel('resale')).toBe('Resale')
      expect(condoDisclosurePackageDeliveryMethodLabel('email')).toBe('Email')
      const checklist = buildDefaultCondoDiligence({ nowIso: () => '2026-01-01T00:00:00.000Z' }).requiredDocuments
      expect(
        deriveCondoDiligenceMatterStatusFromChecklist({
          requiredDocuments: checklist,
          findings: [],
        }),
      ).toBe('not_started')
    })
  })

  describe('questionnaireLenderReview', () => {
    it('resolves financing eligibility from financingType without inventing matter fields', () => {
      expect(resolveCondoQuestionnaireFinancingEligibility({ financingType: 'Conventional' })).toBe(
        'potentially_financed',
      )
      expect(resolveCondoQuestionnaireFinancingEligibility({ financingType: 'FHA' })).toBe('potentially_financed')
      expect(resolveCondoQuestionnaireFinancingEligibility({ financingType: 'Cash' })).toBe('not_applicable_cash')
      expect(resolveCondoQuestionnaireFinancingEligibility({ financingType: 'cash' })).toBe('not_applicable_cash')
      expect(resolveCondoQuestionnaireFinancingEligibility({ financingType: '' })).toBe('lawyer_review_required')
      expect(resolveCondoQuestionnaireFinancingEligibility({ financingType: '   ' })).toBe('lawyer_review_required')
      expect(condoQuestionnaireFinancingEligibilityPresentation('potentially_financed').label).toBe(
        'Potentially financed matter',
      )
      expect(condoQuestionnaireFinancingEligibilityPresentation('potentially_financed').detail).toBe(
        'Questionnaire review may apply',
      )
      expect(condoQuestionnaireFinancingEligibilityPresentation('not_applicable_cash').label).toBe('Not applicable')
      expect(condoQuestionnaireFinancingEligibilityPresentation('lawyer_review_required').detail).toBe(
        'Financing status requires lawyer confirmation',
      )
    })

    it('shows full form for potentially financed and lawyer override without changing financing', () => {
      expect(
        shouldShowCondoQuestionnaireLenderReviewForm({
          financingEligibility: 'potentially_financed',
          applicability: 'unknown',
        }),
      ).toBe(true)
      expect(
        shouldShowCondoQuestionnaireLenderReviewForm({
          financingEligibility: 'not_applicable_cash',
          applicability: 'unknown',
        }),
      ).toBe(false)
      expect(
        shouldShowCondoQuestionnaireLenderReviewForm({
          financingEligibility: 'not_applicable_cash',
          applicability: 'appears_applicable',
        }),
      ).toBe(true)
      expect(
        shouldShowCondoQuestionnaireLenderReviewForm({
          financingEligibility: 'lawyer_review_required',
          applicability: 'unknown',
        }),
      ).toBe(false)
      expect(
        shouldShowCondoQuestionnaireLenderReviewForm({
          financingEligibility: 'lawyer_review_required',
          applicability: 'appears_applicable',
        }),
      ).toBe(true)
      expect(
        shouldShowCondoQuestionnaireLenderReviewForm({
          financingEligibility: 'lawyer_review_required',
          applicability: 'lawyer_review_required',
        }),
      ).toBe(true)
    })

    it('parses missing or invalid questionnaireLenderReview as undefined for older persisted rows', () => {
      expect(parseDemoCondoQuestionnaireLenderReview(undefined)).toBeUndefined()
      expect(parseDemoCondoQuestionnaireLenderReview(null)).toBeUndefined()
      expect(parseDemoCondoQuestionnaireLenderReview('nope')).toBeUndefined()
      expect(parseDemoCondoQuestionnaireLenderReview([])).toBeUndefined()
    })

    it('fills defaults for partial valid questionnaireLenderReview objects', () => {
      expect(
        parseDemoCondoQuestionnaireLenderReview({
          applicability: 'appears_applicable',
          questionnaireStatus: 'requested',
          lenderName: 'Demo Lender',
          questionnaireEvidenceDocumentId: 'doc-1',
          lenderIssueStatus: 'issue_disclosed',
          issueNote: 'Insurance deductibles high',
          notes: 'Chase response',
        }),
      ).toEqual({
        ...buildDefaultCondoQuestionnaireLenderReview(),
        applicability: 'appears_applicable',
        questionnaireStatus: 'requested',
        lenderName: 'Demo Lender',
        questionnaireEvidenceDocumentId: 'doc-1',
        lenderIssueStatus: 'issue_disclosed',
        issueNote: 'Insurance deductibles high',
        notes: 'Chase response',
      })
    })

    it('normalizeCondoQuestionnaireLenderReview merges onto defaults', () => {
      expect(normalizeCondoQuestionnaireLenderReview(undefined)).toEqual(buildDefaultCondoQuestionnaireLenderReview())
      expect(normalizeCondoQuestionnaireLenderReview({ requestDate: '2026-09-01' })).toEqual({
        ...buildDefaultCondoQuestionnaireLenderReview(),
        requestDate: '2026-09-01',
      })
    })

    it('marks diligence as touched when questionnaire lender review has progress', () => {
      const base = buildDefaultCondoDiligence({ nowIso: () => '2026-04-27T12:00:00.000Z' })
      expect(isCondoDiligenceUntouched(base)).toBe(true)
      expect(
        isCondoDiligenceUntouched({
          ...base,
          questionnaireLenderReview: {
            ...buildDefaultCondoQuestionnaireLenderReview(),
            questionnaireStatus: 'requested',
            lenderName: 'Acme Mortgage',
          },
        }),
      ).toBe(false)
    })

    it('keeps older saved checklists without questionnaireLenderReview loadable and untouched', () => {
      const older: DemoCondoDiligence = {
        applicable: true,
        status: 'not_started',
        notes: '',
        findings: [],
        updated_at: '2026-01-01T00:00:00.000Z',
        requiredDocuments: ORIGINAL_CONDO_DILIGENCE_REQUIRED_DOC_IDS.map((id) => ({
          id,
          label: id,
          status: 'outstanding' as const,
          detail: null,
        })),
      }
      expect(older.questionnaireLenderReview).toBeUndefined()
      expect(isCondoDiligenceUntouched(older)).toBe(true)
      expect(isCondoQuestionnaireLenderReviewUntouched(older.questionnaireLenderReview)).toBe(true)
    })

    it('presentation helpers stay operational and do not imply lender or project approval', () => {
      expect(condoQuestionnaireApplicabilityPresentation('appears_applicable').label).toBe(
        'Questionnaire review may apply',
      )
      expect(condoQuestionnaireStatusPresentation('issue_found').label).toBe('Issue found')
      expect(condoQuestionnaireLenderIssueStatusPresentation('none_disclosed').label).toBe('None disclosed')
      expect(condoQuestionnaireDocumentMatchesHaystack('Lender Condo Questionnaire.pdf')).toBe(true)
      expect(condoQuestionnaireDocumentMatchesHaystack('Condo Estoppel Certificate.pdf')).toBe(false)
      const checklist = buildDefaultCondoDiligence({ nowIso: () => '2026-01-01T00:00:00.000Z' }).requiredDocuments
      expect(checklist.some((d) => d.id === 'condo_questionnaire')).toBe(false)
      expect(
        deriveCondoDiligenceMatterStatusFromChecklist({
          requiredDocuments: checklist,
          findings: [],
        }),
      ).toBe('not_started')
    })
  })

  describe('unitClosingDependenciesReview', () => {
    it('parses missing or invalid unitClosingDependenciesReview as undefined for older persisted rows', () => {
      expect(parseDemoCondoUnitClosingDependenciesReview(undefined)).toBeUndefined()
      expect(parseDemoCondoUnitClosingDependenciesReview(null)).toBeUndefined()
      expect(parseDemoCondoUnitClosingDependenciesReview('nope')).toBeUndefined()
      expect(parseDemoCondoUnitClosingDependenciesReview([])).toBeUndefined()
    })

    it('fills defaults for partial valid unitClosingDependenciesReview objects', () => {
      expect(
        parseDemoCondoUnitClosingDependenciesReview({
          titleReviewStatus: 'in_review',
          parkingStorageStatus: 'right_or_assignment_noted',
          closingDependencyStatus: 'open_item',
          titleEvidenceDocumentId: 'doc-title-1',
          dependencyNote: 'Need parking deed',
          notes: 'Confirm storage cage assignment',
        }),
      ).toEqual({
        ...buildDefaultCondoUnitClosingDependenciesReview(),
        titleReviewStatus: 'in_review',
        parkingStorageStatus: 'right_or_assignment_noted',
        closingDependencyStatus: 'open_item',
        titleEvidenceDocumentId: 'doc-title-1',
        dependencyNote: 'Need parking deed',
        notes: 'Confirm storage cage assignment',
      })
    })

    it('normalizeCondoUnitClosingDependenciesReview merges onto defaults', () => {
      expect(normalizeCondoUnitClosingDependenciesReview(undefined)).toEqual(
        buildDefaultCondoUnitClosingDependenciesReview(),
      )
      expect(normalizeCondoUnitClosingDependenciesReview({ inspectionStatus: 'received' })).toEqual({
        ...buildDefaultCondoUnitClosingDependenciesReview(),
        inspectionStatus: 'received',
      })
    })

    it('marks diligence as touched when unit closing dependencies review has progress', () => {
      const base = buildDefaultCondoDiligence({ nowIso: () => '2026-04-27T12:00:00.000Z' })
      expect(isCondoDiligenceUntouched(base)).toBe(true)
      expect(
        isCondoDiligenceUntouched({
          ...base,
          unitClosingDependenciesReview: {
            ...buildDefaultCondoUnitClosingDependenciesReview(),
            titleReviewStatus: 'requested',
            closingDependencyStatus: 'open_item',
          },
        }),
      ).toBe(false)
    })

    it('keeps older saved checklists without unitClosingDependenciesReview loadable and untouched', () => {
      const older: DemoCondoDiligence = {
        applicable: true,
        status: 'not_started',
        notes: '',
        findings: [],
        updated_at: '2026-01-01T00:00:00.000Z',
        requiredDocuments: ORIGINAL_CONDO_DILIGENCE_REQUIRED_DOC_IDS.map((id) => ({
          id,
          label: id,
          status: 'outstanding' as const,
          detail: null,
        })),
      }
      expect(older.unitClosingDependenciesReview).toBeUndefined()
      expect(isCondoDiligenceUntouched(older)).toBe(true)
      expect(isCondoUnitClosingDependenciesReviewUntouched(older.unitClosingDependenciesReview)).toBe(true)
    })

    it('presentation helpers stay operational and do not imply title or closing determinations', () => {
      expect(condoTitleReviewStatusPresentation('issue_found').label).toBe('Issue found')
      expect(condoUnitClosingDependenciesDocumentMatchesHaystack('Title Commitment.pdf')).toBe(true)
      expect(condoUnitClosingDependenciesDocumentMatchesHaystack('Condo Estoppel Certificate.pdf')).toBe(false)
      const checklist = buildDefaultCondoDiligence({ nowIso: () => '2026-01-01T00:00:00.000Z' }).requiredDocuments
      expect(checklist.some((d) => d.id === 'title_commitment')).toBe(false)
      expect(
        deriveCondoDiligenceMatterStatusFromChecklist({
          requiredDocuments: checklist,
          findings: [],
        }),
      ).toBe('not_started')
    })
  })


  describe('lawyerReviewCheckpoint', () => {
    it('parses missing or invalid lawyerReviewCheckpoint as undefined for older persisted rows', () => {
      expect(parseDemoCondoLawyerReviewCheckpoint(undefined)).toBeUndefined()
      expect(parseDemoCondoLawyerReviewCheckpoint(null)).toBeUndefined()
      expect(parseDemoCondoLawyerReviewCheckpoint('nope')).toBeUndefined()
      expect(parseDemoCondoLawyerReviewCheckpoint([])).toBeUndefined()
    })

    it('fills defaults for partial valid lawyerReviewCheckpoint objects', () => {
      expect(
        parseDemoCondoLawyerReviewCheckpoint({
          status: 'review_recorded',
          reviewerId: 'staff-1',
          reviewerName: 'Alex Counsel',
          reviewedAt: '2026-09-05',
          linkedSummaryDocumentId: 'doc-sum-1',
          openFindingCountAtReview: 2,
          activeFollowUpTaskCountAtReview: 1,
          conclusionNote: 'Follow up on special assessment timing.',
        }),
      ).toEqual({
        ...buildDefaultCondoLawyerReviewCheckpoint(),
        status: 'review_recorded',
        reviewerId: 'staff-1',
        reviewerName: 'Alex Counsel',
        reviewedAt: '2026-09-05',
        linkedSummaryDocumentId: 'doc-sum-1',
        openFindingCountAtReview: 2,
        activeFollowUpTaskCountAtReview: 1,
        conclusionNote: 'Follow up on special assessment timing.',
      })
    })

    it('normalizeCondoLawyerReviewCheckpoint merges onto defaults', () => {
      expect(normalizeCondoLawyerReviewCheckpoint(undefined)).toEqual(
        buildDefaultCondoLawyerReviewCheckpoint(),
      )
      expect(normalizeCondoLawyerReviewCheckpoint({ status: 'in_progress' })).toEqual({
        ...buildDefaultCondoLawyerReviewCheckpoint(),
        status: 'in_progress',
      })
    })

    it('marks diligence as touched when lawyer review checkpoint has progress', () => {
      const base = buildDefaultCondoDiligence({ nowIso: () => '2026-04-27T12:00:00.000Z' })
      expect(isCondoDiligenceUntouched(base)).toBe(true)
      expect(
        isCondoDiligenceUntouched({
          ...base,
          lawyerReviewCheckpoint: {
            ...buildDefaultCondoLawyerReviewCheckpoint(),
            status: 'review_recorded',
            reviewedAt: '2026-09-05',
            openFindingCountAtReview: 0,
            activeFollowUpTaskCountAtReview: 0,
          },
        }),
      ).toBe(false)
    })

    it('keeps older saved checklists without lawyerReviewCheckpoint loadable and untouched', () => {
      const older: DemoCondoDiligence = {
        applicable: true,
        status: 'not_started',
        notes: '',
        findings: [],
        updated_at: '2026-01-01T00:00:00.000Z',
        requiredDocuments: ORIGINAL_CONDO_DILIGENCE_REQUIRED_DOC_IDS.map((id) => ({
          id,
          label: id,
          status: 'outstanding' as const,
          detail: null,
        })),
      }
      expect(older.lawyerReviewCheckpoint).toBeUndefined()
      expect(isCondoDiligenceUntouched(older)).toBe(true)
      expect(isCondoLawyerReviewCheckpointUntouched(older.lawyerReviewCheckpoint)).toBe(true)
    })

    it('captures open finding and active follow-up task counts without implying readiness', () => {
      const counts = captureCondoLawyerReviewCheckpointCounts({
        findings: [{ id: 'f1' }, { id: 'f2' }],
        tasks: [
          {
            id: 't1',
            matter_id: 'm1',
            title: 'Review summary',
            status: 'open',
            assignee_id: null,
            due_date: null,
            internal_note: null,
            linked_document_id: 'doc-1',
            task_type: 'condo_diligence_summary_review',
            visibility: 'internal',
            created_at: '2026-01-01T00:00:00.000Z',
            updated_at: '2026-01-01T00:00:00.000Z',
          },
          {
            id: 't2',
            matter_id: 'm1',
            title: 'Done',
            status: 'completed',
            assignee_id: null,
            due_date: null,
            internal_note: null,
            linked_document_id: 'doc-2',
            task_type: 'condo_diligence_summary_review',
            visibility: 'internal',
            created_at: '2026-01-01T00:00:00.000Z',
            updated_at: '2026-01-01T00:00:00.000Z',
          },
        ],
        matterId: 'm1',
      })
      expect(counts).toEqual({ openFindingCountAtReview: 2, activeFollowUpTaskCountAtReview: 1 })
      expect(condoLawyerReviewCheckpointStatusPresentation('review_recorded').label).toBe('Review recorded')
      expect(condoLawyerReviewCheckpointStatusPresentation('follow_up_required').label.toLowerCase()).not.toContain(
        'cleared to close',
      )
    })
  })


  describe('finding linkedReviewTaskIds', () => {
    it('parses missing or invalid linkedReviewTaskIds as undefined and dedupes valid ids', () => {
      expect(parseCondoDiligenceFindingLinkedReviewTaskIds(undefined)).toBeUndefined()
      expect(parseCondoDiligenceFindingLinkedReviewTaskIds(null)).toBeUndefined()
      expect(parseCondoDiligenceFindingLinkedReviewTaskIds('x')).toBeUndefined()
      expect(parseCondoDiligenceFindingLinkedReviewTaskIds([])).toEqual([])
      expect(parseCondoDiligenceFindingLinkedReviewTaskIds([' a ', 'a', '', 2, 'b'])).toEqual(['a', 'b'])
    })

    it('appends linked review task ids without duplicates', () => {
      const finding = { id: 'f1', text: 'Insurance gap noted' }
      expect(withCondoDiligenceFindingLinkedReviewTaskId(finding, 'task-1')).toEqual({
        id: 'f1',
        text: 'Insurance gap noted',
        linkedReviewTaskIds: ['task-1'],
      })
      expect(
        withCondoDiligenceFindingLinkedReviewTaskId(
          { ...finding, linkedReviewTaskIds: ['task-1'] },
          'task-1',
        ),
      ).toEqual({
        id: 'f1',
        text: 'Insurance gap noted',
        linkedReviewTaskIds: ['task-1'],
      })
      expect(
        withCondoDiligenceFindingLinkedReviewTaskId(
          { ...finding, linkedReviewTaskIds: ['task-1'] },
          'task-2',
        ).linkedReviewTaskIds,
      ).toEqual(['task-1', 'task-2'])
    })

    it('lists only unlinked eligible condo diligence summary review tasks for a finding', () => {
      const tasks: DemoMatterReviewTask[] = [
        {
          id: 't1',
          matter_id: 'm1',
          title: 'Review summary A',
          status: 'open',
          assignee_id: null,
          due_date: null,
          internal_note: null,
          linked_document_id: 'doc-1',
          task_type: 'condo_diligence_summary_review',
          visibility: 'internal',
          created_at: '2026-01-01T00:00:00.000Z',
          updated_at: '2026-01-01T00:00:00.000Z',
        },
        {
          id: 't2',
          matter_id: 'm1',
          title: 'Review summary B',
          status: 'in_review',
          assignee_id: null,
          due_date: null,
          internal_note: null,
          linked_document_id: 'doc-2',
          task_type: 'condo_diligence_summary_review',
          visibility: 'internal',
          created_at: '2026-01-01T00:00:00.000Z',
          updated_at: '2026-01-01T00:00:00.000Z',
        },
        {
          id: 't3',
          matter_id: 'm2',
          title: 'Other matter',
          status: 'open',
          assignee_id: null,
          due_date: null,
          internal_note: null,
          linked_document_id: 'doc-3',
          task_type: 'condo_diligence_summary_review',
          visibility: 'internal',
          created_at: '2026-01-01T00:00:00.000Z',
          updated_at: '2026-01-01T00:00:00.000Z',
        },
      ]
      const linkable = listLinkableCondoDiligenceReviewTasksForFinding({
        tasks,
        matterId: 'm1',
        finding: { linkedReviewTaskIds: ['t1'] },
      })
      expect(linkable.map((t) => t.id)).toEqual(['t2'])
    })

    it('builds follow-up task prefill from finding text without implying legal conclusions', () => {
      const prefill = buildCondoDiligenceFindingFollowUpTaskPrefill({
        text: 'Special assessment timing needs confirmation before closing.',
      })
      expect(prefill.title).toContain('Follow up:')
      expect(prefill.title).toContain('Special assessment')
      expect(prefill.internalNote).toContain('From Condo Diligence finding:')
      expect(prefill.internalNote.toLowerCase()).not.toContain('closing ready')
      expect(prefill.internalNote.toLowerCase()).not.toContain('approved')
    })
  })

  describe('buildCondoDiligenceOperationalSummary', () => {
    const matterId = 'm-summary'
    const now = new Date('2026-09-15T12:00:00')

    function docs(
      required: DemoCondoDiligence['requiredDocuments'],
      extras?: Partial<Omit<DemoCondoDiligence, 'requiredDocuments'>>,
    ): DemoCondoDiligence {
      const findings = extras?.findings ?? []
      return {
        applicable: true,
        status: deriveCondoDiligenceMatterStatusFromChecklist({
          requiredDocuments: required,
          findings,
        }),
        requiredDocuments: required,
        findings,
        notes: extras?.notes ?? '',
        updated_at: extras?.updated_at ?? '2026-01-01T00:00:00.000Z',
        ...(extras?.estoppelReview !== undefined ? { estoppelReview: extras.estoppelReview } : {}),
        ...(extras?.applicable !== undefined ? { applicable: extras.applicable } : {}),
        ...(extras?.status !== undefined ? { status: extras.status } : {}),
      }
    }

    it('counts received, requested, outstanding, and total from saved + linkage state', () => {
      const condo = docs([
        { id: 'estoppel', label: 'Estoppel', status: 'outstanding', detail: null },
        { id: 'current_budget', label: 'Current budget', status: 'requested', detail: null },
        { id: 'insurance_summary', label: 'Insurance summary', status: 'received', detail: null },
        { id: 'recent_board_minutes', label: 'Recent board minutes', status: 'outstanding', detail: null },
      ])
      const documents: Pick<DemoDocument, 'matter_id' | 'name' | 'category' | 'document_subtype' | 'description' | 'deletedAt'>[] = [
        {
          matter_id: matterId,
          name: 'Condo Estoppel Certificate.pdf',
          category: 'Compliance',
          document_subtype: null,
          description: null,
          deletedAt: null,
        },
      ]
      const documentRequests: Pick<DemoDocumentRequest, 'matter_id' | 'title' | 'description' | 'category' | 'status'>[] = [
        {
          matter_id: matterId,
          title: 'Board minutes request',
          description: 'Recent board minutes',
          category: 'Compliance',
          status: 'open',
        },
      ]
      const summary = buildCondoDiligenceOperationalSummary({
        matterId,
        condo,
        documents,
        documentRequests,
        now,
      })
      expect(summary.documentCounts).toEqual({ received: 2, requested: 2, outstanding: 0, total: 4 })
      expect(summary.documentsLine).toBe('Documents: 2 received · 2 requested · 0 outstanding · 4 total')
    })

    it('behaves safely with missing condo diligence or empty checklist', () => {
      const missing = buildCondoDiligenceOperationalSummary({ matterId, condo: null, now })
      expect(missing.documentCounts).toEqual({ received: 0, requested: 0, outstanding: 0, total: 0 })
      expect(missing.findingsLine).toBe('No findings recorded')
      expect(missing.estoppelStatusLabel).toBe('Not requested')
      expect(missing.nextAction).toBe('Request the Estoppel certificate.')

      const empty = buildCondoDiligenceOperationalSummary({
        matterId,
        condo: docs([]),
        now,
      })
      expect(empty.documentCounts.total).toBe(0)
      expect(empty.nextActionKind).toBe('request_estoppel')
    })

    it('prefers explicit estoppelReview.reviewStatus over checklist status', () => {
      const condo = docs(
        [{ id: 'estoppel', label: 'Estoppel', status: 'outstanding', detail: null }],
        {
          estoppelReview: {
            ...buildDefaultCondoEstoppelReview(),
            reviewStatus: 'reviewed',
          },
        },
      )
      const summary = buildCondoDiligenceOperationalSummary({ matterId, condo, now })
      expect(summary.estoppelKind).toBe('reviewed')
      expect(summary.estoppelStatusLabel).toBe('Reviewed')
    })

    it('falls back to Estoppel checklist status when no structured review exists', () => {
      const condo = docs([{ id: 'estoppel', label: 'Estoppel', status: 'received', detail: null }])
      expect(condo.estoppelReview).toBeUndefined()
      const summary = buildCondoDiligenceOperationalSummary({ matterId, condo, now })
      expect(summary.estoppelKind).toBe('received_review_pending')
      expect(summary.estoppelStatusLabel).toBe('Received — review pending')
    })

    it('uses a linked Estoppel document while the structured review is still not started', () => {
      const condo = docs(
        [{ id: 'estoppel', label: 'Estoppel', status: 'outstanding', detail: null }],
        { estoppelReview: buildDefaultCondoEstoppelReview() },
      )
      const summary = buildCondoDiligenceOperationalSummary({
        matterId,
        condo,
        documents: [
          {
            matter_id: matterId,
            name: 'Condo Estoppel Certificate.pdf',
            category: 'Compliance',
            document_subtype: null,
            description: null,
            deletedAt: null,
          },
        ],
        now,
      })
      expect(summary.documentCounts.received).toBe(1)
      expect(summary.estoppelKind).toBe('received_review_pending')
      expect(summary.estoppelStatusLabel).toBe('Received — review pending')
      expect(summary.nextActionKind).toBe('review_pack')
      expect(summary.nextAction).not.toBe('Request the Estoppel certificate.')
    })

    it('uses an open Estoppel request while the structured review is still not started', () => {
      const condo = docs(
        [{ id: 'estoppel', label: 'Estoppel', status: 'outstanding', detail: null }],
        { estoppelReview: buildDefaultCondoEstoppelReview() },
      )
      const summary = buildCondoDiligenceOperationalSummary({
        matterId,
        condo,
        documentRequests: [
          {
            matter_id: matterId,
            title: 'Estoppel certificate',
            description: 'Please send the condo estoppel',
            category: 'Compliance',
            status: 'open',
          },
        ],
        now,
      })
      expect(summary.estoppelKind).toBe('requested')
      expect(summary.estoppelStatusLabel).toBe('Requested')
      expect(summary.nextActionKind).toBe('chase_estoppel')
    })

    it('renders requested Estoppel with a derived target date safely', () => {
      expect(formatCondoDiligenceSummaryTargetDate('2026-09-12')).toBe('Sep 12')
      const condo = docs(
        [{ id: 'estoppel', label: 'Estoppel', status: 'outstanding', detail: null }],
        {
          estoppelReview: {
            ...buildDefaultCondoEstoppelReview(),
            reviewStatus: 'requested',
            dueDate: '2026-09-12',
          },
        },
      )
      const summary = buildCondoDiligenceOperationalSummary({ matterId, condo, now })
      expect(summary.estoppelStatusLabel).toBe('Requested — target response date Sep 12')
      expect(summary.estoppelAttention).toBe('Target date passed — review needed')
    })

    it('follows next-action priority order', () => {
      const baseDocs = buildDefaultCondoDiligence({ nowIso: () => '2026-01-01T00:00:00.000Z' }).requiredDocuments.map(
        (d) => ({ ...d, status: 'received' as const }),
      )

      expect(
        buildCondoDiligenceOperationalSummary({
          matterId,
          condo: docs(baseDocs.map((d) => (d.id === 'estoppel' ? { ...d, status: 'outstanding' } : d)), {
            estoppelReview: { ...buildDefaultCondoEstoppelReview(), reviewStatus: 'requested' },
          }),
          now,
        }).nextAction,
      ).toBe('Review or chase the Estoppel request.')

      expect(
        buildCondoDiligenceOperationalSummary({
          matterId,
          condo: docs(baseDocs.map((d) => (d.id === 'estoppel' ? { ...d, status: 'outstanding' } : d)), {
            estoppelReview: { ...buildDefaultCondoEstoppelReview(), reviewStatus: 'not_started' },
          }),
          now,
        }).nextAction,
      ).toBe('Request the Estoppel certificate.')

      expect(
        buildCondoDiligenceOperationalSummary({
          matterId,
          condo: docs(
            baseDocs.map((d) =>
              d.id === 'estoppel'
                ? { ...d, status: 'received' }
                : d.id === 'current_budget'
                  ? { ...d, status: 'outstanding' }
                  : d,
            ),
            { estoppelReview: { ...buildDefaultCondoEstoppelReview(), reviewStatus: 'reviewed' } },
          ),
          now,
        }).nextAction,
      ).toBe('Request outstanding association documents.')

      expect(
        buildCondoDiligenceOperationalSummary({
          matterId,
          condo: docs(
            baseDocs.map((d) =>
              d.id === 'estoppel'
                ? { ...d, status: 'received' }
                : d.id === 'current_budget'
                  ? { ...d, status: 'requested' }
                  : d,
            ),
            { estoppelReview: { ...buildDefaultCondoEstoppelReview(), reviewStatus: 'reviewed' } },
          ),
          now,
        }).nextAction,
      ).toBe('Follow up on requested association documents.')

      expect(
        buildCondoDiligenceOperationalSummary({
          matterId,
          condo: docs(baseDocs, {
            estoppelReview: { ...buildDefaultCondoEstoppelReview(), reviewStatus: 'reviewed' },
            findings: [{ id: 'f1', text: 'Special assessment disclosed' }],
          }),
          now,
        }).nextAction,
      ).toBe('Review and resolve open diligence findings.')

      expect(
        buildCondoDiligenceOperationalSummary({
          matterId,
          condo: docs(baseDocs, {
            estoppelReview: { ...buildDefaultCondoEstoppelReview(), reviewStatus: 'reviewed' },
          }),
          now,
        }).nextAction,
      ).toBe('Review the document pack and record lawyer findings.')
    })

    it('does not mutate input condo state', () => {
      const condo = docs(
        [{ id: 'estoppel', label: 'Estoppel', status: 'requested', detail: null }],
        {
          findings: [{ id: 'f1', text: 'Note' }],
          estoppelReview: {
            ...buildDefaultCondoEstoppelReview(),
            reviewStatus: 'requested',
            dueDate: '2026-09-01',
          },
        },
      )
      const before = structuredClone(condo)
      buildCondoDiligenceOperationalSummary({ matterId, condo, now })
      expect(condo).toEqual(before)
    })

    it('leaves existing Condo Diligence matter-status derivation unchanged', () => {
      const requiredDocuments = [
        { id: 'estoppel', label: 'Estoppel', status: 'received' as const, detail: null },
        { id: 'current_budget', label: 'Current budget', status: 'requested' as const, detail: null },
      ]
      expect(deriveCondoDiligenceMatterStatusFromChecklist({ requiredDocuments, findings: [] })).toBe('under_review')
      buildCondoDiligenceOperationalSummary({
        matterId,
        condo: docs(requiredDocuments),
        now,
      })
      expect(deriveCondoDiligenceMatterStatusFromChecklist({ requiredDocuments, findings: [] })).toBe('under_review')
      expect(deriveCondoDiligenceMatterStatusFromChecklist({ requiredDocuments, findings: [{ text: 'flagged' }] })).toBe(
        'flagged',
      )
    })
  })

  describe('buildCondoDiligenceReviewDashboard', () => {
    const matterId = 'm-review-dashboard'
    const now = new Date('2026-09-15T12:00:00')

    it('projects operational counts, nine review rows, and an operational-only disclaimer', () => {
      const condo = buildDefaultCondoDiligence({ nowIso: () => '2026-01-01T00:00:00.000Z' })
      condo.findings = [{ id: 'f1', text: 'Reserve shortfall flagged', linkedReviewTaskIds: [] }]
      condo.estoppelReview = {
        ...buildDefaultCondoEstoppelReview(),
        reviewStatus: 'issue_found',
        notes: 'Amounts mismatch',
      }
      condo.associationFinancialReview = {
        ...buildDefaultCondoAssociationFinancialReview(),
        financialRiskLevel: 'high',
      }
      condo.lawyerReviewCheckpoint = {
        ...buildDefaultCondoLawyerReviewCheckpoint(),
        status: 'follow_up_required',
        reviewedAt: '2026-09-10',
        linkedSummaryDocumentId: 'doc-sum-old',
      }

      const documents = [
        {
          id: 'doc-sum-new',
          matter_id: matterId,
          name: 'Internal Diligence Summary',
          category: 'Compliance' as const,
          document_subtype: CONDO_DILIGENCE_INTERNAL_SUMMARY_SUBTYPE,
          description: null,
          deletedAt: null,
          uploaded_at: '2026-09-12T10:00:00.000Z',
          generatedInternalSummary: {
            generatedType: 'condo_diligence_internal_summary' as const,
            generatedAt: '2026-09-12T10:00:00.000Z',
            sourceMatterId: matterId,
            content: 'Internal Diligence Summary — Lawyer Review Required\n\n## Status\nFlagged',
            visibility: 'internal' as const,
          },
        },
      ]

      const dashboard = buildCondoDiligenceReviewDashboard({
        matterId,
        condo,
        documents,
        activeReviewTaskCount: 2,
        now,
      })

      expect(dashboard.openFindingsCount).toBe(1)
      expect(dashboard.findingsLine).toContain('1')
      expect(dashboard.activeReviewTaskCount).toBe(2)
      expect(dashboard.latestInternalSummaryDocumentId).toBe('doc-sum-new')
      expect(dashboard.lawyerCheckpoint.linkedSummaryDocumentId).toBe('doc-sum-old')
      expect(dashboard.rows).toHaveLength(9)
      expect(dashboard.rows.map((r) => r.id)).toEqual([
        'estoppel',
        'sirs',
        'financial',
        'governance',
        'insurance',
        'disclosure',
        'questionnaire',
        'unit_closing',
        'lawyer_checkpoint',
      ])
      expect(dashboard.rows.find((r) => r.id === 'estoppel')?.attention).toBe(true)
      expect(dashboard.rows.find((r) => r.id === 'financial')?.attention).toBe(true)
      expect(dashboard.rows.find((r) => r.id === 'lawyer_checkpoint')?.attention).toBe(true)
      expect(dashboard.concernRowCount).toBeGreaterThanOrEqual(3)
      expect(dashboard.disclaimer.toLowerCase()).toContain('operational snapshot only')
      expect(dashboard.disclaimer.toLowerCase()).toContain('not a compliance determination')
      expect(dashboard.disclaimer.toLowerCase()).toContain('closing-readiness certification')
      expect(dashboard.nextAction.toLowerCase()).not.toContain('ready to close')
      expect(dashboard.rows.every((r) => r.sectionId.startsWith('condo-'))).toBe(true)
    })

    it('counts a linked Estoppel document from the default checklist', () => {
      const condo = buildDefaultCondoDiligence({ nowIso: () => '2026-01-01T00:00:00.000Z' })
      const dashboard = buildCondoDiligenceReviewDashboard({
        matterId,
        condo,
        documents: [
          {
            id: 'doc-estoppel',
            matter_id: matterId,
            name: 'Condo Estoppel Certificate.pdf',
            category: 'Compliance',
            document_subtype: null,
            description: null,
            deletedAt: null,
            uploaded_at: '2026-09-01T00:00:00.000Z',
          },
        ],
        now,
      })
      expect(dashboard.documentCounts.received).toBe(1)
      expect(dashboard.documentCounts.outstanding).toBe(condo.requiredDocuments.length - 1)
      expect(dashboard.nextAction).toBe('Request outstanding association documents.')
    })

    it('handles missing condo diligence without mutating inputs', () => {
      const documents: never[] = []
      const documentRequests: never[] = []
      const beforeDocs = JSON.stringify(documents)
      const beforeReqs = JSON.stringify(documentRequests)
      const dashboard = buildCondoDiligenceReviewDashboard({
        matterId,
        condo: null,
        documents,
        documentRequests,
        now,
      })
      expect(dashboard.documentCounts).toEqual({ received: 0, requested: 0, outstanding: 0, total: 0 })
      expect(dashboard.activeReviewTaskCount).toBe(0)
      expect(dashboard.concernRowCount).toBeGreaterThanOrEqual(0)
      expect(dashboard.rows).toHaveLength(9)
      expect(dashboard.matterStatus.label).toBe(condoDiligenceMatterStatusPresentation('not_started').label)
      expect(JSON.stringify(documents)).toBe(beforeDocs)
      expect(JSON.stringify(documentRequests)).toBe(beforeReqs)
    })

    it('marks insurance attention from governance insurance fields without inventing a separate review object', () => {
      const condo = buildDefaultCondoDiligence({ nowIso: () => '2026-01-01T00:00:00.000Z' })
      condo.associationRecordsGovernanceReview = {
        ...buildDefaultCondoAssociationRecordsGovernanceReview(),
        insuranceConcernLevel: 'high',
        insuranceReviewStatus: 'issue_found',
      }
      const dashboard = buildCondoDiligenceReviewDashboard({ matterId, condo, now })
      const insurance = dashboard.rows.find((r) => r.id === 'insurance')
      expect(insurance?.attention).toBe(true)
      expect(insurance?.sectionId).toBe('condo-association-records-governance-review')
      expect(condo.associationRecordsGovernanceReview).toEqual({
        ...buildDefaultCondoAssociationRecordsGovernanceReview(),
        insuranceConcernLevel: 'high',
        insuranceReviewStatus: 'issue_found',
      })
    })
  })

  describe('buildCondoDiligenceInternalReport', () => {
    const matterId = 'm-report'
    const now = new Date('2026-09-04T15:30:00')

    it('labels the report as an internal lawyer summary requiring review', () => {
      const condo = buildDefaultCondoDiligence({ nowIso: () => '2026-01-01T00:00:00.000Z' })
      const report = buildCondoDiligenceInternalReport({
        matterId,
        condo,
        matterLabel: 'FL-100 · 88 Gulf View Ct, Sarasota, FL',
        now,
      })
      expect(report.title).toBe('Internal Diligence Summary — Lawyer Review Required')
      expect(report.disclaimer.toLowerCase()).toContain('not a client-facing compliance certificate')
      expect(report.plainText).toContain(report.title)
      expect(report.plainText).toContain(report.disclaimer)
      expect(report.generatedAtLabel).toBe('2026-09-04 15:30')
    })

    it('includes document pack, all structured reviews, findings, requests, evidence, and notes', () => {
      const condo = buildDefaultCondoDiligence({ nowIso: () => '2026-01-01T00:00:00.000Z' })
      condo.estoppelReview = {
        ...buildDefaultCondoEstoppelReview(),
        reviewStatus: 'requested',
        dueDate: '2026-09-12',
        notes: 'Chase association',
      }
      condo.sirsMilestoneReview = {
        ...buildDefaultCondoSirsMilestoneReview(),
        applicability: 'applicable',
        result: 'pass_with_findings',
        notes: 'Phase 2 follow-up',
      }
      condo.associationFinancialReview = {
        ...buildDefaultCondoAssociationFinancialReview(),
        financialRiskLevel: 'medium',
        duesAmount: 450,
        duesFrequency: 'monthly',
      }
      condo.associationRecordsGovernanceReview = {
        ...buildDefaultCondoAssociationRecordsGovernanceReview(),
        rentalRestrictionStatus: 'restriction_noted',
        managementContactName: 'Bay Mgmt',
      }
      condo.disclosurePackageReview = {
        ...buildDefaultCondoDisclosurePackageReview(),
        packageCompletenessStatus: 'partial_or_incomplete',
        followUpNeeded: true,
        notes: 'Waiting on FAQ addendum',
      }
      condo.questionnaireLenderReview = {
        ...buildDefaultCondoQuestionnaireLenderReview(),
        applicability: 'appears_applicable',
        questionnaireStatus: 'requested',
        lenderName: 'Harbor Lending',
        notes: 'Waiting on condo questionnaire response',
      }
      condo.unitClosingDependenciesReview = {
        ...buildDefaultCondoUnitClosingDependenciesReview(),
        titleReviewStatus: 'in_review',
        closingDependencyStatus: 'open_item',
        dependencyNote: 'Confirm parking assignment before closing',
        notes: 'Unit closing dependency follow-up',
      }
      condo.findings = [{ id: 'f1', text: 'Special assessment disclosed' }]
      condo.notes = 'Matter-level diligence note'

      const report = buildCondoDiligenceInternalReport({
        matterId,
        condo,
        documents: [
          {
            matter_id: matterId,
            name: 'Condo Estoppel Certificate.pdf',
            category: 'Compliance',
            document_subtype: null,
            description: null,
            deletedAt: null,
          },
        ],
        documentRequests: [
          {
            matter_id: matterId,
            title: 'Board minutes request',
            description: 'Recent board minutes',
            category: 'Compliance',
            status: 'open',
          },
        ],
        now,
      })

      const titles = report.sections.map((s) => s.title)
      expect(titles).toEqual([
        'Document pack status',
        'Estoppel review',
        'Structural / SIRS review',
        'Financial review',
        'Records / governance review',
        'Disclosure package review',
        'Questionnaire / lender review',
        'Unit & closing dependencies',
        'Lawyer review checkpoint',
        'Open findings',
        'Open requests',
        'Evidence links',
        'Lawyer notes',
      ])
      expect(report.sections.find((s) => s.title === 'Open findings')?.lines[0]).toContain('Special assessment disclosed')
      expect(report.sections.find((s) => s.title === 'Evidence links')?.lines.some((l) => l.includes('Estoppel'))).toBe(
        true,
      )
      expect(report.sections.find((s) => s.title === 'Open requests')?.lines.some((l) => l.includes('Board minutes'))).toBe(
        true,
      )
      expect(report.plainText).toContain('Chase association')
      expect(report.plainText).toContain('Bay Mgmt')
      expect(report.plainText).toContain('Waiting on FAQ addendum')
      expect(report.plainText).toContain('Harbor Lending')
      expect(report.plainText).toContain('Waiting on condo questionnaire response')
      expect(report.plainText).toContain('Confirm parking assignment before closing')
      expect(report.plainText).toContain('Unit closing dependency follow-up')
      expect(report.plainText).toContain('Matter-level diligence note')
    })

    it('behaves safely with missing condo state and does not mutate input', () => {
      const missing = buildCondoDiligenceInternalReport({ matterId, condo: null, now })
      expect(missing.sections.length).toBeGreaterThan(0)
      expect(missing.sections.find((s) => s.title === 'Open findings')?.lines).toEqual(['No findings recorded'])
      expect(missing.sections.find((s) => s.title === 'Evidence links')?.lines).toEqual([
        'No matching linked documents',
      ])

      const condo = buildDefaultCondoDiligence({ nowIso: () => '2026-01-01T00:00:00.000Z' })
      const before = structuredClone(condo)
      buildCondoDiligenceInternalReport({ matterId, condo, now })
      expect(condo).toEqual(before)
    })

    it('does not change operational summary next-action priority rules', () => {
      const condo = buildDefaultCondoDiligence({ nowIso: () => '2026-01-01T00:00:00.000Z' })
      const before = buildCondoDiligenceOperationalSummary({ matterId, condo, now }).nextAction
      buildCondoDiligenceInternalReport({ matterId, condo, now })
      expect(buildCondoDiligenceOperationalSummary({ matterId, condo, now }).nextAction).toBe(before)
      expect(before).toBe('Request the Estoppel certificate.')
    })
  })

  describe('buildCondoDiligenceSummaryDraftDocumentInput', () => {
    const matterId = 'm-draft'
    const now = new Date('2026-09-04T15:30:00')

    it('builds an internal Compliance draft with immutable summary metadata', () => {
      const condo = buildDefaultCondoDiligence({ nowIso: () => '2026-01-01T00:00:00.000Z' })
      const report = buildCondoDiligenceInternalReport({
        matterId,
        condo,
        matterLabel: 'FL-200 · Test Address, FL',
        now,
      })
      const draft = buildCondoDiligenceSummaryDraftDocumentInput({
        matterId,
        uploadedByStaffId: 'staff-1',
        report,
        generatedAtIso: '2026-09-04T15:30:00.000Z',
        id: 'doc-summary-1',
      })
      expect(draft).not.toBeNull()
      expect(draft?.category).toBe('Compliance')
      expect(draft?.status).toBe('draft')
      expect(draft?.document_subtype).toBe(CONDO_DILIGENCE_INTERNAL_SUMMARY_SUBTYPE)
      expect(draft?.name).toContain('Internal Condo Diligence Summary')
      expect(draft?.name).toContain('2026-09-04 15:30')
      expect(draft?.source).toContain('internal')
      expect(draft?.generatedInternalSummary).toEqual({
        generatedType: 'condo_diligence_internal_summary',
        generatedAt: '2026-09-04T15:30:00.000Z',
        sourceMatterId: matterId,
        content: report.plainText,
        visibility: 'internal',
      })
      expect(isCondoDiligenceInternalSummaryDocument({
        name: draft!.name,
        document_subtype: draft!.document_subtype ?? null,
        generatedInternalSummary: draft!.generatedInternalSummary,
      })).toBe(true)
    })

    it('returns null when staff or content is missing', () => {
      const report = buildCondoDiligenceInternalReport({
        matterId,
        condo: buildDefaultCondoDiligence({ nowIso: () => '2026-01-01T00:00:00.000Z' }),
        now,
      })
      expect(
        buildCondoDiligenceSummaryDraftDocumentInput({
          matterId,
          uploadedByStaffId: '',
          report,
        }),
      ).toBeNull()
      expect(
        buildCondoDiligenceSummaryDraftDocumentInput({
          matterId,
          uploadedByStaffId: 'staff-1',
          report: { ...report, plainText: '   ' },
        }),
      ).toBeNull()
    })

    it('identifies saved drafts by metadata without treating ordinary uploads as summaries', () => {
      expect(
        isCondoDiligenceInternalSummaryDocument({
          name: 'HUD-1.pdf',
          document_subtype: null,
          generatedInternalSummary: undefined,
        }),
      ).toBe(false)
      expect(
        isCondoDiligenceInternalSummaryDocument({
          name: 'Internal Condo Diligence Summary — 2026-09-04 15:30',
          document_subtype: CONDO_DILIGENCE_INTERNAL_SUMMARY_SUBTYPE,
          generatedInternalSummary: {
            generatedType: 'condo_diligence_internal_summary',
            generatedAt: '2026-09-04T15:30:00.000Z',
            sourceMatterId: matterId,
            content: 'SNAPSHOT ONLY',
            visibility: 'internal',
          },
        }),
      ).toBe(true)
    })
  })

  describe('listCondoDiligenceInternalSummaryDocuments', () => {
    const baseDoc = {
      matter_id: 'm-hist',
      category: 'Compliance' as const,
      document_subtype: null as string | null,
      description: null as string | null,
      document_date: null as string | null,
      source: null as string | null,
      uploaded_by_staff_id: 'staff-1',
      status: 'draft' as const,
      deletedAt: null as string | null,
    }

    it('returns only internal summary docs newest-first by generatedAt', () => {
      const ordinary = {
        ...baseDoc,
        id: 'doc-ordinary',
        name: 'Budget.pdf',
        category: 'Closing' as const,
        uploaded_at: '2026-09-05T12:00:00.000Z',
      }
      const older = {
        ...baseDoc,
        id: 'doc-older',
        name: 'Internal Condo Diligence Summary — older',
        document_subtype: CONDO_DILIGENCE_INTERNAL_SUMMARY_SUBTYPE,
        uploaded_at: '2026-09-01T10:00:00.000Z',
        generatedInternalSummary: {
          generatedType: 'condo_diligence_internal_summary' as const,
          generatedAt: '2026-09-01T10:00:00.000Z',
          sourceMatterId: 'm-hist',
          content: 'older snapshot',
          visibility: 'internal' as const,
        },
      }
      const newer = {
        ...baseDoc,
        id: 'doc-newer',
        name: 'Internal Condo Diligence Summary — newer',
        document_subtype: CONDO_DILIGENCE_INTERNAL_SUMMARY_SUBTYPE,
        uploaded_at: '2026-09-03T10:00:00.000Z',
        generatedInternalSummary: {
          generatedType: 'condo_diligence_internal_summary' as const,
          generatedAt: '2026-09-04T08:00:00.000Z',
          sourceMatterId: 'm-hist',
          content: 'newer snapshot',
          visibility: 'internal' as const,
        },
      }
      const deleted = {
        ...newer,
        id: 'doc-deleted',
        name: 'Internal Condo Diligence Summary — deleted',
        deletedAt: '2026-09-04T09:00:00.000Z',
      }

      const listed = listCondoDiligenceInternalSummaryDocuments([ordinary, older, newer, deleted])
      expect(listed.map((d) => d.id)).toEqual(['doc-newer', 'doc-older'])
    })

    it('returns an empty list when no summaries exist', () => {
      expect(
        listCondoDiligenceInternalSummaryDocuments([
          {
            ...baseDoc,
            id: 'doc-1',
            name: 'Title.pdf',
            category: 'Title' as const,
            uploaded_at: '2026-09-01T00:00:00.000Z',
          },
        ]),
      ).toEqual([])
    })
  })

  describe('listCondoDiligenceReviewMemoDocuments', () => {
    const baseDoc = {
      matter_id: 'm-memo-hist',
      category: 'Compliance' as const,
      document_subtype: null as string | null,
      description: null as string | null,
      document_date: null as string | null,
      source: null as string | null,
      uploaded_by_staff_id: 'staff-1',
      status: 'draft' as const,
      deletedAt: null as string | null,
    }

    it('identifies memo snapshots without treating summaries as memos', () => {
      expect(
        isCondoDiligenceReviewMemoDocument({
          name: 'Budget.pdf',
          document_subtype: null,
          generatedInternalSummary: undefined,
        }),
      ).toBe(false)
      expect(
        isCondoDiligenceReviewMemoDocument({
          name: 'Internal Condo Diligence Review Memo — 2026-09-05',
          document_subtype: CONDO_DILIGENCE_REVIEW_MEMO_SUBTYPE,
          generatedInternalSummary: {
            generatedType: 'condo_diligence_review_memo',
            generatedAt: '2026-09-05T12:00:00.000Z',
            sourceMatterId: 'm-memo-hist',
            content: 'MEMO SNAPSHOT',
            visibility: 'internal',
          },
        }),
      ).toBe(true)
      expect(
        isCondoDiligenceInternalSummaryDocument({
          name: 'Internal Condo Diligence Review Memo — 2026-09-05',
          document_subtype: CONDO_DILIGENCE_REVIEW_MEMO_SUBTYPE,
          generatedInternalSummary: {
            generatedType: 'condo_diligence_review_memo',
            generatedAt: '2026-09-05T12:00:00.000Z',
            sourceMatterId: 'm-memo-hist',
            content: 'MEMO SNAPSHOT',
            visibility: 'internal',
          },
        }),
      ).toBe(false)
    })

    it('returns only review memo docs newest-first and excludes summaries', () => {
      const summary = {
        ...baseDoc,
        id: 'doc-summary',
        name: 'Internal Condo Diligence Summary — snap',
        document_subtype: CONDO_DILIGENCE_INTERNAL_SUMMARY_SUBTYPE,
        uploaded_at: '2026-09-05T12:00:00.000Z',
        generatedInternalSummary: {
          generatedType: 'condo_diligence_internal_summary' as const,
          generatedAt: '2026-09-05T12:00:00.000Z',
          sourceMatterId: 'm-memo-hist',
          content: 'summary snapshot',
          visibility: 'internal' as const,
        },
      }
      const olderMemo = {
        ...baseDoc,
        id: 'doc-memo-older',
        name: 'Internal Condo Diligence Review Memo — older',
        document_subtype: CONDO_DILIGENCE_REVIEW_MEMO_SUBTYPE,
        uploaded_at: '2026-09-01T10:00:00.000Z',
        generatedInternalSummary: {
          generatedType: 'condo_diligence_review_memo' as const,
          generatedAt: '2026-09-01T10:00:00.000Z',
          sourceMatterId: 'm-memo-hist',
          content: 'older memo',
          visibility: 'internal' as const,
        },
      }
      const newerMemo = {
        ...baseDoc,
        id: 'doc-memo-newer',
        name: 'Internal Condo Diligence Review Memo — newer',
        document_subtype: CONDO_DILIGENCE_REVIEW_MEMO_SUBTYPE,
        uploaded_at: '2026-09-03T10:00:00.000Z',
        generatedInternalSummary: {
          generatedType: 'condo_diligence_review_memo' as const,
          generatedAt: '2026-09-04T08:00:00.000Z',
          sourceMatterId: 'm-memo-hist',
          content: 'newer memo',
          visibility: 'internal' as const,
        },
      }
      const deletedMemo = {
        ...newerMemo,
        id: 'doc-memo-deleted',
        deletedAt: '2026-09-04T09:00:00.000Z',
      }

      const listed = listCondoDiligenceReviewMemoDocuments([
        summary,
        olderMemo,
        newerMemo,
        deletedMemo,
      ])
      expect(listed.map((d) => d.id)).toEqual(['doc-memo-newer', 'doc-memo-older'])
      expect(listCondoDiligenceInternalSummaryDocuments([summary, olderMemo, newerMemo]).map((d) => d.id)).toEqual([
        'doc-summary',
      ])
    })
  })

  describe('buildCondoDiligenceReviewMemo', () => {
    const matterId = 'm-review-memo'
    const now = new Date('2026-09-05T12:00:00')

    it('builds a concise dated memo from the review dashboard without readiness language', () => {
      const condo = buildDefaultCondoDiligence({ nowIso: () => '2026-01-01T00:00:00.000Z' })
      condo.findings = [{ id: 'f1', text: 'Reserve shortfall flagged' }]
      condo.estoppelReview = {
        ...buildDefaultCondoEstoppelReview(),
        reviewStatus: 'issue_found',
      }
      const dashboard = buildCondoDiligenceReviewDashboard({
        matterId,
        condo,
        activeReviewTaskCount: 2,
        now,
      })
      const memo = buildCondoDiligenceReviewMemo({
        dashboard,
        matterLabel: 'FL-200 · 88 Gulf View Ct, Sarasota, FL',
        now,
      })

      expect(memo.title).toBe('Internal Condo Diligence Review Memo')
      expect(memo.generatedAtLabel).toBe('2026-09-05 12:00')
      expect(memo.matterLabel).toContain('FL-200')
      expect(memo.plainText).toContain(memo.title)
      expect(memo.plainText).toContain('Next action:')
      expect(memo.plainText).toContain('Lawyer review checkpoint')
      expect(memo.disclaimer.toLowerCase()).toContain('internal lawyer work product only')
      expect(memo.plainText.toLowerCase()).not.toContain('ready to close')
      expect(memo.plainText.toLowerCase()).not.toContain('approved for closing')
      expect(memo.sections.map((s) => s.title)).toEqual([
        'Snapshot',
        'Review areas',
        'Lawyer review checkpoint',
        'Disclaimer',
      ])
    })
  })

  describe('buildCondoDiligenceReviewMemoDraftDocumentInput', () => {
    const matterId = 'm-memo-draft'
    const now = new Date('2026-09-05T12:00:00')

    it('builds an internal Compliance draft with immutable memo metadata', () => {
      const condo = buildDefaultCondoDiligence({ nowIso: () => '2026-01-01T00:00:00.000Z' })
      const dashboard = buildCondoDiligenceReviewDashboard({ matterId, condo, now })
      const memo = buildCondoDiligenceReviewMemo({
        dashboard,
        matterLabel: 'FL-200 · Test Address, FL',
        now,
      })
      const draft = buildCondoDiligenceReviewMemoDraftDocumentInput({
        matterId,
        uploadedByStaffId: 'staff-1',
        memo,
        generatedAtIso: '2026-09-05T12:00:00.000Z',
        id: 'doc-memo-1',
      })
      expect(draft).not.toBeNull()
      expect(draft?.category).toBe('Compliance')
      expect(draft?.status).toBe('draft')
      expect(draft?.document_subtype).toBe(CONDO_DILIGENCE_REVIEW_MEMO_SUBTYPE)
      expect(draft?.name).toContain('Internal Condo Diligence Review Memo')
      expect(draft?.name).toContain('2026-09-05 12:00')
      expect(draft?.source).toContain('internal memo')
      expect(draft?.generatedInternalSummary).toEqual({
        generatedType: 'condo_diligence_review_memo',
        generatedAt: '2026-09-05T12:00:00.000Z',
        sourceMatterId: matterId,
        content: memo.plainText,
        visibility: 'internal',
      })
      expect(
        isCondoDiligenceReviewMemoDocument({
          name: draft!.name,
          document_subtype: draft!.document_subtype ?? null,
          generatedInternalSummary: draft!.generatedInternalSummary,
        }),
      ).toBe(true)
      expect(
        isCondoDiligenceInternalSummaryDocument({
          name: draft!.name,
          document_subtype: draft!.document_subtype ?? null,
          generatedInternalSummary: draft!.generatedInternalSummary,
        }),
      ).toBe(false)
      expect(
        listCondoDiligenceReviewMemoDocuments([
          {
            id: 'doc-memo-1',
            name: draft!.name,
            deletedAt: null,
            uploaded_at: '2026-09-05T12:00:00.000Z',
            document_subtype: draft!.document_subtype ?? null,
            generatedInternalSummary: draft!.generatedInternalSummary,
          },
        ]).map((d) => d.id),
      ).toEqual(['doc-memo-1'])
    })

    it('returns null when staff or content is missing', () => {
      const condo = buildDefaultCondoDiligence({ nowIso: () => '2026-01-01T00:00:00.000Z' })
      const dashboard = buildCondoDiligenceReviewDashboard({ matterId, condo, now })
      const memo = buildCondoDiligenceReviewMemo({ dashboard, now })
      expect(
        buildCondoDiligenceReviewMemoDraftDocumentInput({
          matterId,
          uploadedByStaffId: '',
          memo,
        }),
      ).toBeNull()
      expect(
        buildCondoDiligenceReviewMemoDraftDocumentInput({
          matterId,
          uploadedByStaffId: 'staff-1',
          memo: { ...memo, plainText: '   ' },
        }),
      ).toBeNull()
    })
  })

  describe('compareCondoDiligenceInternalSummaryPlainText', () => {
    const earlierContent = [
      'Internal Diligence Summary — Lawyer Review Required',
      'Internal lawyer work product only.',
      'Matter: FL-100',
      'Generated: 2026-09-01 10:00',
      '',
      '## Estoppel review',
      '- Review status: Pending',
      '- Amount due: $100',
      '',
      '## Financial review',
      '- Financial risk: Medium',
      '- Notes: —',
    ].join('\n')

    const newerContent = [
      'Internal Diligence Summary — Lawyer Review Required',
      'Internal lawyer work product only.',
      'Matter: FL-100',
      'Generated: 2026-09-04 15:30',
      '',
      '## Estoppel review',
      '- Review status: Cleared',
      '- Amount due: $50',
      '- Violations / liens: none',
      '',
      '## Financial review',
      '- Financial risk: Medium',
      '- Notes: —',
    ].join('\n')

    it('parses ## sections and preamble from saved plain text', () => {
      const parsed = parseCondoDiligenceInternalSummaryPlainText(earlierContent)
      expect(parsed.preambleLines[0]).toContain('Internal Diligence Summary')
      expect(parsed.sections.map((s) => s.title)).toEqual(['Estoppel review', 'Financial review'])
      expect(parsed.sections[0].lines).toContain('Review status: Pending')
    })

    it('reports labeled line changes grouped by section without regenerating content', () => {
      const comparison = compareCondoDiligenceInternalSummaryPlainText({
        earlierContent,
        newerContent,
        earlierSnapshotId: 'earlier',
        newerSnapshotId: 'newer',
      })
      expect(comparison.earlierSnapshotId).toBe('earlier')
      expect(comparison.newerSnapshotId).toBe('newer')
      expect(comparison.compactSummary.unchanged).toBe(false)
      expect(comparison.compactSummary.linesChanged).toBeGreaterThanOrEqual(2)
      expect(comparison.compactSummary.linesAdded).toBeGreaterThanOrEqual(1)
      expect(comparison.disclaimer).toMatch(/not a compliance determination/i)

      const estoppel = comparison.sectionChanges.find((s) => s.sectionTitle === 'Estoppel review')
      expect(estoppel).toBeTruthy()
      expect(estoppel?.changes).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            kind: 'changed',
            label: 'Review status',
            earlierValue: 'Pending',
            newerValue: 'Cleared',
          }),
          expect.objectContaining({
            kind: 'added',
            label: 'Violations / liens',
            newerValue: 'none',
          }),
        ]),
      )

      const financial = comparison.sectionChanges.find((s) => s.sectionTitle === 'Financial review')
      expect(financial).toBeUndefined()
    })

    it('returns unchanged when snapshot text is identical', () => {
      const comparison = compareCondoDiligenceInternalSummaryPlainText({
        earlierContent,
        newerContent: earlierContent,
      })
      expect(comparison.compactSummary).toEqual({
        sectionsChanged: 0,
        linesAdded: 0,
        linesRemoved: 0,
        linesChanged: 0,
        unchanged: true,
      })
      expect(comparison.sectionChanges).toEqual([])
    })
  })
})
