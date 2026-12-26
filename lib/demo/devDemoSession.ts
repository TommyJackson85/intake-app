/**
 * Dev-only demo staff session.
 * The enable flag is server-side only. Production builds stay signed out even if the flag is set.
 */

export const DEV_DEMO_SESSION_COOKIE = 'lawintake_dev_demo_session'
export const DEV_DEMO_STAFF_ID = 'staff-emma-kline'

export function isDevDemoSessionEnabled(): boolean {
  if (process.env.NODE_ENV === 'production') return false
  return process.env.ENABLE_DEV_DEMO_SESSION === 'true'
}
