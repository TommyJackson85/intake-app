import type { DemoMatter } from '@/lib/demo/types'
import { demoSeedData } from '@/lib/demo/demoData'

export const LEGACY_DEMO_FIRM_NAME = 'Sunshine Title & Closings, P.A.'

/** Replace the retired seed firm name on stored FinCEN reporting-party rows. */
export function refreshLegacyDemoFirmName(matter: DemoMatter): DemoMatter {
  const reportingParty = matter.fincen?.reportingParty
  if (!reportingParty || reportingParty.firmName !== LEGACY_DEMO_FIRM_NAME) return matter
  return {
    ...matter,
    fincen: {
      ...matter.fincen!,
      reportingParty: {
        ...reportingParty,
        firmName: demoSeedData.demoFirm.name,
      },
    },
  }
}
