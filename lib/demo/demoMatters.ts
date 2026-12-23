/**
 * Canonical demo matters fixtures and lookups.
 *
 * Single typed source of truth for seeded `/demo/matters` list and
 * `/demo/matters/[id]` detail routes. Demo-only — no Supabase/DB coupling.
 */
import type { DemoMatter } from '@/lib/demo/types'
import { seedContractFormVersion } from '@/lib/demo/contractFormVersion'
import { buildPropertyTaxDemoScenarioMatters } from '@/lib/demo/propertyTaxDemoScenarios'
import { shiftDemoSeedDates } from '@/lib/demo/demoSeedDates'

/** Typed seed collection for demo matters (stable IDs and statuses). Dates shift relative to today. */
const DEMO_MATTER_FIXTURES: readonly DemoMatter[] = [
  {
    id: 'matter-001',
    file_id: 'FL-2026-001',
    status: 'Title Search',
    deletedAt: null,
    matter_type: 'Financed Residential Purchase',
    portal_token: 'demo-portal-matter-001',
    property: {
      address: '1427 Orange Blossom Dr, Winter Garden, FL 34787',
      county: 'Orange County',
      property_type: 'Single-Family Home',
    },
    buyer: {
      id: 'buyer-001',
      name: 'Noah Carter',
      type: 'individual',
      email: 'noah.carter+demo@example.com',
      phone: '(321) 555-0144',
    },
    seller: {
      id: 'seller-001',
      name: 'Avery Bennett',
      type: 'individual',
      email: 'avery.bennett+demo@example.com',
      phone: '(321) 555-0149',
    },
    transactionType: 'Purchase',
    purchasePrice: 385000,
    financingType: 'Conventional',
    loanNumber: 'LN-2026-88423',
    lenderName: 'SunTrust Mortgage',
    lenderEmail: 'closer@suntrustmtg.com',
    buyerEmail: 'noah.carter+demo@example.com',
    buyerPhone: '(321) 555-0144',
    sellerEmail: 'avery.bennett+demo@example.com',
    sellerPhone: '(407) 555-0198',
    buyerAgent: 'Marcus Rivera',
    listingAgent: 'Diane Holloway',
    assignedAttorney: 'Katherine Ruiz, Esq.',
    assignedParalegal: 'Emma Kline',
    contractDate: '2026-03-04',
    inspectionDeadline: '2026-03-19',
    financingDeadline: '2026-03-21',
    titleCommitmentDeadline: '2026-03-25',
    possessionDate: '2026-03-28',
    fileOpenedDate: '2026-03-04',
    hoaFlag: false,
    referralSource: 'Agent referral — Marcus Rivera',
    specialNotes: '',
    key_dates: {
      effective_date: '2026-03-03',
      inspection_deadline: '2026-03-11',
      loan_approval_deadline: '2026-03-18',
      closing_date: '2026-03-28',
    },
    tasks: [
      { id: 't-001-1', title: 'Receive executed contract', status: 'completed', deletedAt: null },
      { id: 't-001-2', title: 'Open file & send welcome email', status: 'completed', deletedAt: null },
      { id: 't-001-3', title: 'Order title search', status: 'completed', deletedAt: null },
      { id: 't-001-4', title: 'Order municipal lien/search', status: 'completed', deletedAt: null },
      { id: 't-001-5', title: 'Request payoff from seller lender', status: 'in_progress', deletedAt: null },
      { id: 't-001-6', title: 'Prepare Closing Disclosure/ALTA', status: 'in_progress', deletedAt: null },
      { id: 't-001-7', title: 'Schedule signing', status: 'not_started', deletedAt: null },
    ],
    timeline: [
      { id: 'e-001-1', at: '2026-03-04 09:22', note: 'File opened after fully executed FAR/BAR contract.', deletedAt: null },
      { id: 'e-001-2', at: '2026-03-10 15:40', note: 'Inspection period completed; no repair credits requested.', deletedAt: null },
      { id: 'e-001-3', at: '2026-03-22 10:32', note: 'Buyer requested earlier signing slot if lender package arrives.', deletedAt: null },
    ],
  },
  {
    id: 'matter-002',
    file_id: 'FL-2026-002',
    status: 'Scheduled for Closing',
    deletedAt: null,
    matter_type: 'Cash Residential Purchase',
    portal_token: 'demo-portal-matter-002',
    property: {
      address: '88 Gulf View Ct Unit 5B, Sarasota, FL 34236',
      county: 'Sarasota County',
      property_type: 'Condo',
    },
    buyer: {
      id: 'buyer-002',
      name: 'Palm Harbor Ventures LLC',
      type: 'entity',
      email: 'closings+phv-demo@example.com',
      phone: '(941) 555-0162',
    },
    seller: {
      id: 'seller-002',
      name: 'Lena Whitaker',
      type: 'individual',
      email: 'lena.whitaker+demo@example.com',
      phone: '(941) 555-0188',
    },
    transactionType: 'Purchase',
    purchasePrice: 520000,
    financingType: 'Cash',
    loanNumber: '',
    lenderName: '',
    lenderEmail: '',
    buyerEmail: 'closings+phv-demo@example.com',
    buyerPhone: '(941) 555-0162',
    sellerEmail: 'lena.whitaker+demo@example.com',
    sellerPhone: '(941) 555-0231',
    buyerAgent: 'James Okafor',
    listingAgent: 'Sandra Vega',
    assignedAttorney: 'Katherine Ruiz, Esq.',
    assignedParalegal: 'Emma Kline',
    contractDate: '2026-02-28',
    inspectionDeadline: '2026-03-14',
    financingDeadline: '',
    titleCommitmentDeadline: '2026-03-20',
    possessionDate: '2026-03-26',
    fileOpenedDate: '2026-03-01',
    hoaFlag: true,
    referralSource: 'Repeat client',
    specialNotes: 'HOA estoppel requested 3/2 — pending receipt',
    fincen: {
      reportStatus: 'in_progress',
      completedFields: 108,
      reportingParty: {
        firmName: 'Harbor Point Closings, P.A.',
        firmAddress: '1800 S Orange Ave, Suite 200, Orlando, FL 32806',
        firmEin: '59-3847201',
        filingAttorney: 'Katherine Ruiz, Esq.',
      },
      propertyInfo: {
        purchaserEntityName: 'Palm Harbor Ventures LLC',
        purchaserEntityType: 'LLC',
        purchaserEin: '83-4471029',
        stateOfFormation: 'Florida',
        paymentMethods: ['Wire Transfer'],
        totalCashAmount: '520000',
      },
      beneficialOwners: [
        {
          id: 'bo-001',
          fullName: 'Marcus T. Delgado',
          dob: '1978-06-14',
          address: '4201 Bayshore Blvd, Tampa, FL 33611',
          citizenship: 'US Citizen',
          tin: '***-**-4421',
          govIdType: "Driver's Licence",
          govIdNumber: 'D123-456-78-910-0',
          govIdIssuer: 'Florida',
          certifiedAt: '2026-03-18T14:22:00.000Z',
        },
      ],
      certRequest: null,
      retentionDeadline: '2031-03-26',
    },
    key_dates: {
      effective_date: '2026-03-12',
      inspection_deadline: '2026-03-16',
      loan_approval_deadline: '2026-03-16',
      closing_date: '2026-03-26',
    },
    tasks: [
      { id: 't-002-1', title: 'Receive executed contract', status: 'completed', deletedAt: null },
      { id: 't-002-2', title: 'Open file & send welcome email', status: 'completed', deletedAt: null },
      { id: 't-002-3', title: 'Order title search', status: 'completed', deletedAt: null },
      { id: 't-002-4', title: 'Obtain HOA/condo estoppel', status: 'completed', deletedAt: null },
      { id: 't-002-5', title: 'Review survey', status: 'in_progress', deletedAt: null },
      { id: 't-002-6', title: 'Schedule signing', status: 'completed', deletedAt: null },
      { id: 't-002-7', title: 'Record deed and mortgage', status: 'not_started', deletedAt: null },
    ],
    timeline: [
      { id: 'e-002-1', at: '2026-03-13 11:08', note: 'Escrow deposited and title commitment sent to buyer counsel.', deletedAt: null },
      { id: 'e-002-2', at: '2026-03-20 13:55', note: 'Condo estoppel received; prorations updated.', deletedAt: null },
    ],
  },
  {
    id: 'matter-003',
    file_id: 'FL-2026-003',
    status: 'Title Search',
    deletedAt: null,
    matter_type: 'Cash Residential Purchase',
    portal_token: 'demo-portal-matter-003',
    property: {
      address: '3109 Cypress Hammock Ln, Tampa, FL 33618',
      county: 'Hillsborough County',
      property_type: 'Single-Family Home',
    },
    buyer: {
      id: 'buyer-003',
      name: 'Mia Delgado',
      type: 'individual',
      email: 'mia.delgado+demo@example.com',
      phone: '(813) 555-0125',
    },
    seller: {
      id: 'seller-003',
      name: 'Riverside Living Trust',
      type: 'entity',
      email: 'trustee+demo@example.com',
      phone: '(813) 555-0173',
    },
    transactionType: 'Purchase',
    purchasePrice: 299000,
    financingType: 'Cash',
    loanNumber: '',
    lenderName: '',
    lenderEmail: '',
    buyerEmail: 'mia.delgado+demo@example.com',
    buyerPhone: '(813) 555-0125',
    sellerEmail: 'trustee@riversideliving.com',
    sellerPhone: '(813) 555-0300',
    buyerAgent: 'Carla Nguyen',
    listingAgent: 'Tom Ostrowski',
    assignedAttorney: 'Katherine Ruiz, Esq.',
    assignedParalegal: 'Emma Kline',
    contractDate: '2026-03-10',
    inspectionDeadline: '2026-03-25',
    financingDeadline: '',
    titleCommitmentDeadline: '2026-04-08',
    possessionDate: '2026-04-15',
    fileOpenedDate: '2026-03-12',
    hoaFlag: false,
    referralSource: 'Agent referral — Carla Nguyen',
    specialNotes: 'Cash purchase by individual buyer — FinCEN threshold not met. Seller is a trust — require trustee certification and trust agreement',
    sellerOccupancy: 'non_owner_occupied',
    key_dates: {
      effective_date: '2026-03-21',
      inspection_deadline: '2026-03-28',
      loan_approval_deadline: '2026-04-04',
      closing_date: '2026-04-15',
    },
    tasks: [
      { id: 't-003-1', title: 'Receive executed contract', status: 'completed', deletedAt: null },
      { id: 't-003-2', title: 'Open file & send welcome email', status: 'completed', deletedAt: null },
      { id: 't-003-3', title: 'Order title search', status: 'in_progress', deletedAt: null },
      { id: 't-003-4', title: 'Order municipal lien/search', status: 'not_started', deletedAt: null },
      { id: 't-003-5', title: 'Request payoff from seller lender', status: 'not_started', deletedAt: null },
      { id: 't-003-6', title: 'Prepare Closing Disclosure/ALTA', status: 'not_started', deletedAt: null },
    ],
    timeline: [
      { id: 'e-003-1', at: '2026-03-21 16:20', note: 'Matter opened and intake package sent to all parties.', deletedAt: null },
    ],
  },
  {
    id: 'matter-004',
    file_id: 'FL-2026-004',
    status: 'Closed/Post-Closing',
    deletedAt: null,
    matter_type: 'Financed Purchase - Post-Closing',
    portal_token: 'demo-portal-matter-004',
    property: {
      address: '590 Harbor Lights Blvd, Fort Lauderdale, FL 33301',
      county: 'Broward County',
      property_type: 'Condo',
    },
    buyer: {
      id: 'buyer-004',
      name: 'Olivia Shaw',
      type: 'individual',
      email: 'olivia.shaw+demo@example.com',
      phone: '(954) 555-0155',
    },
    seller: {
      id: 'seller-004',
      name: 'Meridian Coast Holdings LLC',
      type: 'entity',
      email: 'legal+meridian-demo@example.com',
      phone: '(954) 555-0107',
    },
    transactionType: 'Purchase',
    purchasePrice: 875000,
    financingType: 'Conventional',
    loanNumber: 'LN-2026-91055',
    lenderName: 'Wells Fargo Home Mortgage',
    lenderEmail: 'closings@wellsfargomtg.com',
    buyerEmail: 'olivia.shaw+demo@example.com',
    buyerPhone: '(954) 555-0155',
    sellerEmail: 'legal@meridiancoast.com',
    sellerPhone: '(954) 555-0402',
    buyerAgent: 'Priya Kapoor',
    listingAgent: 'Derek Simmons',
    assignedAttorney: 'Katherine Ruiz, Esq.',
    assignedParalegal: 'Emma Kline',
    contractDate: '2026-02-14',
    inspectionDeadline: '2026-03-01',
    financingDeadline: '2026-03-10',
    titleCommitmentDeadline: '2026-03-14',
    possessionDate: '2026-03-19',
    fileOpenedDate: '2026-02-15',
    hoaFlag: true,
    referralSource: 'Attorney referral',
    specialNotes: 'Foreign seller — FIRPTA withholding applies. Confirm TIN.',
    payoffSentDate: '2026-03-20',
    payoffSentByStaffId: 'staff-emma-kline',
    payoffSentByInitial: 'EK',
    mortgageRecordedDate: '2026-03-21',
    mortgageRecordedByStaffId: 'staff-emma-kline',
    mortgageRecordedByInitial: 'EK',
    key_dates: {
      effective_date: '2026-02-10',
      inspection_deadline: '2026-02-17',
      loan_approval_deadline: '2026-02-24',
      closing_date: '2026-03-19',
    },
    tasks: [
      { id: 't-004-1', title: 'Receive executed contract', status: 'completed', deletedAt: null },
      { id: 't-004-2', title: 'Open file & send welcome email', status: 'completed', deletedAt: null },
      { id: 't-004-3', title: 'Prepare Closing Disclosure/ALTA', status: 'completed', deletedAt: null },
      { id: 't-004-4', title: 'Schedule signing', status: 'completed', deletedAt: null },
      { id: 't-004-5', title: 'Record deed and mortgage', status: 'completed', deletedAt: null },
      { id: 't-004-6', title: "Issue owner's and lender's policies", status: 'in_progress', deletedAt: null },
    ],
    timeline: [
      { id: 'e-004-1', at: '2026-03-19 17:05', note: 'Closing completed and funds disbursed.', deletedAt: null },
      { id: 'e-004-2', at: '2026-03-21 09:14', note: 'Recorded documents received from county clerk.', deletedAt: null },
    ],
  },
  ...buildPropertyTaxDemoScenarioMatters(),
]

export const DEMO_MATTERS: readonly DemoMatter[] = shiftDemoSeedDates(DEMO_MATTER_FIXTURES).map((matter) => ({
  ...matter,
  contractFormVersion: seedContractFormVersion(matter),
}))

/** Return the canonical demo matters collection. */
export function getDemoMatters(): readonly DemoMatter[] {
  return DEMO_MATTERS
}

/** All non-empty canonical demo matter IDs (`matter-001`, …). */
export function getDemoMatterIds(): string[] {
  return DEMO_MATTERS.map((m) => m.id.trim()).filter((id) => id.length > 0)
}

/**
 * Safe lookup by matter `id` or `file_id`.
 * Returns `null` for unknown/empty input — never throws.
 */
export function getDemoMatterById(id: string | null | undefined): DemoMatter | null {
  const key = typeof id === 'string' ? id.trim() : ''
  if (!key) return null
  return DEMO_MATTERS.find((m) => m.id === key || m.file_id === key) ?? null
}

/** Canonical file_id values used by `/demo/matters/[id]` and list deep-links. */
export function getDemoMatterFileIds(): string[] {
  return DEMO_MATTERS.map((m) => m.file_id.trim()).filter((id) => id.length > 0)
}
