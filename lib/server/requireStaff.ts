import { NextResponse } from 'next/server'
import { getCurrentUserServer } from '@/lib/server/current-user'

export async function requireStaffUser() {
  const current = await getCurrentUserServer()
  if (!current) {
    return { error: NextResponse.json({ error: 'Not authenticated' }, { status: 401 }) }
  }
  if (!current.profile.firm_id) {
    return { error: NextResponse.json({ error: 'Firm required' }, { status: 400 }) }
  }
  if ((current.profile.role ?? 'lawyer') === 'client') {
    return { error: NextResponse.json({ error: 'Forbidden' }, { status: 403 }) }
  }
  return { current, firmId: current.profile.firm_id }
}
