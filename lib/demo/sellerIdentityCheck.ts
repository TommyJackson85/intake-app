/**
 * Seller identity checks for vacant land and non-owner-occupied sellers.
 * Staff record that the check happened. This does not store an SSN, ITIN, or tax ID.
 */
import type { DemoMatter, DemoSellerOccupancy } from '@/lib/demo/types'

export const SELLER_IDENTITY_UNCHECKED = 'Seller identity has not been checked'

export const DEMO_SELLER_OCCUPANCY_OPTIONS: readonly {
  value: DemoSellerOccupancy
  label: string
}[] = [
  { value: 'unknown', label: 'Occupancy unknown' },
  { value: 'owner_occupied', label: 'Owner-occupied' },
  { value: 'non_owner_occupied', label: 'Non-owner-occupied' },
]

export function sellerOccupancy(
  matter: Pick<DemoMatter, 'sellerOccupancy'>,
): DemoSellerOccupancy {
  if (matter.sellerOccupancy === 'owner_occupied' || matter.sellerOccupancy === 'non_owner_occupied') {
    return matter.sellerOccupancy
  }
  return 'unknown'
}

export function matterIsVacantLand(
  matter: Pick<DemoMatter, 'property' | 'transactionContext'>,
): boolean {
  return (
    matter.property?.property_type === 'Land' ||
    matter.transactionContext?.propertyKind === 'vacant_land'
  )
}

export function sellerIdentityCheckRequired(
  matter: Pick<DemoMatter, 'property' | 'transactionContext' | 'sellerOccupancy'>,
): boolean {
  return matterIsVacantLand(matter) || sellerOccupancy(matter) === 'non_owner_occupied'
}

export function sellerIdentityChecked(
  matter: Pick<DemoMatter, 'sellerIdentityCheckedAt' | 'sellerIdentityCheckedByStaffId'>,
): boolean {
  return Boolean(
    (matter.sellerIdentityCheckedAt || '').trim() &&
      (matter.sellerIdentityCheckedByStaffId || '').trim(),
  )
}

export function sellerIdentityCheckBlocksClose(
  matter: Pick<
    DemoMatter,
    | 'property'
    | 'transactionContext'
    | 'sellerOccupancy'
    | 'sellerIdentityCheckedAt'
    | 'sellerIdentityCheckedByStaffId'
  >,
): boolean {
  return sellerIdentityCheckRequired(matter) && !sellerIdentityChecked(matter)
}
