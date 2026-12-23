import { describe, expect, it } from 'vitest'
import {
  classifyDemoDocumentFileName,
  matchDocumentToRequest,
} from '@/lib/demo/documentClassification'

const photoIdRequest = {
  title: 'Buyer government-issued photo ID',
  description: 'Clear color copy of driver’s license or passport for each individual buyer.',
  category: 'Compliance' as const,
}

describe('demo document classification', () => {
  it('classifies common closing file names', () => {
    expect(classifyDemoDocumentFileName('Buyer Driver License.pdf').kind).toBe('photo_id')
    expect(classifyDemoDocumentFileName('Executed_Purchase_Contract.pdf').kind).toBe('purchase_contract')
    expect(classifyDemoDocumentFileName('Proof of Funds - Palm Harbor Bank.pdf').kind).toBe('proof_of_funds')
    expect(classifyDemoDocumentFileName('Title Commitment - Orange County.pdf').kind).toBe('title')
    expect(classifyDemoDocumentFileName('scan.pdf').kind).toBe('unknown')
  })

  it('flags a file name that does not match the document request', () => {
    const mismatch = matchDocumentToRequest('Executed Purchase Contract.pdf', photoIdRequest)
    expect(mismatch.status).toBe('mismatch')
    expect(mismatch.message).toMatch(/Purchase contract/)
    expect(mismatch.message).toMatch(/Photo ID/)

    const match = matchDocumentToRequest('Buyer Passport.pdf', photoIdRequest)
    expect(match.status).toBe('match')

    const unclassified = matchDocumentToRequest('scan.pdf', photoIdRequest)
    expect(unclassified.status).toBe('unclassified')
  })
})
