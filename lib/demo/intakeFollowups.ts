/**
 * Client-safe intake follow-up questions derived from answers already on the form.
 * Questions stay optional and never ask for a full SSN, ITIN, or tax ID.
 */
import type { DemoIntakeSnapshot } from '@/lib/demo/types'

export type IntakeFollowupQuestion = {
  id: string
  question: string
  reason: string
}

const BLOCKED_PATTERN = /\b(ssn|itin|social security|tax id|aml|fincen)\b/i

function blank(value: string | null | undefined): boolean {
  return !(value || '').trim()
}

export function intakeFollowupIsClientSafe(question: IntakeFollowupQuestion): boolean {
  return !BLOCKED_PATTERN.test(question.question) && !BLOCKED_PATTERN.test(question.reason)
}

export function buildIntakeFollowups(snapshot: Pick<
  DemoIntakeSnapshot,
  | 'transactionRole'
  | 'transactionRoleOther'
  | 'buyerType'
  | 'matterType'
  | 'propertyType'
  | 'targetClosingDate'
  | 'propertyTaxIssue'
>): IntakeFollowupQuestion[] {
  const questions: IntakeFollowupQuestion[] = []
  const buyerSide = snapshot.transactionRole === 'buyer' || snapshot.transactionRole === 'both'
  const cash = snapshot.matterType.toLowerCase().includes('cash')
  const financed = snapshot.matterType.toLowerCase().includes('financed')

  if (financed && buyerSide) {
    questions.push({
      id: 'lender',
      question: 'Who is your lender, if you already have one?',
      reason: 'The firm uses the lender name to request figures later. Leave this blank if you have not chosen a lender.',
    })
  }

  if (cash && buyerSide) {
    questions.push({
      id: 'funds-source',
      question: 'Who will send the purchase funds?',
      reason: 'Cash purchases need a funds contact before closing documents are prepared.',
    })
  }

  if (buyerSide && snapshot.buyerType === 'entity') {
    questions.push({
      id: 'entity-name',
      question: 'What is the legal name of the purchasing entity or trust?',
      reason: 'The contract and closing documents need the exact entity or trust name.',
    })
    questions.push({
      id: 'entity-signer',
      question: 'Who is authorized to sign for that entity or trust?',
      reason: 'The firm needs the signer name before preparing signature pages.',
    })
  }

  if (snapshot.propertyType === 'Condo') {
    questions.push({
      id: 'condo-unit',
      question: 'What is the condominium unit number?',
      reason: 'Title and association checks depend on the unit number.',
    })
    questions.push({
      id: 'condo-association',
      question: 'What is the condominium association name?',
      reason: 'The firm requests association documents from the named association.',
    })
  }

  if (snapshot.propertyType === 'Townhouse') {
    questions.push({
      id: 'hoa-name',
      question: 'What is the homeowners association name, if there is one?',
      reason: 'Townhouse files often need an association contact for estoppel documents.',
    })
  }

  if (snapshot.transactionRole === 'seller') {
    questions.push({
      id: 'seller-contact',
      question: 'Who is the buyer’s closing contact, if you already have one?',
      reason: 'The firm uses that contact to coordinate the seller-side file.',
    })
  }

  if (snapshot.transactionRole === 'both') {
    questions.push({
      id: 'both-sides',
      question: 'Are the purchase and sale closing on the same day?',
      reason: 'A same-day purchase and sale changes how the firm sequences the two files.',
    })
  }

  if (snapshot.transactionRole === 'other' && blank(snapshot.transactionRoleOther)) {
    questions.push({
      id: 'other-role',
      question: 'What is your role in this transaction?',
      reason: 'The firm needs to know whether you are signing, funding, or helping someone else.',
    })
  }

  if (blank(snapshot.targetClosingDate)) {
    questions.push({
      id: 'closing-preference',
      question: 'Do you have a preferred closing date or timing window?',
      reason: 'A target date helps the firm order searches and prepare the closing calendar.',
    })
  }

  if (snapshot.propertyTaxIssue?.involvement === 'yes' || snapshot.propertyTaxIssue?.involvement === 'unknown') {
    questions.push({
      id: 'tax-notice',
      question: 'Which tax bill or notice should the firm review first?',
      reason: 'The firm organizes the notice facts you already have. This is not a tax calculation.',
    })
  }

  return questions.filter(intakeFollowupIsClientSafe).slice(0, 8)
}

export type StaffIntakeFollowUpAnswer = {
  id: string
  question: string
  answer: string
}

function followUpAnswerLabel(id: string): string {
  const words = id
    .split(/[-_]+/)
    .map((part) => part.trim())
    .filter(Boolean)
  if (words.length === 0) return 'Follow-up answer'
  return words.map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')
}

/**
 * Staff-facing rows for answers a client saved on the intake form.
 * Question text comes from the same follow-up list the client saw.
 * Unknown answer ids stay visible with a readable label.
 */
export function listStaffIntakeFollowUpAnswers(
  snapshot: Pick<
    DemoIntakeSnapshot,
    | 'transactionRole'
    | 'transactionRoleOther'
    | 'buyerType'
    | 'matterType'
    | 'propertyType'
    | 'targetClosingDate'
    | 'propertyTaxIssue'
    | 'followUpAnswers'
  > | null | undefined,
): StaffIntakeFollowUpAnswer[] {
  const answers = snapshot?.followUpAnswers
  if (!snapshot || !answers || typeof answers !== 'object' || Array.isArray(answers)) return []

  const questions = buildIntakeFollowups(snapshot)
  const rows: StaffIntakeFollowUpAnswer[] = []
  const seen = new Set<string>()

  for (const item of questions) {
    const answer = typeof answers[item.id] === 'string' ? answers[item.id].trim() : ''
    if (!answer) continue
    rows.push({ id: item.id, question: item.question, answer })
    seen.add(item.id)
  }

  for (const [rawId, rawAnswer] of Object.entries(answers)) {
    const id = rawId.trim()
    const answer = typeof rawAnswer === 'string' ? rawAnswer.trim() : ''
    if (!id || !answer || seen.has(id)) continue
    rows.push({
      id,
      question: followUpAnswerLabel(id),
      answer,
    })
  }

  return rows
}

export function buildIntakeFollowupsPayload(snapshot: DemoIntakeSnapshot): Record<string, unknown> {
  const followups = buildIntakeFollowups(snapshot)
  return {
    clientName: snapshot.clientName,
    transactionRole: snapshot.transactionRole,
    transactionRoleOther: snapshot.transactionRoleOther,
    buyerType: snapshot.buyerType ?? '',
    matterType: snapshot.matterType,
    propertyAddress: snapshot.propertyAddress,
    propertyType: snapshot.propertyType ?? '',
    targetClosingDate: snapshot.targetClosingDate,
    followups,
  }
}

/**
 * Show the follow-up draft on the client form without changing answer ids.
 * Unsafe or incomplete draft rows keep the deterministic question.
 */
export function applyIntakeFollowupDraft(
  deterministic: IntakeFollowupQuestion[],
  draft: unknown,
): IntakeFollowupQuestion[] {
  if (!draft || typeof draft !== 'object' || !('followups' in draft)) return deterministic
  const rows = (draft as { followups?: unknown }).followups
  if (!Array.isArray(rows)) return deterministic

  const drafted = rows.flatMap((item) => {
    if (!item || typeof item !== 'object') return []
    const row = item as Record<string, unknown>
    if (typeof row.question !== 'string' || typeof row.reason !== 'string') return []
    const question = row.question.trim()
    const reason = row.reason.trim()
    if (!question || !reason) return []
    return [{ question, reason }]
  })

  return deterministic.map((item, index) => {
    const match = drafted.find((row) => row.question === item.question) ?? drafted[index]
    if (!match) return item
    const next = { id: item.id, question: match.question, reason: match.reason }
    return intakeFollowupIsClientSafe(next) ? next : item
  })
}

export function followupsFromPayload(payload: Record<string, unknown>): IntakeFollowupQuestion[] | null {
  const value = payload.followups
  if (!Array.isArray(value)) return null
  const questions: IntakeFollowupQuestion[] = []
  for (const item of value) {
    if (!item || typeof item !== 'object') continue
    const row = item as Record<string, unknown>
    if (typeof row.question !== 'string' || typeof row.reason !== 'string') continue
    const question = {
      id: typeof row.id === 'string' && row.id.trim() ? row.id.trim() : `followup-${questions.length + 1}`,
      question: row.question.trim(),
      reason: row.reason.trim(),
    }
    if (!question.question || !question.reason || !intakeFollowupIsClientSafe(question)) continue
    questions.push(question)
    if (questions.length >= 8) break
  }
  return questions
}
