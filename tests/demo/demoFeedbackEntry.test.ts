import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

function read(path: string): string {
  return readFileSync(path, 'utf8')
}

function collectSourceFiles(dir: string): string[] {
  const entries = readdirSync(dir, { withFileTypes: true })
  const files: string[] = []
  for (const entry of entries) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) {
      files.push(...collectSourceFiles(path))
      continue
    }
    if (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx')) {
      files.push(path)
    }
  }
  return files
}

describe('demo research feedback entry', () => {
  it('replaces the page questionnaires with one staff Give feedback entry', () => {
    const inviteFiles = readdirSync('app/demo/_components').filter((name) => name.endsWith('FeedbackInvite.tsx'))
    expect(inviteFiles).toEqual([])

    const sources = [
      ...collectSourceFiles('app/demo'),
      ...collectSourceFiles('components/demo'),
    ]
    for (const file of sources) {
      const source = read(file)
      expect(source, file).not.toMatch(/FeedbackInvite/)
      expect(source, file).not.toMatch(/60-second questionnaire/)
      expect(source, file).not.toMatch(/Research feedback/)
    }

    expect(read('app/demo/(staff)/layout.tsx')).toContain('DemoGiveFeedback')
    expect(read('app/demo/_components/DemoGiveFeedback.tsx')).toContain('Give feedback')
    expect(read('app/demo/(client)/intake/[token]/page.tsx')).not.toContain('DemoGiveFeedback')
    expect(read('app/demo/(client)/intake/[token]/page.tsx')).not.toContain('Give feedback')
    expect(read('app/demo/(client)/layout.tsx')).not.toContain('DemoGiveFeedback')
    expect(existsSync('app/demo/_components/ClientIntakeTemplateFeedbackInvite.tsx')).toBe(false)
  })
})
