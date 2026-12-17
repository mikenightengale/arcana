import type { ReadingPosition, ReadingSession } from '../types/tarot'

export function recordReading(session: ReadingSession | undefined, reading: ReadingPosition[]): ReadingSession {
  const counts = { ...session?.counts }
  for (const { card } of reading) counts[card.id] = (counts[card.id] ?? 0) + 1
  return { readings: (session?.readings ?? 0) + Number(reading.length > 0), counts }
}

export function readingStatistics(reading: ReadingPosition[], session: ReadingSession | undefined, names: Map<string, string>) {
  const cards = reading.map(entry => entry.card)
  const total = cards.length
  const upright = cards.filter(card => card.orientation === 'upright').length
  const minor = cards.filter(card => card.arcana === 'minor').length
  const metric = <T extends string>(label: T, count: number, base = total) => ({
    label, count, percent: base ? Math.round(count * 1000 / base) / 10 : null,
  })
  const groups = [
    { title: 'Orientation', rows: [metric('Upright', upright), metric('Reversed', total - upright)] },
    { title: 'Arcana', rows: [metric('Major', total - minor), metric('Minor', minor)] },
    { title: 'Suits · % of Minor Arcana', rows: (['Wands', 'Cups', 'Swords', 'Pentacles'] as const).map(suit =>
      metric(suit, cards.filter(card => card.suit === suit.toLowerCase()).length, minor)) },
    { title: 'Court · % of all cards', rows: [metric('Court cards', cards.filter(card =>
      card.arcana === 'minor' && ['page', 'knight', 'queen', 'king'].includes(card.rank ?? '')).length)] },
  ]
  if (cards.some(card => card.arcana === 'oracle')) groups.splice(1)
  const current = new Set(cards.map(card => card.id))
  const ranked = Object.entries(session?.counts ?? {}).sort((a, b) => b[1] - a[1])
  const peak = ranked[0]?.[1] ?? 0
  const repeats = ranked.filter(([id, count]) => current.has(id) && count > 1)
  const sessionLines = session ? [
    `Returning cards (session totals): ${repeats.map(([id, count]) => `${names.get(id) ?? id} (×${count})`).join(', ') || 'None'}`,
    peak <= 1 ? 'Most frequent: All cards tied at one appearance.' :
      `Most frequent (×${peak}): ${ranked.filter(([, count]) => count === peak).map(([id]) => names.get(id) ?? id).join(', ')}`,
  ] : []
  const heading = session ? `Session · ${session.readings} ${session.readings === 1 ? 'reading' : 'readings'} · includes this draw` : ''
  const text = [`Reading statistics (${total} ${total === 1 ? "card" : "cards"})`, ...groups.flatMap(group => [
    group.title, ...group.rows.map(row => `${row.label}: ${row.count}${row.percent === null ? '' : ` (${row.percent}%)`}`),
  ]), ...(heading ? [heading, ...sessionLines] : [])].join('\n')
  return { groups, heading, sessionLines, text }
}
