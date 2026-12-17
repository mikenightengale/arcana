import type { ReadingPosition, TarotSpread, YesNoAnswers } from '../types/tarot'
import { readingEntries } from './mapping'

export function formatReading(reading: ReadingPosition[], spread: TarotSpread | null, answers: YesNoAnswers = {}): string {
  const oracle = reading.some(({ card }) => card.arcana === 'oracle')
  const list = () => reading.map(({ card }, index) => `${index + 1}. ${card.name}${card.orientation === 'reversed' ? ' — Reversed' : ''}`).join('\n')
  if (!spread) return oracle ? `## Midnight Oracle\n\n${list()}` : list()
  if (spread.presetId) {
    return [`## ${oracle ? 'Midnight Oracle Spread' : 'Tarot Spread'} — “${spread.title}”`, `Category: ${spread.category}`, ...readingEntries(reading, spread).map(({ position, card }) => `${position!.number}. **${position!.title}**\n   ${position!.question.replace(/\s*\n\s*/g, ' ')}\n${card ? `${card.name}${card.orientation === 'reversed' ? ' — Reversed' : ''}` : 'Undrawn'}`)].join('\n\n')
  }
  let previousCondition: NonNullable<TarotSpread['positions'][number]['condition']> | undefined
  const sections: { title?: string; lines: string[] }[] = []
  for (const { position, card, index } of readingEntries(reading, spread, answers)) {
    const title = position?.sectionTitle ?? spread.title
    let section = sections.at(-1)
    if (!section || section.title !== title) {
      section = { title, lines: [] }
      sections.push(section)
    }
    const answer = answers[index]
    const result = position?.type === 'yes-no' ? (typeof answer === 'object' ? `Custom: ${answer.custom}` : answer ?? 'Unanswered')
      : card ? `${card.name}${card.orientation === 'reversed' ? ' — Reversed' : ''}` : 'Undrawn'
    const condition = position?.condition
    if (condition && (condition.parentIndex !== previousCondition?.parentIndex || condition.answer !== previousCondition.answer)) {
      section.lines.push(`   [IF ${condition.answer.toUpperCase()}]`)
    }
    previousCondition = condition
    const label = position?.numberLabel ?? position?.number ?? index + 1
    section.lines.push(`${condition ? '   ' : ''}${label}. ${position?.question ?? ''}\n${result}`)
  }
  const content = sections.map(({ title, lines }) => [title, lines.join('\n\n')].filter(Boolean).join('\n\n')).join('\n\n')
  // Keep the overall title when a reading contains named subsections.
  const formatted = spread.title && sections.some(({ title }) => title && title !== spread.title)
    ? `${spread.title}\n\n${content}`
    : content
  return oracle ? `## Midnight Oracle\n\n${formatted}` : formatted
}
