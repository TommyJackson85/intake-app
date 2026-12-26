import { notFound } from 'next/navigation'
import { isSentryExampleEnabled } from '@/lib/sentryExample'

export default function SentryExampleLayout({ children }: { children: React.ReactNode }) {
  if (!isSentryExampleEnabled()) notFound()
  return children
}
