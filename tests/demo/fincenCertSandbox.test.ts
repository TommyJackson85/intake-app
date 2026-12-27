import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  FINCEN_CERT_ATTESTATION_COPY,
  FINCEN_CERT_TIN_ERROR,
  FINCEN_CERT_TIN_HELPER,
  FINCEN_CERT_TIN_LABEL,
  FINCEN_CERT_VACATUR_COPY,
  fincenCertRecipientEmailError,
  normalizeSandboxTin,
  sandboxTinIsValid,
} from '@/lib/demo/fincenCertSandbox'

describe('demo FinCEN cert sandbox TIN', () => {
  it('accepts last four digits and placeholders', () => {
    expect(normalizeSandboxTin('4421')).toBe('4421')
    expect(normalizeSandboxTin(' 44-21 ')).toBe('4421')
    expect(normalizeSandboxTin('***-**-4421')).toBe('4421')
    expect(normalizeSandboxTin('0000')).toBe('0000')
    expect(normalizeSandboxTin('xxxx')).toBe('XXXX')
    expect(normalizeSandboxTin('----')).toBe('----')
    expect(normalizeSandboxTin('n/a')).toBe('N/A')
    expect(sandboxTinIsValid('4421')).toBe(true)
  })

  it('rejects a full SSN or ITIN and other incomplete values', () => {
    expect(normalizeSandboxTin('123-45-6789')).toBeNull()
    expect(normalizeSandboxTin('123456789')).toBeNull()
    expect(normalizeSandboxTin('9-999-99-9999')).toBeNull()
    expect(normalizeSandboxTin('123')).toBeNull()
    expect(normalizeSandboxTin('')).toBeNull()
    expect(sandboxTinIsValid('123-45-6789')).toBe(false)
    expect(FINCEN_CERT_TIN_ERROR).toMatch(/last four digits/i)
    expect(FINCEN_CERT_TIN_ERROR).toMatch(/full SSN or ITIN/i)
  })
})

describe('demo FinCEN cert recipient email', () => {
  it('accepts a normal address and rejects a missing or invalid one', () => {
    expect(fincenCertRecipientEmailError('closings+phv-demo@example.com')).toBeNull()
    expect(fincenCertRecipientEmailError('  buyer@example.com  ')).toBeNull()
    expect(fincenCertRecipientEmailError('')).toBe('Enter an email address.')
    expect(fincenCertRecipientEmailError('not-an-email')).toBe('Enter a valid email address.')
    expect(fincenCertRecipientEmailError('buyer@')).toBe('Enter a valid email address.')
  })
})

describe('demo FinCEN cert client copy', () => {
  it('matches the staff vacatur posture and does not ask for a full SSN', () => {
    const source = readFileSync('app/demo/(client)/fincen-cert/[token]/page.tsx', 'utf8')
    expect(source).toContain('FINCEN_CERT_VACATUR_COPY')
    expect(source).toContain('FINCEN_CERT_ATTESTATION_COPY')
    expect(source).toContain('FINCEN_CERT_TIN_LABEL')
    expect(source).toContain('FINCEN_CERT_TIN_HELPER')
    expect(source).not.toMatch(/legal obligation/i)
    expect(source).not.toMatch(/will be filed with/i)
    expect(source).not.toMatch(/full SSN\/ITIN/i)
    expect(source).not.toMatch(/retained for 5 years/i)

    expect(FINCEN_CERT_VACATUR_COPY).toContain('without legal effect during the March 2026 vacatur period')
    expect(FINCEN_CERT_VACATUR_COPY).toContain('not currently required to file Real Estate Reports')
    expect(FINCEN_CERT_ATTESTATION_COPY).toContain('not a FinCEN filing')
    expect(FINCEN_CERT_TIN_LABEL).toBe('TIN last four digits')
    expect(FINCEN_CERT_TIN_HELPER).toMatch(/last four digits/i)
    expect(FINCEN_CERT_TIN_HELPER).not.toMatch(/full SSN\/ITIN/i)
  })
})
