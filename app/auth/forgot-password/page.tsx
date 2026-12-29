'use client'

import { useState } from 'react'
import Link from 'next/link'
import { createSupabaseBrowserClient } from '@/lib/browserClient'
import { authRedirectUrl } from '@/lib/authRedirect'

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [supabase] = useState(() => {
    try {
      return createSupabaseBrowserClient()
    } catch {
      return null
    }
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (loading || !supabase) return
    setError('')
    setLoading(true)
    try {
      const redirectTo = authRedirectUrl(window.location.origin, '/auth/reset-password')
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo })
      if (resetError) {
        setError(resetError.message)
      } else {
        setSent(true)
      }
    } catch {
      setError('Failed to send the password reset email')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#fcfcf9',
      }}
    >
      <div
        style={{
          background: 'white',
          padding: '40px',
          borderRadius: '8px',
          width: '100%',
          maxWidth: '420px',
          border: '1px solid rgba(94, 82, 64, 0.2)',
        }}
      >
        <h1 style={{ marginBottom: '10px', fontSize: '28px', textAlign: 'center' }}>Forgot password</h1>
        <p style={{ marginBottom: '24px', fontSize: '14px', color: '#627c71', textAlign: 'center' }}>
          Enter your email and we will send a password reset link.
        </p>

        {sent ? (
          <p style={{ fontSize: '14px', color: '#134252', lineHeight: 1.5 }}>
            If an account exists for that email, a password reset link is on its way.
          </p>
        ) : (
          <form onSubmit={handleSubmit}>
            <div style={{ marginBottom: '20px' }}>
              <label htmlFor="forgot-email" style={{ display: 'block', marginBottom: '8px' }}>Email</label>
              <input
                id="forgot-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                style={{ width: '100%', padding: '10px', boxSizing: 'border-box' }}
              />
            </div>
            {error && <p style={{ color: '#c00', marginBottom: '12px', fontSize: '14px' }}>{error}</p>}
            <button
              type="submit"
              disabled={loading || !supabase}
              style={{
                width: '100%',
                padding: '12px',
                background: loading || !supabase ? '#ccc' : '#208096',
                color: 'white',
                border: 'none',
                borderRadius: '6px',
                fontWeight: 600,
                cursor: loading || !supabase ? 'not-allowed' : 'pointer',
              }}
            >
              {loading ? 'Sending…' : 'Send reset link'}
            </button>
          </form>
        )}

        <p style={{ marginTop: '20px', fontSize: '14px', color: '#627c71', textAlign: 'center' }}>
          <Link href="/auth/signin" style={{ color: '#208096' }}>
            Back to sign in
          </Link>
        </p>
      </div>
    </div>
  )
}
