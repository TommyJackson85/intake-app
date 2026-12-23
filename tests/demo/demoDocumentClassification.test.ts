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

  it('treats bare contract, title, HOA, and CD file names as weak matches', () => {
    expect(classifyDemoDocumentFileName('contract.pdf')).toMatchObject({
      kind: 'purchase_contract',
      confidence: 'weak',
    })
    expect(classifyDemoDocumentFileName('title.pdf')).toMatchObject({ kind: 'title', confidence: 'weak' })
    expect(classifyDemoDocumentFileName('HOA.pdf')).toMatchObject({ kind: 'estoppel', confidence: 'weak' })
    expect(classifyDemoDocumentFileName('CD.pdf')).toMatchObject({
      kind: 'closing_disclosure',
      confidence: 'weak',
    })
    expect(classifyDemoDocumentFileName('Executed Purchase Contract.pdf').confidence).toBe('strong')
    expect(classifyDemoDocumentFileName('Title Commitment.pdf').confidence).toBe('strong')
    expect(classifyDemoDocumentFileName('HOA Estoppel.pdf').confidence).toBe('strong')
    expect(classifyDemoDocumentFileName('Closing Disclosure.pdf').confidence).toBe('strong')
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

  it('labels a weak file name as a possible mismatch even when the request kind agrees', () => {
    const request = {
      title: 'Executed purchase contract',
      description: 'Fully signed purchase agreement.',
      category: 'Contract' as const,
    }
    const weak = matchDocumentToRequest('contract.pdf', request)
    expect(weak.status).toBe('possible_mismatch')
    expect(weak.message).toMatch(/Possible mismatch/)
    expect(weak.message).toMatch(/Purchase contract/)

    const strong = matchDocumentToRequest('Executed Purchase Contract.pdf', request)
    expect(strong.status).toBe('match')
  })

  it('does not hard-mismatch broad contract, title, HOA, or CD file names', () => {
    for (const fileName of ['contract.pdf', 'title.pdf', 'HOA.pdf', 'CD.pdf']) {
      const result = matchDocumentToRequest(fileName, photoIdRequest)
      expect(result.status).toBe('possible_mismatch')
      expect(result.message).toMatch(/Possible mismatch/)
      expect(result.message).not.toMatch(/This file name looks like/)
    }

    const strong = matchDocumentToRequest('Executed Purchase Contract.pdf', photoIdRequest)
    expect(strong.status).toBe('mismatch')
  })
})
