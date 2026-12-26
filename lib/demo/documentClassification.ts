/**
 * Deterministic demo document classification from a file name.
 * Used to flag a mismatch against a document request. Not a legal review.
 */
import type { DemoDocument, DemoDocumentRequest } from '@/lib/demo/types'

export type DemoDocumentKind =
  | 'photo_id'
  | 'purchase_contract'
  | 'proof_of_funds'
  | 'payoff'
  | 'title'
  | 'survey'
  | 'estoppel'
  | 'closing_disclosure'
  | 'deed'
  | 'insurance'
  | 'tax'
  | 'unknown'

export type DemoDocumentConfidence = 'strong' | 'weak' | 'none'

export type DemoDocumentClassification = {
  kind: DemoDocumentKind
  label: string
  category: DemoDocument['category'] | null
  confidence: DemoDocumentConfidence
}

export type DocumentRequestMatch = {
  file: DemoDocumentClassification
  request: DemoDocumentClassification
  status: 'match' | 'mismatch' | 'possible_mismatch' | 'unclassified'
  message: string
}

const KIND_LABEL: Record<DemoDocumentKind, string> = {
  photo_id: 'Photo ID',
  purchase_contract: 'Purchase contract',
  proof_of_funds: 'Proof of funds',
  payoff: 'Payoff letter',
  title: 'Title document',
  survey: 'Survey',
  estoppel: 'Estoppel',
  closing_disclosure: 'Closing disclosure',
  deed: 'Deed',
  insurance: 'Insurance',
  tax: 'Tax document',
  unknown: 'Unclassified',
}

const KIND_CATEGORY: Record<Exclude<DemoDocumentKind, 'unknown'>, DemoDocument['category']> = {
  photo_id: 'Compliance',
  purchase_contract: 'Contract',
  proof_of_funds: 'Compliance',
  payoff: 'Closing',
  title: 'Title',
  survey: 'Title',
  estoppel: 'Title',
  closing_disclosure: 'Closing',
  deed: 'Post-Closing',
  insurance: 'Compliance',
  tax: 'Compliance',
}

const RULES: { kind: Exclude<DemoDocumentKind, 'unknown'>; pattern: RegExp }[] = [
  { kind: 'photo_id', pattern: /\b(photo id|driver'?s? license|drivers license|passport|government[- ]issued|identity)\b/i },
  { kind: 'proof_of_funds', pattern: /\b(proof of funds|funds letter|bank letter|bank statement)\b/i },
  { kind: 'purchase_contract', pattern: /\b(purchase contract|purchase agreement|far\/bar|executed contract)\b/i },
  { kind: 'payoff', pattern: /\b(payoff)\b/i },
  { kind: 'closing_disclosure', pattern: /\b(closing disclosure|settlement statement|alta|hud-?1)\b/i },
  { kind: 'estoppel', pattern: /\b(estoppel|condo association)\b/i },
  { kind: 'survey', pattern: /\b(survey)\b/i },
  { kind: 'title', pattern: /\b(title commitment|title search)\b/i },
  { kind: 'deed', pattern: /\b(deed)\b/i },
  { kind: 'insurance', pattern: /\b(insurance|hazard|homeowners)\b/i },
  { kind: 'tax', pattern: /\b(tax bill|property tax|tax notice|assessment)\b/i },
]

/** Bare contract, title, HOA, and CD tokens are too vague to confirm a document type. */
const WEAK_RULES: { kind: Exclude<DemoDocumentKind, 'unknown'>; pattern: RegExp }[] = [
  { kind: 'purchase_contract', pattern: /\bcontract\b/i },
  { kind: 'closing_disclosure', pattern: /\bcd\b/i },
  { kind: 'estoppel', pattern: /\bhoa\b/i },
  { kind: 'title', pattern: /\btitle\b/i },
]

function normalizeFileName(value: string): string {
  return value
    .replace(/\.[a-z0-9]+$/i, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function classificationFor(
  kind: Exclude<DemoDocumentKind, 'unknown'>,
  confidence: Exclude<DemoDocumentConfidence, 'none'>,
): DemoDocumentClassification {
  return { kind, label: KIND_LABEL[kind], category: KIND_CATEGORY[kind], confidence }
}

export function classifyDemoDocumentText(value: string | null | undefined): DemoDocumentClassification {
  const text = normalizeFileName(value || '')
  if (!text) {
    return { kind: 'unknown', label: KIND_LABEL.unknown, category: null, confidence: 'none' }
  }
  for (const rule of RULES) {
    if (rule.pattern.test(text)) {
      return classificationFor(rule.kind, 'strong')
    }
  }
  for (const rule of WEAK_RULES) {
    if (rule.pattern.test(text)) {
      return classificationFor(rule.kind, 'weak')
    }
  }
  return { kind: 'unknown', label: KIND_LABEL.unknown, category: null, confidence: 'none' }
}

export function classifyDemoDocumentFileName(fileName: string | null | undefined): DemoDocumentClassification {
  return classifyDemoDocumentText(fileName)
}

export function demoDocumentClassificationLabel(classification: DemoDocumentClassification): string {
  if (classification.kind === 'unknown') return KIND_LABEL.unknown
  if (classification.confidence === 'weak') return `Possible ${classification.label}`
  return classification.label
}

export function classifyDemoDocumentRequest(
  request: Pick<DemoDocumentRequest, 'title' | 'description' | 'category'>,
): DemoDocumentClassification {
  const fromText = classifyDemoDocumentText(`${request.title} ${request.description || ''}`)
  if (fromText.kind !== 'unknown') return fromText
  return { kind: 'unknown', label: KIND_LABEL.unknown, category: request.category, confidence: 'none' }
}

export function matchDocumentToRequest(
  fileName: string,
  request: Pick<DemoDocumentRequest, 'title' | 'description' | 'category'>,
): DocumentRequestMatch {
  const file = classifyDemoDocumentFileName(fileName)
  const requestClass = classifyDemoDocumentRequest(request)

  if (file.kind === 'unknown') {
    return {
      file,
      request: requestClass,
      status: 'unclassified',
      message: `Could not tell the document type from “${fileName.trim()}”. The request asks for ${request.title}.`,
    }
  }

  const weakMatch = file.confidence === 'weak' || requestClass.confidence === 'weak'
  const kindsDiffer = requestClass.kind !== 'unknown' && file.kind !== requestClass.kind
  const categoryDiffers =
    requestClass.kind === 'unknown' && Boolean(file.category) && file.category !== request.category

  // Broad tokens such as contract, title, HOA, and CD are too vague for a hard mismatch.
  if (kindsDiffer || categoryDiffers) {
    if (weakMatch) {
      return {
        file,
        request: requestClass,
        status: 'possible_mismatch',
        message: `Possible mismatch: “${fileName.trim()}” only suggests ${file.label}. Confirm the document before treating it as ${request.title}.`,
      }
    }
    if (kindsDiffer) {
      return {
        file,
        request: requestClass,
        status: 'mismatch',
        message: `This file name looks like ${demoDocumentClassificationLabel(file)}. The request asks for ${requestClass.label}.`,
      }
    }
    return {
      file,
      request: requestClass,
      status: 'mismatch',
      message: `This file name looks like ${demoDocumentClassificationLabel(file)}. The request is filed under ${request.category}.`,
    }
  }

  if (weakMatch) {
    return {
      file,
      request: requestClass,
      status: 'possible_mismatch',
      message: `Possible mismatch: “${fileName.trim()}” only suggests ${file.label}. Confirm the document before treating it as ${request.title}.`,
    }
  }

  return {
    file,
    request: requestClass,
    status: 'match',
    message: `File name looks like ${file.label}, which fits this request.`,
  }
}
