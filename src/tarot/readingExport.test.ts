import { describe, expect, it } from 'vitest'
import { defaultReadingExportPreferences, formatReading } from './formatter'
import { getOracleGuide, midnightDeck } from './midnight'
import { mapReading } from './mapping'
import { createPresetSpread, oracleSpreadLibrary } from './spreads'
import type { ReadingPosition, RuntimeCard } from '../types/tarot'

const first: RuntimeCard = { ...midnightDeck.cards[0], orientation: 'upright' }
const second: RuntimeCard = { ...midnightDeck.cards[1], orientation: 'reversed' }
const reading = [{ card: first }, { card: second }]
const defaults = defaultReadingExportPreferences('midnight')
const firstGuide = getOracleGuide(first.id)!
const secondGuide = getOracleGuide(second.id)!

describe('deck-specific Copy Reading', () => {
  it('defaults to the matching upright and reversed meanings in card order', () => {
    const text = formatReading(reading, null)
    expect(text.split('\n')).toEqual([
      '## Midnight Oracle', '',
      '1. Wings of Ruin — Upright', `   **Upright meaning:** ${firstGuide.upright}`,
      '2. The Ascending Flame — Reversed', `   **Reversed meaning:** ${secondGuide.reversed}`,
    ])
    expect(text).not.toContain(firstGuide.reversed)
    expect(text).not.toContain(secondGuide.upright)
    expect(text).not.toContain('Reflection:')
  })

  it('supports names only and enables reflections independently', () => {
    const preferences = { ...defaults, meaningMode: 'names' as const }
    expect(formatReading(reading, null, {}, preferences))
      .toBe('## Midnight Oracle\n\n1. Wings of Ruin — Upright\n2. The Ascending Flame — Reversed')
    const text = formatReading(reading, null, {}, { ...preferences, includeReflections: true })
    expect(text).toContain(firstGuide.reflection)
    expect(text).toContain(secondGuide.reflection)
    expect(text).not.toContain('meaning:')
  })

  it('labels both meanings without changing the drawn orientation', () => {
    const text = formatReading(reading, null, {}, { ...defaults, meaningMode: 'both' })
    expect(text).toContain(`2. The Ascending Flame — Reversed\n   **Upright meaning:** ${secondGuide.upright}\n   **Reversed meaning:** ${secondGuide.reversed}`)
  })

  it('uses the predefined guidance with an edited question in a historical saved spread', () => {
    const def = oracleSpreadLibrary[1]
    const spread = createPresetSpread(def)
    spread.description = undefined
    spread.positions[0] = { ...spread.positions[0], meaning: undefined, question: 'What is helping with my actual question?' }
    const saved = mapReading([first, second], spread)
    const text = formatReading(saved, spread)
    expect(text).toContain(def.title)
    expect(text).toContain(`**Interpretation guidance:** ${def.description}`)
    expect(text).toContain(`**Position guidance:** ${def.positions[0].meaning}`)
    expect(text).toContain('What is helping with my actual question?')
    expect(text).toContain('Undrawn')
    expect(formatReading(saved, spread, {}, { ...defaults, includeGuidance: false })).not.toMatch(/guidance:/i)
  })

  it('preserves custom titles, questions, and only the active conditional branch', () => {
    const spread = { title: 'The main question?', positions: [
      { number: 1, type: 'yes-no' as const, question: 'Is there more?' },
      { number: 1, numberLabel: '1a', question: 'What is it?', condition: { parentIndex: 0, answer: 'Yes' as const } },
      { number: 1, numberLabel: '1b', question: 'Why not?', condition: { parentIndex: 0, answer: 'No' as const } },
    ] }
    const text = formatReading(reading, spread, { 0: 'Yes' })
    expect(text).toContain('The main question?')
    expect(text).toContain('1. Is there more?\nYes')
    expect(text).toContain('[IF YES]')
    expect(text).toContain('1a. What is it?\nWings of Ruin — Upright')
    expect(text).not.toContain('Why not?')
    expect(text).not.toContain(second.name)
  })

  it('keeps historical card identity and orientation when a meaning is absent', () => {
    const historical: ReadingPosition[] = [{ card: { ...second, id: 'old-oracle-id', name: 'Historical Card' } }]
    expect(formatReading(historical, null, {}, { ...defaults, meaningMode: 'both', includeReflections: true }))
      .toBe('## Midnight Oracle\n\n1. Historical Card — Reversed')
  })

  it('exports one canonical guide per stable Midnight Oracle card ID', () => {
    expect(midnightDeck.cards).toHaveLength(50)
    for (const card of midnightDeck.cards) {
      const guide = getOracleGuide(card.id)!
      const text = formatReading([{ card: { ...card, orientation: 'reversed' } }], null, {}, {
        ...defaults, meaningMode: 'both', includeReflections: true,
      })
      expect(text).toContain(guide.upright)
      expect(text).toContain(guide.reversed)
      expect(text).toContain(guide.reflection)
    }
  })
})
