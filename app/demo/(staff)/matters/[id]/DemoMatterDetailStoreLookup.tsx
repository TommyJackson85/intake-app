'use client'

import { useEffect, useState } from 'react'

import DemoMattersFallback from '@/components/demo/DemoMattersFallback'
import {
  findArchivedDemoMatterDetailInStore,
  findDemoMatterDetailInStore,
} from '@/lib/demo/demoMatterDetailRoutes'
import {
  buildDemoMatterArchivedCopy,
  buildDemoMatterNotFoundCopy,
} from '@/lib/demo/demoMattersFallback'
import { readDemoMattersFromStorage, useDemoStore } from '@/lib/demo/store'

import DemoMatterDetailRedirect from './DemoMatterDetailRedirect'

type DemoMatterDetailStoreLookupProps = {
  routeId: string
}

/**
 * Resolve a non-seed detail URL from the browser store.
 * The first paint waits for localStorage so a matter created in this browser
 * is not treated as missing before hydration.
 */
export default function DemoMatterDetailStoreLookup({ routeId }: DemoMatterDetailStoreLookupProps) {
  const { matters, archivedMatters } = useDemoStore()
  const [ready, setReady] = useState(false)

  useEffect(() => {
    setReady(true)
  }, [])

  if (!ready) {
    return (
      <div
        role="status"
        aria-live="polite"
        data-testid="demo-matter-detail-lookup"
        style={{
          background: 'white',
          border: '1px solid rgba(94,82,64,0.2)',
          borderRadius: '8px',
          padding: '20px',
          color: '#627c71',
        }}
      >
        Opening matter
      </div>
    )
  }

  const stored = readDemoMattersFromStorage()
  const live = [...matters, ...archivedMatters]
  const matter = findDemoMatterDetailInStore(routeId, stored, live)
  if (!matter) {
    const archived = findArchivedDemoMatterDetailInStore(routeId, stored, live)
    return (
      <div style={{ padding: '8px 0' }}>
        <DemoMattersFallback
          copy={
            archived
              ? buildDemoMatterArchivedCopy({ fileId: archived.file_id })
              : buildDemoMatterNotFoundCopy({ attemptedRef: routeId })
          }
        />
      </div>
    )
  }

  return <DemoMatterDetailRedirect fileId={matter.file_id} />
}
