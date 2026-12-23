/**
 * Demo-only AI drafts for `/demo`. POST `{ feature, payload }`.
 * Uses Claude when ANTHROPIC_API_KEY is set; otherwise returns deterministic mock JSON.
 */

import { NextResponse } from 'next/server'
import {
  DEMO_AI_RATE_LIMIT_MAX,
  consumeDemoAiRateLimit,
  getClientIpFromRequest,
  resolveDemoAiDraft,
} from '@/lib/demo/demoAiDraft'

export async function POST(req: Request) {
  const ip = getClientIpFromRequest(req)
  const limit = consumeDemoAiRateLimit(ip)
  if (limit.limited) {
    return NextResponse.json(
      { ok: false as const, errorKind: 'rate_limited' as const, message: 'Too many requests', retryAfter: limit.retryAfterSec },
      {
        status: 429,
        headers: {
          'Retry-After': String(limit.retryAfterSec),
          'X-RateLimit-Limit': String(DEMO_AI_RATE_LIMIT_MAX),
          'X-RateLimit-Remaining': '0',
        },
      },
    )
  }

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json(
      { ok: false as const, errorKind: 'invalid_input' as const, message: 'Request body must be valid JSON.' },
      { status: 400 },
    )
  }

  const result = await resolveDemoAiDraft(body)
  if (!result.ok) {
    return NextResponse.json(
      {
        ok: false as const,
        errorKind: result.errorKind,
        message: result.message,
        ...(result.issues ? { issues: result.issues } : {}),
      },
      { status: result.status },
    )
  }

  return NextResponse.json(
    {
      ok: true as const,
      feature: result.feature,
      data: result.data,
      source: result.source,
    },
    {
      status: 200,
      headers: {
        'X-RateLimit-Limit': String(DEMO_AI_RATE_LIMIT_MAX),
        'X-RateLimit-Remaining': String(limit.remaining),
      },
    },
  )
}

export function GET() {
  return NextResponse.json({ error: 'Method not allowed' }, { status: 405, headers: { Allow: 'POST' } })
}
