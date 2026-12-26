/**
 * Demo-local domain types (`Demo*`) — implementation of the conceptual model documented in
 * `lib/domain/system-contract.ts`. That file names domains, relationships, and known divergences
 * (mixed casing, multiple status concepts, split FinCEN storage, etc.); this file remains the
 * authoritative TypeScript shape for browser-backed demo state. Do not treat `types/database.ts` as parallel truth.
 */
import type { DemoMatterStatus } from './matterStatus'

export type { DemoMatterStatus } from './matterStatus'
export type { MatterStage } from '@/lib/status'

export type MatterMilestoneStatus =
  | 'instruction_received' | 'aml_checks_started' | 'aml_checks_complete'
  | 'title_search_started' | 'title_search_complete' | 'contracts_received'
  | 'contracts_signed' | 'closing_date_set' | 'closed'

export type DemoMilestoneLog = {
  id: string
  matter_id: string
  status: MatterMilestoneStatus
  label: string
  logged_at: string
  note?: string
}

export type DemoTaskStatus = 'not_started' | 'in_progress' | 'completed'


export type DemoPartyType = 'individual' | 'entity'

export type DemoTask = {
  id: string
  title: string
  status: DemoTaskStatus
  deletedAt: string | null
}

export type DemoTimelineEvent = {
  id: string
  at: string
  note: string
  deletedAt: string | null
}

export type DemoParty = {
  id: string
  name: string
  /** Absent on very old demo/local data — do not assume entity. */
  type?: DemoPartyType
  email: string
  phone: string
}

export type DemoStaffProfile = {
  id: string
  full_name: string
  role: string
  email: string
}

export type FinCENReportStatus = 'not_started' | 'in_progress' | 'ready'

export type FinCENCertStatus = 'pending_client' | 'submitted'

export type FinCENBeneficialOwner = {
  id: string
  fullName: string
  dob: string
  address: string
  citizenship: string
  tin: string
  /** Government-issued ID — type, number, and issuer (31 CFR 1031.320); no document image required. */
  govIdType: string
  govIdNumber: string
  govIdIssuer: string
  certifiedAt: string | null
}

/**
 * Token-based certification request to the entity buyer (beneficial ownership).
 * Mirrors `DemoIntakeLead` but scoped to BO certification.
 */
export type DemoFinCENCertRequest = {
  id: string
  token: string
  matterId: string
  createdAt: string
  recipientName: string
  recipientEmail: string
  /** e.g. `/demo/fincen-cert/[token]` */
  certUrl: string
  status: FinCENCertStatus
  submittedAt: string | null
  submittedOwners: FinCENBeneficialOwner[] | null
}

export type FinCENReportingParty = {
  firmName: string
  firmAddress: string
  firmEin: string
  filingAttorney: string
}

export type FinCENPropertyInfo = {
  purchaserEntityName: string
  purchaserEntityType: string
  purchaserEin: string
  stateOfFormation: string
  paymentMethods: string[]
  totalCashAmount: string
}

export type DemoFinCEN = {
  reportStatus: FinCENReportStatus
  completedFields: number
  reportingParty: FinCENReportingParty
  propertyInfo: FinCENPropertyInfo
  beneficialOwners: FinCENBeneficialOwner[]
  certRequest: DemoFinCENCertRequest | null
  retentionDeadline: string | null
}

/**
 * Florida property-tax / tax-deed issue kinds (multi-select).
 * A matter may involve more than one kind at once.
 * Operational taxonomy only — not a legal determination.
 */
export type DemoPropertyTaxIssueKind =
  | 'assessment_vab'
  | 'ownership_change_tax_risk'
  | 'delinquent_tax_deed_surplus'

/** How a recorded date was obtained. Never implies the date is legally controlling. */
export type DemoPropertyTaxDateSource =
  | 'client_reported'
  | 'documented'
  | 'firm_verified'
  | 'unknown'

/**
 * ISO date-only (`YYYY-MM-DD`) when present, plus verification/source state.
 * Do not treat `date` as a calculated statutory deadline.
 */
export type DemoPropertyTaxDatedValue = {
  /** ISO date-only `YYYY-MM-DD`, or null when unknown. */
  date: string | null
  source: DemoPropertyTaxDateSource
}

/** Per-kind operational status — not a clearance, entitlement, or filing status. */
export type DemoPropertyTaxIssueStatus =
  | 'not_started'
  | 'in_progress'
  | 'needs_more_info'
  | 'ready_for_attorney_review'
  /** Internal hand-off flag — not a legal referral determination or filing instruction. */
  | 'needs_property_tax_specialist_review'

/** Assessment / exemption / classification / portability / deferral / VAB facts. */
export type DemoPropertyTaxAssessmentReportedIssueType =
  | 'assessed_value'
  | 'exemption'
  | 'classification'
  | 'portability'
  | 'deferral'
  | 'other'
  | 'unknown'

export type DemoPropertyTaxAssessmentVabIssue = {
  kind: 'assessment_vab'
  status: DemoPropertyTaxIssueStatus
  notes: string
  parcelOrFolio: string
  /**
   * Tax year shown on the notice or correspondence (free text, e.g. `2026`).
   * Collected for staff or lawyer review — verify before action; not a filing-year
   * determination and not used to calculate deadlines.
   */
  taxYear: string
  /** Whether the client reports receiving a TRIM or similar notice. */
  noticeReceived: boolean | null
  reportedIssueType: DemoPropertyTaxAssessmentReportedIssueType
  /** Whether a VAB petition has been filed (client/staff reported — not a filing status). */
  vabPetitionFiled: boolean | null
  /**
   * Notice mailing or issue date as entered for staff or lawyer review.
   * Not a statutory deadline and not inferred automatically.
   */
  noticeMailingDate: DemoPropertyTaxDatedValue
  /**
   * Notice received date as entered for staff or lawyer review.
   * Not a statutory deadline and not inferred automatically.
   */
  noticeReceivedDate: DemoPropertyTaxDatedValue
  /**
   * Legacy single TRIM/notice date. Prefer `noticeMailingDate` / `noticeReceivedDate`.
   * Still normalized for older persisted rows and mirrored from mailing when set.
   */
  trimNoticeDate: DemoPropertyTaxDatedValue
  vabFilingDate: DemoPropertyTaxDatedValue
  vabHearingDate: DemoPropertyTaxDatedValue
  /** Checklist item ids the client/staff marks as available (not document requests). */
  availableDocumentIds: string[]
}

export type DemoPropertyTaxBuyerIntendedUse =
  | 'owner_occupant'
  | 'flipper_investor'
  | 'rental_landlord'
  | 'llc_entity'
  | 'other'
  | 'unknown'

export type DemoPropertyTaxTriState = 'yes' | 'no' | 'unknown'

/**
 * Ownership-change / purchase–sale tax-bill reliance facts
 * (e.g. buyer may be relying on seller’s current bill after change of ownership).
 */
export type DemoPropertyTaxOwnershipChangeTaxRiskIssue = {
  kind: 'ownership_change_tax_risk'
  status: DemoPropertyTaxIssueStatus
  notes: string
  parcelOrFolio: string
  buyerIntendedUse: DemoPropertyTaxBuyerIntendedUse
  sellerHomesteadStatus: DemoPropertyTaxTriState
  taxBillOrTrimAvailable: boolean | null
  /** Client reports relying on seller’s current tax bill / estimate. */
  relyingOnSellerCurrentBill: boolean | null
  closingOrTransferDate: DemoPropertyTaxDatedValue
  estimatedTaxBillDate: DemoPropertyTaxDatedValue
  availableDocumentIds: string[]
}

export type DemoPropertyTaxDelinquentSituation =
  | 'unpaid_delinquent_taxes'
  | 'tax_certificate'
  | 'redemption'
  | 'tax_deed_application'
  | 'tax_deed_sale'
  | 'clerk_surplus_notice'
  | 'other_unknown'

export type DemoPropertyTaxDelinquentClientRole =
  | 'current_owner'
  | 'former_owner'
  | 'heir_personal_representative'
  | 'buyer_investor'
  | 'lienholder'
  | 'tax_certificate_holder'
  | 'other'
  | 'unknown'

/** Delinquent tax / certificate / tax deed / redemption / surplus facts. */
export type DemoPropertyTaxDelinquentTaxDeedSurplusIssue = {
  kind: 'delinquent_tax_deed_surplus'
  status: DemoPropertyTaxIssueStatus
  notes: string
  parcelOrFolio: string
  taxCertificateOrDeedCaseRef: string
  situations: DemoPropertyTaxDelinquentSituation[]
  clientRole: DemoPropertyTaxDelinquentClientRole
  taxCertificateDate: DemoPropertyTaxDatedValue
  taxDeedApplicationDate: DemoPropertyTaxDatedValue
  taxDeedSaleDate: DemoPropertyTaxDatedValue
  surplusNoticeDate: DemoPropertyTaxDatedValue
  /** Deadline stated on the surplus notice (as entered — not calculated). */
  surplusNoticeDeadlineDate: DemoPropertyTaxDatedValue
  availableDocumentIds: string[]
}

export type DemoPropertyTaxIssueByKind = {
  assessment_vab?: DemoPropertyTaxAssessmentVabIssue
  ownership_change_tax_risk?: DemoPropertyTaxOwnershipChangeTaxRiskIssue
  delinquent_tax_deed_surplus?: DemoPropertyTaxDelinquentTaxDeedSurplusIssue
}

/**
 * Parent answer for the optional Florida property-tax branch.
 * `unknown` may persist without forcing issue-kind classification.
 */
export type DemoPropertyTaxInvolvementAnswer = 'yes' | 'no' | 'unknown'

/**
 * Additive Florida property-tax / tax-deed branch on intake/matter.
 * Organizes facts and workflows only — not tax advice, entitlement, lien priority, or a filing service.
 */
export type DemoPropertyTaxIssue = {
  /**
   * When false, branch is inactive for lead/matter workflows.
   * Derived from `involvement` (`yes`/`unknown` → true, `no` → false) on write.
   */
  enabled: boolean
  /** Parent Yes / No / Unknown answer. Absent on older payloads — inferred from `enabled`. */
  involvement: DemoPropertyTaxInvolvementAnswer
  /** Multi-select; empty when inactive or none chosen. */
  kinds: DemoPropertyTaxIssueKind[]
  /** Independent nested data/status for each selected kind. */
  byKind: DemoPropertyTaxIssueByKind
  /** Shared factual fields (optional). Property address stays on the intake snapshot. */
  floridaCounty: string
  parcelOrFolio: string
  clientIssueDescription: string
  opposingPartyOrAgency: string
  internalNotes: string
}

/** Whether the seller lives in the property. Absent on older matters means unknown. */
export type DemoSellerOccupancy = 'owner_occupied' | 'non_owner_occupied' | 'unknown'

/** Purchase-contract form recorded on the matter. Absent on older matters means not recorded. */
export type DemoContractFormVersion =
  | 'unknown'
  | 'fr_bar_7x_rev_2_26'
  | 'fr_bar_asis_7x_rev_2_26'
  | 'fr_bar_8_rev_12_26'
  | 'fr_bar_asis_8_rev_12_26'
  | 'vac_15'
  | 'vac_16'

export type DemoMatter = {
  id: string
  file_id: string
  status: DemoMatterStatus
  deletedAt: string | null
  matter_type: string
  portal_token: string
  property: {
    address: string
    county: string
    property_type: 'Single-Family Home' | 'Condo' | 'Townhouse' | 'Commercial' | 'Land'
  }
  buyer: DemoParty
  seller: DemoParty

  // Additional demo-only matter fields used by the /demo/matters detail modal.
  transactionType: string
  purchasePrice: number
  financingType: string
  loanNumber: string
  lenderName: string
  lenderEmail: string
  buyerEmail: string
  buyerPhone: string
  sellerEmail: string
  sellerPhone: string
  buyerAgent: string
  listingAgent: string
  assignedAttorney: string
  assignedParalegal: string
  contractDate: string
  inspectionDeadline: string
  financingDeadline: string
  titleCommitmentDeadline: string
  possessionDate: string
  fileOpenedDate: string
  hoaFlag: boolean
  referralSource: string
  specialNotes: string
  fincen?: DemoFinCEN
  /**
   * Optional Florida property-tax / tax-deed issue branch (additive).
   * Absent on older persisted matters — normalize before use.
   */
  propertyTaxIssue?: DemoPropertyTaxIssue
  /**
   * Optional operational triage classification (additive).
   * Distinct from free-text `matter_type`, intake `transactionRole`, and `property.property_type`.
   * Absent on older persisted matters — normalize before use.
   */
  transactionContext?: DemoTransactionContext
  /**
   * Staff record that wire instructions were verified by calling a known phone number.
   * Absent on older persisted matters. Cleared-to-close readiness stays blocked until both are set.
   */
  wireInstructionPhoneVerifiedAt?: string | null
  wireInstructionPhoneVerifiedByStaffId?: string | null
  /**
   * Seller occupancy for identity-check routing.
   * Absent on older persisted matters and treated as unknown.
   */
  sellerOccupancy?: DemoSellerOccupancy | null
  /**
   * Staff record that seller identity was checked for vacant land or a non-owner-occupied seller.
   * Absent on older persisted matters. Do not store an SSN, ITIN, or tax ID here.
   */
  sellerIdentityCheckedAt?: string | null
  sellerIdentityCheckedByStaffId?: string | null
  /**
   * Staff record that the seller payoff was sent, with the sent date and staff initial.
   * Absent on older persisted matters. Separate from the checklist task that requests the payoff.
   */
  payoffSentDate?: string | null
  payoffSentByStaffId?: string | null
  payoffSentByInitial?: string | null
  /**
   * Staff record that the mortgage was recorded, with the recording date and staff initial.
   * Absent on older persisted matters. Separate from the checklist task that records the deed and mortgage.
   */
  mortgageRecordedDate?: string | null
  mortgageRecordedByStaffId?: string | null
  mortgageRecordedByInitial?: string | null
  /**
   * Purchase-contract form version read from the executed contract footer.
   * Absent on older persisted matters. Do not rewrite a signed contract onto a later form.
   */
  contractFormVersion?: DemoContractFormVersion | null

  key_dates: {
    effective_date: string
    inspection_deadline: string
    loan_approval_deadline: string
    closing_date: string
  }
  tasks: DemoTask[]
  timeline: DemoTimelineEvent[]
}

/** Matter-level Florida condo diligence (demo). */
export type DemoCondoDiligenceMatterStatus =
  | 'not_started'
  | 'in_progress'
  | 'under_review'
  | 'cleared'
  | 'flagged'

export type DemoCondoDiligenceDocStatus = 'outstanding' | 'requested' | 'received'

export type DemoCondoDiligenceRequiredDocument = {
  id: string
  label: string
  status: DemoCondoDiligenceDocStatus
  detail?: string | null
}

/** One-line or short finding; list grows in UI over time. */
export type DemoCondoDiligenceFinding = {
  id: string
  text: string
  /**
   * Optional links to internal Condo Diligence summary review tasks (`DemoMatterReviewTask.id`).
   * Absent on older persisted findings. Lawyer-controlled only — not shared to the client portal.
   */
  linkedReviewTaskIds?: string[]
}

/** Structured estoppel review (demo) — complements the Estoppel checklist row. */
export type DemoCondoEstoppelSpecialAssessmentStatus = 'unknown' | 'none' | 'disclosed'
export type DemoCondoEstoppelViolationOrLienStatus = 'unknown' | 'none' | 'disclosed'
export type DemoCondoEstoppelReviewStatus =
  | 'not_started'
  | 'requested'
  | 'received'
  | 'reviewed'
  | 'issue_found'

export type DemoCondoEstoppelReview = {
  /** YYYY-MM-DD when set; empty string when unset. */
  requestDate: string
  /** YYYY-MM-DD when set; empty string when unset. */
  dueDate: string
  /** YYYY-MM-DD when set; empty string when unset. */
  receivedDate: string
  amountDue: number | null
  regularAssessmentAmount: number | null
  specialAssessmentStatus: DemoCondoEstoppelSpecialAssessmentStatus
  violationOrLienStatus: DemoCondoEstoppelViolationOrLienStatus
  reviewStatus: DemoCondoEstoppelReviewStatus
  notes: string
}

/** Structured SIRS / Milestone review (demo) — complements milestone + SIRS checklist rows. */
export type DemoCondoSirsApplicability =
  | 'unknown'
  | 'applicable'
  | 'not_applicable'
  | 'needs_confirmation'
export type DemoCondoSirsDocumentStatus =
  | 'not_started'
  | 'outstanding'
  | 'requested'
  | 'received'
  | 'reviewed'
export type DemoCondoSirsResult =
  | 'unknown'
  | 'pass'
  | 'pass_with_findings'
  | 'fail'
  | 'incomplete'
export type DemoCondoSirsRiskLevel = 'unknown' | 'low' | 'moderate' | 'elevated' | 'high'

export type DemoCondoSirsMilestoneReview = {
  applicability: DemoCondoSirsApplicability
  /** Lawyer-recorded status for SIRS / Milestone materials (separate from checklist rows). */
  documentStatus: DemoCondoSirsDocumentStatus
  /** YYYY-MM-DD when set; empty string when unset. */
  completionDate: string
  result: DemoCondoSirsResult
  reserveRiskLevel: DemoCondoSirsRiskLevel
  structuralRiskLevel: DemoCondoSirsRiskLevel
  notes: string
}

/** Structured association financial review (demo) — complements budget / financials checklist rows. */
export type DemoCondoFinancialDocReviewStatus =
  | 'not_started'
  | 'requested'
  | 'received'
  | 'reviewed'
  | 'issue_found'
export type DemoCondoDuesFrequency = 'unknown' | 'monthly' | 'quarterly' | 'annual' | 'other'
export type DemoCondoAssociationSpecialAssessmentStatus =
  | 'unknown'
  | 'none_disclosed'
  | 'proposed_or_pending'
  | 'active'
  | 'paid_or_resolved'
export type DemoCondoAssociationLoanStatus = 'unknown' | 'none_disclosed' | 'disclosed'
export type DemoCondoDelinquencyConcern = 'unknown' | 'none_noted' | 'possible' | 'material'
export type DemoCondoReserveFundingStatus =
  | 'unknown'
  | 'appears_adequate'
  | 'possible_shortfall'
  | 'material_shortfall'
export type DemoCondoFinancialRiskLevel = 'unknown' | 'none' | 'low' | 'medium' | 'high'

export type DemoCondoAssociationFinancialReview = {
  budgetReviewStatus: DemoCondoFinancialDocReviewStatus
  financialStatementsReviewStatus: DemoCondoFinancialDocReviewStatus
  reserveScheduleReviewStatus: DemoCondoFinancialDocReviewStatus
  duesAmount: number | null
  duesFrequency: DemoCondoDuesFrequency
  /** Richer than Estoppel's special-assessment enum — association financial picture only. */
  specialAssessmentStatus: DemoCondoAssociationSpecialAssessmentStatus
  specialAssessmentAmount: number | null
  associationLoanOrLineOfCreditStatus: DemoCondoAssociationLoanStatus
  delinquencyConcern: DemoCondoDelinquencyConcern
  reserveFundingStatus: DemoCondoReserveFundingStatus
  financialRiskLevel: DemoCondoFinancialRiskLevel
  notes: string
}

/** Structured association records & governance review (demo). */
export type DemoCondoRentalRestrictionStatus =
  | 'unknown'
  | 'no_material_restriction_noted'
  | 'restriction_noted'
  | 'lawyer_review_required'
export type DemoCondoBuyerApprovalStatus =
  | 'unknown'
  | 'not_required_noted'
  | 'required'
  | 'lawyer_review_required'
export type DemoCondoLitigationOrDbprStatus =
  | 'unknown'
  | 'none_disclosed'
  | 'disclosed'
  | 'lawyer_review_required'
export type DemoCondoRecordsAccessStatus =
  | 'unknown'
  | 'available'
  | 'partial_or_incomplete'
  | 'not_provided'
  | 'lawyer_review_required'
/** Same value set as financial risk; separate alias for governance/insurance concern copy. */
export type DemoCondoGovernanceConcernLevel = DemoCondoFinancialRiskLevel

export type DemoCondoAssociationRecordsGovernanceReview = {
  governingDocumentsReviewStatus: DemoCondoFinancialDocReviewStatus
  restrictionsReviewStatus: DemoCondoFinancialDocReviewStatus
  insuranceReviewStatus: DemoCondoFinancialDocReviewStatus
  boardMinutesReviewStatus: DemoCondoFinancialDocReviewStatus
  rentalRestrictionStatus: DemoCondoRentalRestrictionStatus
  buyerApprovalStatus: DemoCondoBuyerApprovalStatus
  insuranceConcernLevel: DemoCondoGovernanceConcernLevel
  litigationOrDbprStatus: DemoCondoLitigationOrDbprStatus
  recordsAccessStatus: DemoCondoRecordsAccessStatus
  governanceConcernLevel: DemoCondoGovernanceConcernLevel
  managementContactName: string
  managementContactEmail: string
  managementContactPhone: string
  notes: string
}

/** Structured disclosure package review (demo) — operational completeness of materials received. */
export type DemoCondoDisclosurePackageCompleteness =
  | 'unknown'
  | 'not_received'
  | 'partial_or_incomplete'
  | 'appears_complete'
  | 'lawyer_review_required'

/** Whether the disclosure package has been requested / received (operational only). */
export type DemoCondoDisclosurePackageRequestStatus =
  | 'unknown'
  | 'not_requested'
  | 'requested'
  | 'received'

/** Transaction/package context when known (operational label only). */
export type DemoCondoDisclosurePackageType =
  | 'unknown'
  | 'resale'
  | 'new_construction'
  | 'other'

/** How the package was delivered when known. */
export type DemoCondoDisclosurePackageDeliveryMethod =
  | 'unknown'
  | 'email'
  | 'portal'
  | 'mail'
  | 'hand_delivery'
  | 'other'

export type DemoCondoDisclosurePackageReview = {
  /** Overall lawyer review workflow status for the package. */
  reviewStatus: DemoCondoFinancialDocReviewStatus
  /** Requested / received workflow status for the package itself. */
  packageRequestStatus: DemoCondoDisclosurePackageRequestStatus
  /** YYYY-MM-DD when set; empty string when unset. */
  packageRequestedDate: string
  /** YYYY-MM-DD when set; empty string when unset. */
  packageReceivedDate: string
  packageType: DemoCondoDisclosurePackageType
  deliveryMethod: DemoCondoDisclosurePackageDeliveryMethod
  packageCompletenessStatus: DemoCondoDisclosurePackageCompleteness
  faqOrStatutoryQuestionsReviewStatus: DemoCondoFinancialDocReviewStatus
  governingDocsIncludedReviewStatus: DemoCondoFinancialDocReviewStatus
  financialsIncludedReviewStatus: DemoCondoFinancialDocReviewStatus
  insuranceIncludedReviewStatus: DemoCondoFinancialDocReviewStatus
  litigationOrClaimsDisclosureStatus: DemoCondoLitigationOrDbprStatus
  structuralOrSirsMaterialsStatus: DemoCondoFinancialDocReviewStatus
  estoppelIncludedStatus: DemoCondoFinancialDocReviewStatus
  followUpNeeded: boolean
  /** Free-text missing documents / follow-up items (internal). */
  missingItemsNotes: string
  /** Optional package reference or other free-text package context. */
  optionalPackageNotes: string
  packageConcernLevel: DemoCondoGovernanceConcernLevel
  notes: string
}

/** Whether questionnaire / lender review appears needed (lawyer-scoped; does not change matter financing). */
export type DemoCondoQuestionnaireApplicability =
  | 'unknown'
  | 'not_applicable'
  | 'appears_applicable'
  | 'lawyer_review_required'

/** Operational questionnaire workflow status (not lender/project approval). */
export type DemoCondoQuestionnaireStatus =
  | 'not_started'
  | 'requested'
  | 'received'
  | 'reviewed'
  | 'issue_found'
  | 'not_applicable'

/** Issues disclosed in a lender/condo questionnaire (operational only). */
export type DemoCondoQuestionnaireLenderIssueStatus =
  | 'unknown'
  | 'none_disclosed'
  | 'issue_disclosed'
  | 'lawyer_review_required'

/** Structured condo questionnaire / lender review (demo) — internal tracking only. */
export type DemoCondoQuestionnaireLenderReview = {
  applicability: DemoCondoQuestionnaireApplicability
  questionnaireStatus: DemoCondoQuestionnaireStatus
  lenderName: string
  lenderContactName: string
  lenderContactEmail: string
  lenderContactPhone: string
  /** Linked matter document id when set; null when unset. */
  questionnaireEvidenceDocumentId: string | null
  /** YYYY-MM-DD when set; empty string when unset. */
  requestDate: string
  /** YYYY-MM-DD when set; empty string when unset. */
  requestedResponseDate: string
  /** YYYY-MM-DD when set; empty string when unset. */
  receivedDate: string
  lenderIssueStatus: DemoCondoQuestionnaireLenderIssueStatus
  issueNote: string
  notes: string
}

/** Title / commitment review workflow (operational only — not insurability). */
export type DemoCondoTitleReviewStatus =
  | 'not_started'
  | 'requested'
  | 'received'
  | 'in_review'
  | 'reviewed'
  | 'issue_found'

/** Legal description comparison notes (operational only — not legal sufficiency). */
export type DemoCondoLegalDescriptionStatus =
  | 'unknown'
  | 'matches_recorded_materials'
  | 'difference_noted'
  | 'lawyer_review_required'

/** Parking / storage rights tracking (operational only). */
export type DemoCondoParkingStorageStatus =
  | 'unknown'
  | 'not_applicable'
  | 'reviewed_no_issue_noted'
  | 'right_or_assignment_noted'
  | 'issue_found'
  | 'lawyer_review_required'

/** Limited common element rights tracking (operational only). */
export type DemoCondoLimitedCommonElementStatus =
  | 'unknown'
  | 'not_applicable'
  | 'reviewed_no_issue_noted'
  | 'right_or_assignment_noted'
  | 'issue_found'
  | 'lawyer_review_required'

/** Permits / code / violation disclosures (operational only — not code compliance). */
export type DemoCondoPermitsCodeStatus =
  | 'unknown'
  | 'none_disclosed'
  | 'possible_issue_noted'
  | 'issue_disclosed'
  | 'lawyer_review_required'

/** Municipal lien / assessment disclosures (operational only — not lien validity). */
export type DemoCondoMunicipalLienStatus =
  | 'unknown'
  | 'none_disclosed'
  | 'possible_issue_noted'
  | 'issue_disclosed'
  | 'lawyer_review_required'

/** Unit inspection / condition reference (operational only — not property condition). */
export type DemoCondoUnitInspectionStatus =
  | 'unknown'
  | 'not_applicable'
  | 'requested'
  | 'received'
  | 'reviewed'
  | 'issue_found'

/** Seller repair / condition disclosure tracking (operational only). */
export type DemoCondoSellerRepairDisclosureStatus =
  | 'unknown'
  | 'not_received'
  | 'received'
  | 'reviewed'
  | 'issue_found'
  | 'not_applicable'

/** Closing dependency follow-up status (operational only — not closing readiness). */
export type DemoCondoClosingDependencyStatus =
  | 'none_noted'
  | 'open_item'
  | 'issue_flagged'
  | 'lawyer_review_required'

/**
 * Structured unit & closing dependencies review (demo) — internal issue-spotting only.
 * Does not determine title insurability, legal sufficiency, property condition, code compliance,
 * lien validity, or closing readiness.
 */
export type DemoCondoUnitClosingDependenciesReview = {
  titleReviewStatus: DemoCondoTitleReviewStatus
  legalDescriptionStatus: DemoCondoLegalDescriptionStatus
  parkingStorageStatus: DemoCondoParkingStorageStatus
  limitedCommonElementStatus: DemoCondoLimitedCommonElementStatus
  permitsCodeStatus: DemoCondoPermitsCodeStatus
  municipalLienStatus: DemoCondoMunicipalLienStatus
  inspectionStatus: DemoCondoUnitInspectionStatus
  sellerRepairDisclosureStatus: DemoCondoSellerRepairDisclosureStatus
  closingDependencyStatus: DemoCondoClosingDependencyStatus
  /** Linked matter document id when set; null when unset. */
  titleEvidenceDocumentId: string | null
  /** Linked matter document id when set; null when unset. */
  inspectionEvidenceDocumentId: string | null
  /** Linked matter document id when set; null when unset. */
  sellerDisclosureEvidenceDocumentId: string | null
  dependencyNote: string
  notes: string
}

/** Internal lawyer-controlled audit checkpoint — not a compliance or closing-readiness determination. */
export type DemoCondoLawyerReviewCheckpointStatus =
  | 'not_recorded'
  | 'in_progress'
  | 'review_recorded'
  | 'follow_up_required'

export type DemoCondoLawyerReviewCheckpoint = {
  status: DemoCondoLawyerReviewCheckpointStatus
  reviewerId: string | null
  reviewerName: string | null
  /** YYYY-MM-DD when set via the diligence UI date control. */
  reviewedAt: string | null
  /** Optional link to a saved Internal Condo Diligence Summary document id. */
  linkedSummaryDocumentId: string | null
  /** Snapshot of finding count at record time (findings.length). */
  openFindingCountAtReview: number | null
  /** Snapshot of active condo summary review tasks at record time. */
  activeFollowUpTaskCountAtReview: number | null
  conclusionNote: string
}

export type DemoCondoDiligence = {
  applicable: boolean
  status: DemoCondoDiligenceMatterStatus
  requiredDocuments: DemoCondoDiligenceRequiredDocument[]
  findings: DemoCondoDiligenceFinding[]
  notes: string
  updated_at: string
  /** Optional structured estoppel fields; absent on older persisted demo rows. */
  estoppelReview?: DemoCondoEstoppelReview
  /** Optional structured SIRS / Milestone fields; absent on older persisted demo rows. */
  sirsMilestoneReview?: DemoCondoSirsMilestoneReview
  /** Optional structured association financial fields; absent on older persisted demo rows. */
  associationFinancialReview?: DemoCondoAssociationFinancialReview
  /** Optional structured records/governance fields; absent on older persisted demo rows. */
  associationRecordsGovernanceReview?: DemoCondoAssociationRecordsGovernanceReview
  /** Optional structured disclosure package fields; absent on older persisted demo rows. */
  disclosurePackageReview?: DemoCondoDisclosurePackageReview
  /** Optional structured questionnaire / lender fields; absent on older persisted demo rows. */
  questionnaireLenderReview?: DemoCondoQuestionnaireLenderReview
  /** Optional structured unit & closing dependency fields; absent on older persisted demo rows. */
  unitClosingDependenciesReview?: DemoCondoUnitClosingDependenciesReview
  /** Optional lawyer review checkpoint; absent on older persisted demo rows. */
  lawyerReviewCheckpoint?: DemoCondoLawyerReviewCheckpoint
}

export type DemoFirm = {
  id: string
  name: string
  office_location: string
  email: string
  phone: string
  website: string
  is_demo_firm: true
}

/** Role in the transaction — drives where intake client name maps on  (buyer vs seller). */
export type DemoTransactionRole = 'buyer' | 'seller' | 'both' | 'other'

/** Lawyer-prefilled intake fields (secure form); separate from email recipient identity */
export type DemoIntakeSnapshot = {
  clientName: string
  clientEmail: string
  clientPhone: string
  /** Where the client name should appear when opening a matter from this intake */
  transactionRole: DemoTransactionRole
  /** When `transactionRole` is `other`, short free-text description */
  transactionRoleOther: string
  matterType: string
  propertyAddress: string
  propertyType?: DemoMatter['property']['property_type']
  county: string
  targetClosingDate: string
  notes: string
  /** Purchaser is an individual vs legal entity/trust — used for FinCEN when buyer-side. */
  buyerType?: DemoPartyType
  /**
   * Optional Florida property-tax / tax-deed issue branch (additive).
   * Absent on older intake snapshots — normalize before use.
   */
  propertyTaxIssue?: DemoPropertyTaxIssue
  /**
   * Optional answers to client-safe intake follow-up questions.
   * Absent on older intake snapshots.
   */
  followUpAnswers?: Record<string, string>
  /**
   * Optional operational triage classification (additive).
   * Absent on older intake snapshots — normalize before use.
   */
  transactionContext?: DemoTransactionContext
}

/** Operational workflow classification — not a legal determination. */
export type DemoTransactionContextMatterKind =
  | 'purchase'
  | 'sale'
  | 'refinance'
  | 'condo_transaction'
  | 'landlord_tenant'
  | 'title_ownership'
  | 'probate_property'
  | 'property_dispute'
  | 'other'

/** Client/party role for triage — distinct from intake `DemoTransactionRole`. */
export type DemoTransactionContextClientRole =
  | 'buyer'
  | 'seller'
  | 'owner'
  | 'tenant'
  | 'landlord'
  | 'association'
  | 'agent_broker'
  | 'entity_representative'
  | 'other'

/** Property classification for triage — distinct from `property.property_type` labels. */
export type DemoTransactionContextPropertyKind =
  | 'condominium'
  | 'single_family'
  | 'townhome'
  | 'cooperative'
  | 'commercial'
  | 'vacant_land'
  | 'other'

export type DemoTransactionContextStage =
  | 'enquiry'
  | 'under_contract'
  | 'diligence'
  | 'pre_closing'
  | 'closing'
  | 'post_closing'
  | 'dispute_review'

export type DemoTransactionContextPrimaryConcern =
  | 'deadline'
  | 'title'
  | 'hoa_condo_documents'
  | 'condition_disclosure'
  | 'compliance'
  | 'financing'
  | 'other'

/**
 * Lightweight matter triage facts for staff workflow routing.
 * Does not determine liability, compliance, or eligibility.
 */
export type DemoTransactionContext = {
  matterKind: DemoTransactionContextMatterKind | ''
  clientRole: DemoTransactionContextClientRole | ''
  propertyKind: DemoTransactionContextPropertyKind | ''
  transactionStage: DemoTransactionContextStage | ''
  primaryConcern: DemoTransactionContextPrimaryConcern | ''
  /** Optional short factual notes — no legal conclusions. */
  notes: string
}

export type DemoConflictCheckStatus = 'pending' | 'clear' | 'flagged' | 'confirmed_no_conflict'

/**
 * Internal lawyer-controlled Conflict Check Review workflow status.
 * Separate from the intake gate (`DemoConflictCheckStatus`).
 */
export type DemoConflictCheckReviewStatus =
  | 'not_started'
  | 'in_progress'
  | 'completed'
  | 'needs_more_info'

/**
 * Structured internal Conflict Check Review record on an intake lead.
 * Not a legal opinion, conflict waiver, or ethical-clearance determination.
 */
export type DemoConflictCheckReview = {
  status: DemoConflictCheckReviewStatus
  /** Missing facts still needed for a complete internal review. */
  informationGaps: string
  /** Staff-only internal review note. */
  internalNote: string
  reviewerId: string | null
  reviewerName: string | null
  /** ISO timestamp when the review was last recorded. */
  reviewedAt: string | null
  /** Optional link to a saved Internal Conflict Check Review Memo document id. */
  linkedMemoDocumentId: string | null
  /** Short screening snapshot captured when the review was recorded. */
  screeningSummary: string | null
}

export type DemoIntakeLeadStatus = 'pending_client' | 'submitted'

export type DemoIntakeDemoDelivery = 'link_saved' | 'email_sent'

export type DemoIntakeLead = {
  id: string
  token: string
  createdAt: string
  fileReference: string
  emailRecipientName: string
  emailRecipientEmail: string
  emailSubject: string
  emailBody: string
  /** Full URL shown on Intake / Leads (set when saved in demo) */
  intakeUrl?: string
  /** How the lead was created in demo UI */
  demoDelivery?: DemoIntakeDemoDelivery
  /** Prefill for the client-facing intake link */
  intake: DemoIntakeSnapshot
  status: DemoIntakeLeadStatus
  clientSubmittedAt: string | null
  /** Values after the client submits the pseudo form */
  submittedIntake: DemoIntakeSnapshot | null
  /** Set when lawyer opens this intake as a matter in demo */
  linkedMatterFileId?: string | null
  /** Set when a demo client record is created from this intake */
  linkedClientId?: string | null
  /** Conflict check gate — must be resolved before opening as matter */
  conflict_check_status?: DemoConflictCheckStatus
  conflict_check_completed_at?: string | null
  conflict_check_note?: string | null
  /**
   * Internal lawyer-controlled Conflict Check Review record.
   * Operational only — not a legal opinion or ethical clearance determination.
   */
  conflictCheckReview?: DemoConflictCheckReview
}

export type DemoSeedData = {
  demoFirm: DemoFirm
  staff: DemoStaffProfile[]
  matters: DemoMatter[]
  clients: DemoClient[]
  calendarEvents: DemoCalendarEvent[]
  documents: DemoDocument[]
  documentRequests: DemoDocumentRequest[]
  intakeLeads: DemoIntakeLead[]
  fincenCertRequests: DemoFinCENCertRequest[]
}

export type DemoClient = {
  id: string
  full_name: string
  email: string
  phone: string
  kyc_status: 'approved' | 'pending' | 'flagged'
  type: DemoPartyType
  linked_matter_ids: string[]
  created_at: string
  deletedAt: string | null
}

export type DemoCalendarEvent = {
  id: string
  title: string
  kind: 'closing' | 'deadline' | 'client_call' | 'internal'
  date: string
  matter_id: string
  location: string
  assigned_staff_id: string
  deletedAt: string | null
}

export type DemoDocument = {
  id: string
  matter_id: string
  name: string
  category: 'Contract' | 'Title' | 'Closing' | 'Compliance' | 'Post-Closing'
  document_subtype?: string | null
  description?: string | null
  document_date?: string | null
  source?: string | null
  uploaded_at: string
  uploaded_by_staff_id: string
  status: 'draft' | 'reviewed' | 'final'
  deletedAt: string | null
  /**
   * Optional metadata for generated internal text snapshots (e.g. Condo Diligence summary).
   * Absent on ordinary upload rows and older persisted documents.
   */
  generatedInternalSummary?: DemoGeneratedInternalSummaryMetadata
}

/** Immutable generated internal summary payload stored on a matter document row. */
export type DemoGeneratedInternalSummaryMetadata = {
  /**
   * Discriminator for generated internal text snapshots.
   * - `condo_diligence_internal_summary` — Internal Condo Diligence Summary
   * - `condo_diligence_review_memo` — Internal Condo Diligence Review Memo
   * - `conflict_check_review_memo` — Internal Conflict Check Review Memo
   */
  generatedType:
    | 'condo_diligence_internal_summary'
    | 'condo_diligence_review_memo'
    | 'conflict_check_review_memo'
  generatedAt: string
  sourceMatterId: string
  /** Intake lead id when the snapshot was generated from Conflict Check Review. */
  sourceIntakeLeadId?: string | null
  content: string
  /** Conflict check and condo diligence generated snapshots are staff-internal only. */
  visibility: 'internal'
}

export type DemoDocumentRequestStatus = 'open' | 'fulfilled'

/** Staff-only follow-up signal on an ordinary document request. */
export type DocumentRequestFollowUp = {
  status?: 'none' | 'needs_follow_up'
  note?: string
  markedById?: string | null
  markedByName?: string | null
  markedAt?: string | null
}

/**
 * Staff/client request lifecycle overlay (orthogonal to open/fulfilled upload status).
 * Cancelled requests are no longer active for client upload or pre-upload staff edits.
 * Staff may reactivate a cancelled open request to restore active portal/upload eligibility.
 */
export type ClientDocumentRequestLifecycle = {
  status?: 'active' | 'cancelled'
  cancelledAt?: string | null
  cancelledById?: string | null
  cancelledByName?: string | null
}

/** Lawyer-side document request tracked in demo store and visible in portal. */
export type DemoDocumentRequest = {
  id: string
  matter_id: string
  title: string
  description: string | null
  category: DemoDocument['category']
  requested_at: string
  requested_by_staff_id: string
  status: DemoDocumentRequestStatus
  /** Set when fulfilled (e.g. portal simulated upload); links to `DemoDocument.id`. */
  fulfilled_document_id: string | null
  /**
   * Staff acknowledgment / receipt-review timestamp for a client-portal upload.
   * Null means the upload (if any) still needs receipt review in the staff queue.
   * Absent/legacy rows are coerced to null.
   */
  staff_receipt_acknowledged_at: string | null
  /** Staff member who recorded receipt review (staff-only; not shown on portal). */
  staff_receipt_reviewed_by_staff_id: string | null
  /** Client-provided document id confirmed during receipt review (staff-only). */
  staff_receipt_reviewed_document_id: string | null
  /**
   * Internal staff follow-up signal for an ordinary document request.
   * Not exposed on the client portal.
   */
  staff_follow_up: DocumentRequestFollowUp
  /**
   * Active vs cancelled lifecycle overlay (orthogonal to open/fulfilled).
   * Cancelled requests are inactive for client upload and pre-upload staff edits.
   */
  lifecycle?: ClientDocumentRequestLifecycle
}

/** Internal-only review of a saved Condo Diligence summary snapshot (not shared to portal). */
export type DemoMatterReviewTaskStatus = 'open' | 'in_review' | 'completed'

export type DemoMatterReviewTask = {
  id: string
  matter_id: string
  title: string
  status: DemoMatterReviewTaskStatus
  assignee_id: string | null
  due_date: string | null
  internal_note: string | null
  linked_document_id: string
  task_type: 'condo_diligence_summary_review'
  visibility: 'internal'
  created_at: string
  updated_at: string
}

/** Immutable internal audit events for Condo Diligence summary review-task lifecycle (demo-only). */
export type DemoCondoDiligenceActivityType =
  | 'review_task_created'
  | 'review_started'
  | 'review_task_completed'

export type DemoCondoDiligenceActivity = {
  id: string
  matter_id: string
  review_task_id: string
  activity_type: DemoCondoDiligenceActivityType
  task_title: string
  linked_document_id: string | null
  actor_id: string | null
  actor_label: string | null
  /** Present only on completion events when the task had an internal note. */
  note_excerpt: string | null
  visibility: 'internal'
  created_at: string
}

/**
 * Whether post-closing undertakings appear applicable for internal tracking.
 * Operational only — not a legal applicability determination.
 */
export type DemoPostClosingUndertakingsApplicability =
  | 'unknown'
  | 'not_applicable'
  | 'applicable'
  | 'lawyer_review_required'

/**
 * Internal review status for the Post-Closing Undertakings workspace.
 * Operational tracking only — not a closing-completeness or obligation-satisfaction determination.
 */
export type DemoPostClosingUndertakingsInternalReviewStatus =
  | 'not_started'
  | 'information_needed'
  | 'in_review'
  | 'lawyer_review_required'
  | 'review_recorded'

/**
 * Responsible party for a recorded post-closing undertaking (internal tracking label).
 */
export type DemoPostClosingUndertakingResponsibleParty =
  | 'unknown'
  | 'client'
  | 'buyer'
  | 'seller'
  | 'lender'
  | 'title_or_settlement_party'
  | 'attorney'
  | 'other'

/**
 * Tracking status for a single recorded post-closing item.
 * "recorded_complete" / "Internally recorded" means staff recorded the item in this
 * workspace — not that any legal, title, escrow, recording, payoff, or trust-account
 * obligation is complete or satisfied.
 */
export type DemoPostClosingUndertakingStatus =
  | 'not_recorded'
  | 'outstanding'
  | 'received_for_review'
  | 'follow_up_needed'
  | 'recorded_complete'

/** One internal recorded post-closing item tracked for a matter. */
export type DemoPostClosingUndertaking = {
  id: string
  title: string
  responsibleParty?: DemoPostClosingUndertakingResponsibleParty
  status?: DemoPostClosingUndertakingStatus
  /** Optional target / reminder date (YYYY-MM-DD). Not a legal deadline determination. */
  targetDate?: string | null
  details?: string
  followUpNote?: string
  /** Date staff recorded completion in this workspace — not legal/title/escrow completion. */
  recordedCompletionDate?: string | null
  createdAt?: string | null
  updatedAt?: string | null
}

/**
 * Matter-scoped Post-Closing Undertakings review record.
 * Internal only. Record post-closing review context without stating that an
 * obligation, closing requirement, title matter, escrow item, recording,
 * payoff, or trust-account requirement is complete or satisfied.
 */
export type DemoPostClosingUndertakingsReview = {
  applicability?: DemoPostClosingUndertakingsApplicability
  internalReviewStatus?: DemoPostClosingUndertakingsInternalReviewStatus
  reviewNote?: string
  reviewedById?: string | null
  reviewedByName?: string | null
  reviewedAt?: string | null
  undertakings?: DemoPostClosingUndertaking[]
}
