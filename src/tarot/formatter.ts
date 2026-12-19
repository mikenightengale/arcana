import type { MidnightGuidebook, Orientation, ReadingExportPreferences, ReadingPosition, RuntimeCard, TarotSpread, YesNoAnswers } from '../types/tarot'
import { readingEntries } from './mapping'
import { getCardMeaning } from './meanings'
import { getOracleGuide, midnightDeck } from './midnight'
import { oracleSpreadLibrary, spreadLibrary } from './spreads'

export function defaultReadingExportPreferences(deckId: string): ReadingExportPreferences {
  const oracle = deckId === midnightDeck.id
  return { meaningMode: oracle ? 'applicable' : 'names', includeReflections: false, includeGuidance: oracle }
}

const labels: Record<Orientation, string> = { upright: 'Upright', reversed: 'Reversed' }

export function formatReading(
  reading: ReadingPosition[], spread: TarotSpread | null, answers: YesNoAnswers = {},
  preferences?: ReadingExportPreferences, guidebook?: MidnightGuidebook,
): string {
  const oracle = reading.some(({ card }) => card.arcana === 'oracle')
    || spread?.provenance === 'Midnight Oracle' || !!spread?.presetId?.startsWith('midnight-')
  const options = preferences ?? defaultReadingExportPreferences(oracle ? midnightDeck.id : 'cathedral')
  const formatCard = (card: RuntimeCard, indent = '') => {
    const isOracle = card.arcana === 'oracle'
    const orientation = card.orientation === 'reversed' ? 'reversed' : 'upright'
    const suffix = isOracle || orientation === 'reversed' ? ` — ${labels[orientation]}` : ''
    const guide = isOracle ? getOracleGuide(card.id, guidebook) : undefined
    const modes: Orientation[] = options.meaningMode === 'both' ? ['upright', 'reversed']
      : options.meaningMode === 'applicable' ? [orientation] : []
    const extra = modes.flatMap(mode => {
      const meaning = isOracle ? guide?.[mode] : getCardMeaning(card.id, mode)
      return meaning ? [`${indent}**${labels[mode]} meaning:** ${meaning.replaceAll('\n', '\n' + indent)}`] : []
    })
    if (options.includeReflections && guide?.reflection) extra.push(`${indent}**Reflection:** ${guide.reflection.replaceAll('\n', '\n' + indent)}`)
    return [card.name + suffix, ...extra].join('\n')
  }
  const list = () => reading.map(({ card }, index) => `${index + 1}. ${formatCard(card, '   ')}`).join('\n')
  if (!spread) return oracle ? `## Midnight Oracle\n\n${list()}` : list()
  if (spread.presetId) {
    const definition = (oracle ? oracleSpreadLibrary : spreadLibrary).find(item => item.id === spread.presetId)
    const privateGuidance = oracle ? guidebook?.spreads[spread.presetId] : undefined
    const guidance = options.includeGuidance ? privateGuidance ?? definition?.description ?? spread.description : undefined
    return [
      `## ${oracle ? 'Midnight Oracle Spread' : 'Tarot Spread'} — “${spread.title}”`,
      `Category: ${spread.category}`,
      ...(guidance ? [privateGuidance ? `**Interpretation guidance:**\n\n${guidance}` : `**Interpretation guidance:** ${guidance}`] : []),
      ...readingEntries(reading, spread, answers).map(({ position, card }) => {
        const role = options.includeGuidance && !privateGuidance ? definition?.positions.find(p => p.id === position!.id)?.meaning ?? position!.meaning : undefined
        return [`${position!.number}. **${position!.title}**`,
          `   ${position!.question.replace(/\s*\n\s*/g, ' ')}`,
          ...(role ? [`   **Position guidance:** ${role}`] : []),
          card ? formatCard(card) : 'Undrawn'].join('\n')
      }),
    ].join('\n\n')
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
      : card ? formatCard(card) : 'Undrawn'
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
