import { describe, expect, it } from 'vitest'
import { defaultReadingExportPreferences, formatReading } from './formatter'
import { mapReading } from './mapping'
import { getOracleGuide, midnightDeck } from './midnight'
import { parsePrivateGuidebook } from './privateGuidebook'
import { createPresetSpread, oracleSpreadLibrary } from './spreads'
import type { RuntimeCard } from '../types/tarot'

const descriptions = midnightDeck.cards.map((card, i) => [
  `${i + 1}. ${card.name}`,
  `   Upright: Fixture ${i + 1} UP — “Read  twice.”`,
  '     Continuation: Keep the LINE break.',
  `   Reversed:Fixture ${i + 1} rev: Don’t fix Typoes!`,
  `   Reflection: Fixture ${i + 1}: why, exactly?`,
].join('\n'))
const spreads = oracleSpreadLibrary.map((spread, i) =>
  `   the ${spread.title.toLowerCase()}:\n   Fixture layout ${i + 1}.\n   Read the result as-is — “Fixture guidance ${i + 1}.”`)
const source = `${descriptions.join('\n\n')}\n\n   ============\n   CARD SPREADS:\n\n${spreads.join('\n\n')}\n`

describe('private Midnight Oracle reference import', () => {
  it('reads all 50 stable IDs and five predefined spreads, preserving text', () => {
    const guidebook = parsePrivateGuidebook('\uFEFF' + source.replaceAll('\n', '\r\n'))
    expect(Object.keys(guidebook.cards)).toEqual(midnightDeck.cards.map(card => card.id))
    expect(Object.keys(guidebook.spreads)).toEqual(oracleSpreadLibrary.map(spread => spread.id))
    expect(guidebook.cards['midnight-1']).toEqual({
      upright: 'Fixture 1 UP — “Read  twice.”\nContinuation: Keep the LINE break.',
      reversed: 'Fixture 1 rev: Don’t fix Typoes!',
      reflection: 'Fixture 1: why, exactly?',
    })
    expect(guidebook.spreads['midnight-shadow-journey']).toBe('Fixture layout 1.\nRead the result as-is — “Fixture guidance 1.”')
  })

  it.each([
    [source.replace(descriptions[49], ''), /Expected all 50/],
    [source.replace('1. Wings of Ruin', '51. Wings of Ruin'), /Unknown card number/],
    [source.replace('1. Wings of Ruin', '1. Unknown title'), /does not match/],
    [source.replace(descriptions[1], descriptions[0]), /appears more than once/],
    [source.replace('   Reflection: Fixture 1: why, exactly?', ''), /needs upright, reversed, and reflection/],
    [source.replace('   Reflection: Fixture 1: why, exactly?', '   Reversed: duplicate'), /repeats its reversed/],
    [source.replace(spreads[4], ''), /Expected all 5/],
    [source.replace(spreads[4], spreads[1]), /spread appears more than once/],
    [source.replace(spreads[4], 'Unknown spread:\nfixture prose'), /Unknown Midnight Oracle spread/],
    [source.replace('CARD SPREADS:', 'CARD NOTES:'), /Missing the CARD SPREADS/],
  ])('rejects invalid or incomplete reference data %#', (invalid, message) => {
    expect(() => parsePrivateGuidebook(invalid)).toThrow(message)
  })

  it('uses private text with export preferences on new and old reading shapes', () => {
    const guidebook = parsePrivateGuidebook(source)
    const first: RuntimeCard = { ...midnightDeck.cards[0], orientation: 'upright' }
    const second: RuntimeCard = { ...midnightDeck.cards[1], orientation: 'reversed' }
    const reading = [{ card: first }, { card: second }]
    const defaults = defaultReadingExportPreferences(midnightDeck.id)
    const applicable = formatReading(reading, null, {}, defaults, guidebook)
    expect(applicable).toContain('Fixture 1 UP')
    expect(applicable).toContain('Fixture 2 rev')
    expect(applicable).not.toMatch(/Fixture 1 rev|Fixture 2 UP|Reflection:/)
    expect(applicable).not.toContain(getOracleGuide(first.id)!.upright)
    expect(formatReading(reading, null, {}, { ...defaults, meaningMode: 'both', includeReflections: true }, guidebook))
      .toContain('Fixture 2 UP')
    expect(formatReading(reading, null, {}, { ...defaults, meaningMode: 'names', includeReflections: true }, guidebook))
      .toMatch(/Reflection:\*\* Fixture 1: why, exactly\?/)
    expect(formatReading(reading, null, {}, { ...defaults, meaningMode: 'names' }, guidebook)).not.toContain('Fixture')
    expect(formatReading(reading, null)).toContain(getOracleGuide(first.id)!.upright)

    const spread = createPresetSpread(oracleSpreadLibrary[0])
    spread.positions[0].question = 'My historical question?'
    const saved = mapReading([second, first], spread)
    const text = formatReading(saved, spread, {}, defaults, guidebook)
    expect(text).toContain('My historical question?')
    expect(text).toContain(guidebook.spreads[spread.presetId!])
    expect(text).not.toContain(spread.description)
    expect(text.indexOf(second.name)).toBeLessThan(text.indexOf(first.name))
    expect(formatReading(saved, spread, {}, { ...defaults, includeGuidance: false }, guidebook))
      .not.toContain('Fixture guidance')
  })
})
