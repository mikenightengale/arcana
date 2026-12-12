import { describe, expect, it } from 'vitest'
import { parseSpread, reviewNumbering } from './parser'

const investigationTitle = 'Why Do Tarot Readings and Yes/No Answers Contradict Each Other? — 40-Card Tarot Investigation'
const investigationQuestions = Array.from({ length: 40 }, (_, index) => `What should I understand about communication factor ${index + 1}?`)
// Match the five positions that previously became headings instead of questions.
investigationQuestions[0] = 'What causes contradictions between tarot readings and Yes/No responses?'
investigationQuestions[2] = 'How accurately do Yes/No responses communicate information?'
investigationQuestions[14] = 'What causes inaccuracies in Yes/No responses?'
investigationQuestions[35] = 'What role does tarot play in conflicts with Yes/No responses?'
investigationQuestions[36] = 'What role does the Yes/No method play in conflicts with tarot?'

describe('pasted question regressions', () => {
  it.each(['', '# '])('preserves all 40 tarot questions with a %s title', (prefix) => {
    const input = `${prefix}${investigationTitle}\n\n${investigationQuestions.map((question, index) => `${index + 1}. ${question}`).join('\n\n')}`
    expect(parseSpread(input)).toEqual({
      title: investigationTitle,
      positions: investigationQuestions.map((question, index) => ({ number: index + 1, question })),
    })
  })

  it.each(['1.', '1)', '1/', String.raw`1\.`, String.raw`1\\.`, String.raw`1\)`, '1.\\', '1./', '1)\\', '1. / \\'])('normalizes the %s marker without changing question slashes', (marker) => {
    const question = String.raw`What does Yes/No mean in C:\Tarot?`
    expect(parseSpread(`${marker} ${question}`)?.positions).toEqual([{ number: 1, question }])
  })

  it('infers binary questions before an explicit Yes/No section', () => {
    const spread = parseSpread('Questions to Verify\n1. Was it intentional?\n2. Does it matter?\n\n## Yes/No Questions — Confirmation\n1. Is it confirmed?')!
    expect(spread.positions.map(({ question, type }) => [question, type])).toEqual([
      ['Was it intentional?', 'yes-no'],
      ['Does it matter?', 'yes-no'],
      ['Is it confirmed?', 'yes-no'],
    ])
  })

  it('recognizes a plain subsection followed by slash numbering', () => {
    expect(parseSpread('Tarot Spread — Check\n1. What now?\n\nTiming and Expectations\n2/ What next?')?.positions).toEqual([
      { number: 1, question: 'What now?', sectionTitle: 'Check' },
      { number: 2, question: 'What next?', sectionTitle: 'Timing and Expectations' },
    ])
  })

  it('keeps heading keywords inside numbered and bulleted questions', () => {
    expect(parseSpread('Tarot Spread — Methods\n1. Tarot Questions: what helps?\n* What role does Yes/No play?\n2. Tarot Spread: what changes?')?.positions).toEqual([
      { number: 1, question: 'Tarot Questions: what helps?' },
      { number: 2, question: 'What role does Yes/No play?' },
      { number: 2, question: 'Tarot Spread: what changes?' },
    ])
  })
})

describe('import review', () => {
  it('cleans quotes, fences, links, inline emphasis and bold numbering', () => {
    const input = ['```markdown', '> # **Tarot Spread — Choices**', '> ## *First steps*',
      '> **1.** What is [my](https://example.com) **next** _step_?', '---',
      '## Timing', '**2. When should I `act`?**', '```'].join('\n')
    const spread = parseSpread(input)!
    expect(spread.title).toBe('Choices')
    expect(spread.positions).toEqual([
      { number: 1, sectionTitle: 'First steps', question: 'What is my next step?' },
      { number: 2, sectionTitle: 'Timing', question: 'When should I act?' },
    ])
    expect(reviewNumbering(spread)).toEqual({ count: 1, warnings: [] })
  })

  it('reports gaps and duplicates within each spread without renumbering', () => {
    const spread = parseSpread('# Start\n1. A?\n## Timing\n3. B?\n3. C?\n# Next\n1. D?\n5. E?')!
    expect(reviewNumbering(spread)).toEqual({ count: 2, warnings: [
      'Spread 1 · Duplicate numbers: 3', 'Spread 1 · Missing numbers: 2', 'Spread 2 · Missing numbers: 2–4',
    ] })
    expect(spread.positions.map(p => p.number)).toEqual([1, 3, 3, 1, 5])
  })

  it('detects explicit spreads even when numbering continues', () => {
    expect(reviewNumbering(parseSpread('Tarot Spread — A\n1. Why?\nTarot Spread — B\n2. How?')!).count).toBe(2)
  })
})
