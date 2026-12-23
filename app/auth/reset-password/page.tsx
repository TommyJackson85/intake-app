'use client'

import { useState } from 'react'
import Link from 'next/link'
import { createSupabaseBrowserClient } from '@/lib/browserClient'

export default function ResetPasswordPage() {
  const [password, setPassword] = useState('')
  const [saved, setSaved] = useState(false)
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
      const { error: updateError } = await supabase.auth.updateUser({ password })
      if (updateError) {
        setError(updateError.message)
      } else {
        setSaved(true)
      }
    } catch {
      setError('Failed to update the password')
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
        <h1 style={{ marginBottom: '10px', fontSize: '28px', textAlign: 'center' }}>Reset password</h1>
        <p style={{ marginBottom: '24px', fontSize: '14px', color: '#627c71', textAlign: 'center' }}>
          Choose a new password for your account.
        </p>

        {saved ? (
          <p style={{ fontSize: '14px', color: '#134252', lineHeight: 1.5 }}>
            Your password has been updated.{' '}
            <Link href="/auth/signin" style={{ color: '#208096' }}>
              Sign in
            </Link>
          </p>
        ) : (
          <form onSubmit={handleSubmit}>
            <div style={{ marginBottom: '20px' }}>
              <label htmlFor="reset-password" style={{ display: 'block', marginBottom: '8px' }}>New password</label>
              <input
                id="reset-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={8}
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
              {loading ? 'Saving…' : 'Update password'}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
