/** The Sentry wizard example is opt-in and stays off the public app by default. */
export function isSentryExampleEnabled(): boolean {
  return process.env.ENABLE_SENTRY_EXAMPLE === 'true'
}
