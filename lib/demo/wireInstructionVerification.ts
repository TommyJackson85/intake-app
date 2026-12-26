/**
 * Staff phone verification of wire instructions.
 * Closing readiness stays blocked until staff record a call to a known number.
 */
import type { DemoMatter } from '@/lib/demo/types'

export const WIRE_INSTRUCTION_PHONE_UNVERIFIED = 'Wire instructions have not been verified by phone'

export function wireInstructionPhoneVerified(
  matter: Pick<DemoMatter, 'wireInstructionPhoneVerifiedAt' | 'wireInstructionPhoneVerifiedByStaffId'>,
): boolean {
  return Boolean(
    (matter.wireInstructionPhoneVerifiedAt || '').trim() &&
      (matter.wireInstructionPhoneVerifiedByStaffId || '').trim(),
  )
}
