import type { DeckCard, DeckState, RuntimeCard } from '../types/tarot'

function secureIndex(maxExclusive: number): number {
  const range = 0x1_0000_0000
  if (!Number.isInteger(maxExclusive) || maxExclusive < 1 || maxExclusive > range) throw new RangeError('Random bound must be between 1 and 2^32.')
  const ceiling = range - (range % maxExclusive)
  const value = new Uint32Array(1)
  do {
    globalThis.crypto.getRandomValues(value)
  } while (value[0] >= ceiling)
  return value[0] % maxExclusive
}

export function secureShuffle<T>(items: readonly T[], randomIndex = secureIndex): T[] {
  const shuffled = items.slice()
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = randomIndex(i + 1)
    ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
  }
  return shuffled
}

function rerollOrientations<T extends DeckCard>(cards: readonly T[], randomIndex: (maxExclusive: number) => number): (T & RuntimeCard)[] {
  return cards.map((card) => ({ ...card, orientation: randomIndex(2) === 0 ? 'upright' : 'reversed' }))
}

export function createReadyDeck(cards: DeckCard[], now = Date.now(), randomIndex = secureIndex): DeckState {
  const oracle = cards.some(card => card.arcana === 'oracle')
  const expected = oracle ? 50 : 78
  if (cards.length !== expected) throw new Error(`The ${oracle ? 'Midnight Oracle' : 'Cathedral'} deck must contain ${expected} cards; found ${cards.length}.`)
  if (oracle && cards.some(card => card.arcana !== 'oracle')) throw new Error('A deck cannot mix tarot and oracle cards.')
  const ids = new Set(cards.map((card) => card.id))
  if (ids.size !== expected) throw new Error('Every card in the deck must have a unique id.')
  return {
    cards: rerollOrientations(secureShuffle(cards, randomIndex), randomIndex),
    nextCardIndex: 0,
    resetAt: now,
  }
}

/** Randomizes all cards that have not been drawn yet and assigns their orientations. */
export function shuffleDeck(deck: DeckState, randomIndex = secureIndex): DeckState {
  const firstUndrawn = deck.nextCardIndex
  const cards = deck.cards.slice(firstUndrawn)

  for (let index = cards.length - 1; index > 0; index -= 1) {
    const destination = randomIndex(index + 1)
    ;[cards[index], cards[destination]] = [cards[destination], cards[index]]
  }

  const shuffled = cards.map((card) => ({
    ...card,
    orientation: randomIndex(2) === 0 ? 'upright' as const : 'reversed' as const,
  }))

  return { ...deck, cards: [...deck.cards.slice(0, firstUndrawn), ...shuffled] }
}

/** Moves the current top undrawn card to the bottom of the undrawn stack. */
export function cycleTopCardToBottom(deck: DeckState): DeckState {
  const firstUndrawn = deck.nextCardIndex
  const available = deck.cards.length - firstUndrawn
  if (available < 2) return deck

  const cards = deck.cards.slice()
  const [topCard] = cards.splice(firstUndrawn, 1)
  cards.push(topCard)
  return { ...deck, cards }
}

/** Produces a fresh shuffled state for every undrawn card in one hold tick. */
export function performShuffleStep(deck: DeckState, randomIndex = secureIndex): DeckState {
  const firstUndrawn = deck.nextCardIndex
  return {
    ...deck,
    cards: [
      ...deck.cards.slice(0, firstUndrawn),
      ...rerollOrientations(secureShuffle(deck.cards.slice(firstUndrawn), randomIndex), randomIndex),
    ],
  }
}

export function drawCards(deck: DeckState, count: number): { deck: DeckState; cards: RuntimeCard[] } {
  if (!Number.isInteger(count) || count < 1) throw new RangeError('Choose at least one card.')
  const remaining = deck.cards.length - deck.nextCardIndex
  if (count > remaining) throw new RangeError(`Only ${remaining} cards remain in the deck.`)
  const cards = deck.cards.slice(deck.nextCardIndex, deck.nextCardIndex + count)
  return { deck: { ...deck, nextCardIndex: deck.nextCardIndex + count }, cards }
}

export function remainingCards(deck: DeckState): number {
  return deck.cards.length - deck.nextCardIndex
}
