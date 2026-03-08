import { describe, expect, it } from 'vitest'

import { roundTripMarkdown } from '../src/markdown'

describe('roundTripMarkdown', () => {
  it('preserves supported markdown blocks', () => {
    const input = [
      '# Markeydown',
      '',
      'A **bold** and *italic* paragraph with a [link](https://example.com).',
      '',
      '- one',
      '- two',
      '',
      '1. alpha',
      '2. beta',
      '',
      '- [ ] draft command palette',
      '- [x] keep markdown first',
      '',
      '> quoted thought',
      '',
      '```ts',
      'const value = 1',
      '```',
      '',
      '---'
    ].join('\n')

    const output = roundTripMarkdown(input)

    expect(output).toContain('# Markeydown')
    expect(output).toContain('**bold**')
    expect(output).toContain('*italic*')
    expect(output).toContain('[link](https://example.com)')
    expect(output).toContain('- one')
    expect(output).toContain('1. alpha')
    expect(output).toContain('- [ ] draft command palette')
    expect(output).toContain('- [x] keep markdown first')
    expect(output).toContain('> quoted thought')
    expect(output).toContain('```ts')
    expect(output).toContain('---')
  })
})
