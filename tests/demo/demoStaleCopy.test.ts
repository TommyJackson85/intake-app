import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

function read(path: string): string {
  return readFileSync(path, 'utf8')
}

describe('demo stale persistence copy', () => {
  it('replaces session-only and in-memory wording on the scoped pages', () => {
    const files = [
      'app/demo/(staff)/clients/page.tsx',
      'app/demo/(staff)/intakes/page.tsx',
      'app/demo/(staff)/archive/clients/page.tsx',
      'app/demo/(staff)/archive/matters/page.tsx',
      'app/dashboard/register-firm/page.tsx',
    ]
    for (const file of files) {
      const source = read(file)
      expect(source, file).not.toMatch(/session-only/i)
      expect(source, file).not.toMatch(/in-memory/i)
      expect(source, file).not.toMatch(/browser session/i)
      expect(source, file).not.toMatch(/resets on full page refresh/i)
    }

    expect(read('app/demo/(staff)/clients/page.tsx')).toContain('localStorage')
    expect(read('app/demo/(staff)/intakes/page.tsx')).toContain('localStorage')
    expect(read('app/demo/(staff)/archive/clients/page.tsx')).toContain('localStorage')
    expect(read('app/demo/(staff)/archive/matters/page.tsx')).toContain('localStorage')
    expect(read('app/dashboard/register-firm/page.tsx')).toContain('localStorage')
    expect(read('app/dashboard/register-firm/page.tsx')).toContain('Reset demo data')
  })
})
