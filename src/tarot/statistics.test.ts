import { expect, it } from 'vitest'
import deck from '../../public/decks/cathedral/deck.json'
import type { DeckCard, ReadingPosition } from '../types/tarot'
import { recordReading, readingStatistics } from './statistics'

const names = new Map(deck.cards.map(card => [card.id, card.name]))
const all: ReadingPosition[] = (deck.cards as DeckCard[]).map((card, i) => ({
  card: { ...card, orientation: i % 2 ? 'upright' : 'reversed' },
}))

it('uses the whole reading for courts and only Minor Arcana for suits', () => {
  const { groups } = readingStatistics(all, recordReading(undefined, all), names)
  expect(groups[0].rows.map(row => row.percent)).toEqual([50, 50])
  expect(groups[1].rows.map(row => row.count)).toEqual([22, 56])
  expect(groups[2].rows.map(row => row.percent)).toEqual([25, 25, 25, 25])
  expect(groups[3].rows[0]).toMatchObject({ count: 16, percent: 20.5 })
})

it('counts repeats by identity and retains all session leaders even outside the latest draw', () => {
  const first = recordReading(undefined, all.slice(0, 2))
  const second = recordReading(first, [all[1]])
  const latest: ReadingPosition[] = [{ card: { ...all[0].card, orientation: 'upright' } }]
  const third = recordReading(second, latest)
  expect(first.counts[all[0].card.id]).toBe(1)
  const { groups, sessionLines } = readingStatistics(latest, third, names)
  expect(groups[2].rows.every(row => row.percent === null)).toBe(true)
  expect(sessionLines[0]).toContain(all[0].card.name)
  expect(sessionLines[0]).not.toContain(all[1].card.name)
  expect(sessionLines[1]).toContain(`×2): ${all[0].card.name}, ${all[1].card.name}`)
  expect(recordReading(third, [])).toEqual(third)
})
