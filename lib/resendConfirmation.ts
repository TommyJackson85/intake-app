export type AuthUserLookup = {
  email?: string | null
  email_confirmed_at?: string | null
}

export type ConfirmationResendStatus =
  | 'invalid_email'
  | 'not_found'
  | 'already_confirmed'
  | 'send'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function normalizeConfirmationEmail(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const email = value.trim().toLowerCase()
  if (!email || email.length > 255 || !EMAIL_PATTERN.test(email)) return null
  return email
}

export function confirmationResendStatus(user: AuthUserLookup | null): ConfirmationResendStatus {
  if (!user) return 'not_found'
  if (user.email_confirmed_at) return 'already_confirmed'
  return 'send'
}

export function confirmationResendMessage(status: ConfirmationResendStatus): string {
  switch (status) {
    case 'invalid_email':
      return 'Enter a valid email address.'
    case 'not_found':
      return 'No account found for that email.'
    case 'already_confirmed':
      return 'That email is already confirmed. You can sign in.'
    case 'send':
      return 'Confirmation email sent. Check your inbox.'
  }
}

type ListUsersPage = {
  users: AuthUserLookup[]
  error: string | null
}

export async function findAuthUserByEmail(
  listUsers: (page: number, perPage: number) => Promise<ListUsersPage>,
  email: string,
): Promise<{ user: AuthUserLookup | null; error: string | null }> {
  const perPage = 200
  for (let page = 1; page <= 50; page += 1) {
    const result = await listUsers(page, perPage)
    if (result.error) return { user: null, error: result.error }
    const match = result.users.find((user) => user.email?.trim().toLowerCase() === email)
    if (match) return { user: match, error: null }
    if (result.users.length < perPage) return { user: null, error: null }
  }
  return { user: null, error: 'Could not search accounts for that email.' }
}
