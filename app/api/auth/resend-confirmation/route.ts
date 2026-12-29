import { createClient } from '@supabase/supabase-js'
import { rateLimit } from '@/lib/rate-limit'
import { authRedirectUrl } from '@/lib/authRedirect'
import {
  confirmationResendMessage,
  confirmationResendStatus,
  findAuthUserByEmail,
  normalizeConfirmationEmail,
} from '@/lib/resendConfirmation'

function json(body: unknown, status: number) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function getSupabaseClients() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!url || !anonKey || !serviceRoleKey) {
    throw new Error('Supabase environment variables are missing')
  }

  return {
    supabase: createClient(url, anonKey),
    supabaseAdmin: createClient(url, serviceRoleKey),
  }
}

/**
 * POST /api/auth/resend-confirmation
 * Resends a signup confirmation email and reports why nothing was sent.
 */
export async function POST(request: Request) {
  try {
    const limitResult = await rateLimit(request, 'resend-confirmation')
    if (limitResult.isLimited) {
      return json({ error: 'Too many confirmation email requests. Please try again later.' }, 429)
    }

    let body: unknown
    try {
      body = await request.json()
    } catch {
      return json({ error: 'Enter a valid email address.' }, 400)
    }

    const email = normalizeConfirmationEmail(
      body && typeof body === 'object' && 'email' in body ? (body as { email?: unknown }).email : null,
    )
    if (!email) {
      return json({ error: confirmationResendMessage('invalid_email') }, 400)
    }

    const { supabase, supabaseAdmin } = getSupabaseClients()
    const lookup = await findAuthUserByEmail(async (page, perPage) => {
      const { data, error } = await supabaseAdmin.auth.admin.listUsers({ page, perPage })
      if (error) return { users: [], error: error.message }
      return { users: data.users, error: null }
    }, email)

    if (lookup.error) {
      console.error('[auth/resend-confirmation] user lookup failed:', lookup.error)
      return json({ error: 'Could not check that email. Please try again.' }, 500)
    }

    const status = confirmationResendStatus(lookup.user)
    if (status !== 'send') {
      return json({ error: confirmationResendMessage(status) }, status === 'not_found' ? 404 : 409)
    }

    const requestOrigin = request.headers.get('origin') || new URL(request.url).origin
    const { error: resendError } = await supabase.auth.resend({
      type: 'signup',
      email,
      options: {
        emailRedirectTo: authRedirectUrl(requestOrigin, '/auth/signin'),
      },
    })

    if (resendError) {
      return json({ error: resendError.message }, 400)
    }

    return json({ message: confirmationResendMessage('send') }, 200)
  } catch (error) {
    console.error('[auth/resend-confirmation]', error)
    return json({ error: 'Failed to resend confirmation email.' }, 500)
  }
}
