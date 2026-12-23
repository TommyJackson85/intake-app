import { NextResponse } from 'next/server'

/**
 * External API routes stay unavailable until firms.api_key_hash exists
 * and the handlers persist data.
 */
export function externalApiNotImplemented() {
  return NextResponse.json({ error: 'Not Implemented' }, { status: 501 })
}
