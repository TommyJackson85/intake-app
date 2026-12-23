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
      'app/demo/(staff)/page.tsx',
      'app/demo/(staff)/matters/page.tsx',
      'app/demo/_components/NewMatterModal.tsx',
      'app/demo/(client)/intake/[token]/page.tsx',
      'app/demo/(client)/fincen-cert/[token]/page.tsx',
      'components/demo/MatterDetailModal.tsx',
    ]
    for (const file of files) {
      const source = read(file)
      expect(source, file).not.toMatch(/session-only/i)
      expect(source, file).not.toMatch(/in-memory/i)
      expect(source, file).not.toMatch(/browser session/i)
      expect(source, file).not.toMatch(/demo session/i)
      expect(source, file).not.toMatch(/browser tab only/i)
      expect(source, file).not.toMatch(/resets on full page refresh/i)
    }

    expect(read('app/demo/(staff)/clients/page.tsx')).toContain('localStorage')
    expect(read('app/demo/(staff)/intakes/page.tsx')).toContain('localStorage')
    expect(read('app/demo/(staff)/archive/clients/page.tsx')).toContain('localStorage')
    expect(read('app/demo/(staff)/archive/matters/page.tsx')).toContain('localStorage')
    expect(read('app/dashboard/register-firm/page.tsx')).toContain('localStorage')
    expect(read('app/dashboard/register-firm/page.tsx')).toContain('Reset demo data')
  })

  it('says AI drafts send intake and matter fields on the staff banner, client intake, and FinCEN page', () => {
    const disclosure = 'AI drafts send intake and matter fields to'
    const staffBanner = read('app/demo/_components/DemoPersistenceNotice.tsx')
    const clientIntake = read('app/demo/(client)/intake/[token]/page.tsx')
    const fincen = read('app/demo/(client)/fincen-cert/[token]/page.tsx')

    expect(staffBanner).toContain(disclosure)
    expect(staffBanner).toContain('/api/demo-ai')
    expect(staffBanner).not.toContain('No real client data is sent to a server')

    expect(clientIntake).toContain(disclosure)
    expect(clientIntake).toContain('/api/demo-ai')
    expect(clientIntake).toContain('localStorage')
    expect(clientIntake).not.toContain('no real data is saved to a server')

    expect(fincen).toContain(disclosure)
    expect(fincen).toContain('/api/demo-ai')
    expect(fincen).toContain('localStorage')
    expect(fincen).not.toContain('no data is sent to a server')
  })

  it('describes the demo AI lab history as localStorage rather than a tab or session', () => {
    const devLab = read('app/demo/(staff)/dev/ai-payloads/page.tsx')
    expect(devLab).toContain('localStorage')
    expect(devLab).not.toMatch(/this tab\/session/i)
    expect(devLab).not.toMatch(/this tab only/i)
    expect(devLab).not.toMatch(/sessionStorage only/i)
    expect(devLab).not.toMatch(/via sessionStorage/i)
  })
})
