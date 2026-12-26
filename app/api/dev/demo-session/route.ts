import { NextResponse } from 'next/server'
import { demoSeedData } from '@/lib/demo/demoData'
import {
  DEV_DEMO_SESSION_COOKIE,
  DEV_DEMO_STAFF_ID,
  isDevDemoSessionEnabled,
} from '@/lib/demo/devDemoSession'

/**
 * GET /api/dev/demo-session
 * Starts a local demo staff session when ENABLE_DEV_DEMO_SESSION=true outside production.
 * Production builds always return 404, even if the flag is set.
 */
export async function GET() {
  if (!isDevDemoSessionEnabled()) {
    return NextResponse.json({ active: false }, { status: 404 })
  }

  const staff = demoSeedData.staff.find((row) => row.id === DEV_DEMO_STAFF_ID)
  if (!staff) {
    return NextResponse.json({ active: false }, { status: 500 })
  }

  const response = NextResponse.json({
    active: true,
    staffId: staff.id,
    staffName: staff.full_name,
    firmName: demoSeedData.demoFirm.name,
    label: `Dev sign-in: signed in as ${staff.full_name} at ${demoSeedData.demoFirm.name}`,
  })
  response.cookies.set(DEV_DEMO_SESSION_COOKIE, '1', {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    secure: false,
  })
  return response
}
