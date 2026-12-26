'use client'

import { DemoProvider } from '@/lib/demo/store'
import { DemoDataProvider } from '@/context/DemoDataContext'

/** Shared demo data providers. Staff chrome lives in `(staff)`; client token routes use `(client)`. */
export default function DemoLayout({ children }: { children: React.ReactNode }) {
  return (
    <DemoProvider>
      <DemoDataProvider>{children}</DemoDataProvider>
    </DemoProvider>
  )
}
