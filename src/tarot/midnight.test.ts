import { describe, expect, it } from 'vitest'
import { getOracleGuide, midnightDeck } from './midnight'
import { createReadyDeck, drawCards } from './shuffle'
import { oracleSpreadLibrary, validateSpread } from './spreads'

describe('Midnight Oracle reference', () => {
  it('has 50 individually playable cards with complete guides', () => {
    expect(midnightDeck.cards.map(card => card.number)).toEqual(Array.from({ length: 50 }, (_, i) => i + 1))
    const deck = createReadyDeck(midnightDeck.cards)
    const result = drawCards(deck, 50)
    expect(new Set(result.cards.map(card => card.id)).size).toBe(50)
    expect(() => drawCards(result.deck, 1)).toThrow()
    for (const { id } of result.cards) expect(getOracleGuide(id)).toEqual({
      upright: expect.stringMatching(/\S/), reversed: expect.stringMatching(/\S/), reflection: expect.stringMatching(/\S/),
    })
  })

  it('provides all five valid deck-specific layouts', () => {
    expect(oracleSpreadLibrary.map(spread => spread.cardCount)).toEqual([5, 3, 6, 4, 7])
    expect(oracleSpreadLibrary.flatMap(validateSpread)).toEqual([])
  })
})
