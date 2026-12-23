import { notFound } from 'next/navigation'

import DemoMatterDetailRedirect from './DemoMatterDetailRedirect'
import DemoMatterDetailStoreLookup from './DemoMatterDetailStoreLookup'
import {
  findDemoMatterByDetailParam,
  getDemoMatterDetailStaticParams,
} from '@/lib/demo/demoMatterDetailRoutes'

/**
 * Pre-render every seeded demo matter detail URL.
 * Browser-created file ids are not in that set, so the live app accepts
 * dynamic params and resolves them from the local store on the client.
 * GitHub Pages static export rewrites this flag off, because that host
 * can only serve the pre-rendered seed ids.
 */
export function generateStaticParams() {
  return getDemoMatterDetailStaticParams()
}

export const dynamicParams = true

type DemoMatterByIdPageProps = {
  params: Promise<{ id: string }> | { id: string }
}

export default async function DemoMatterByIdPage({ params }: DemoMatterByIdPageProps) {
  const resolved = await Promise.resolve(params)
  const id = typeof resolved?.id === 'string' ? resolved.id.trim() : ''

  if (!id) {
    notFound()
  }

  const seed = findDemoMatterByDetailParam(id)
  if (seed) {
    return <DemoMatterDetailRedirect fileId={seed.file_id} />
  }

  return <DemoMatterDetailStoreLookup routeId={id} />
}
