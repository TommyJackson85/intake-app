import { describe, expect, it } from 'vitest'
import { marketingStaticFolder, marketingStaticIndexPath } from '@/lib/marketingStaticPages'

describe('marketing static folder URLs', () => {
  it('maps insights and sample workspace folders to index.html', () => {
    expect(marketingStaticIndexPath('/insights')).toBe('/insights/index.html')
    expect(marketingStaticIndexPath('/insights/')).toBe('/insights/index.html')
    expect(marketingStaticFolder('/insights/real-estate-file-ready-checklist/')).toBe(
      '/insights/real-estate-file-ready-checklist',
    )
    expect(marketingStaticIndexPath('/product/sample-workspace')).toBe('/product/sample-workspace/index.html')
    expect(marketingStaticIndexPath('/product/sample-workspace/workspace/')).toBe(
      '/product/sample-workspace/workspace/index.html',
    )
  })

  it('leaves app routes and direct index.html requests unchanged', () => {
    expect(marketingStaticIndexPath('/')).toBeNull()
    expect(marketingStaticIndexPath('/demo')).toBeNull()
    expect(marketingStaticIndexPath('/terms')).toBeNull()
    expect(marketingStaticIndexPath('/insights/index.html')).toBeNull()
  })
})
