import type { MidnightGuidebook, OracleGuide } from '../types/tarot'
import { midnightDeck } from './midnight'
import { oracleSpreadLibrary } from './spreads'

// Normalize headings for matching only. Never normalize the guidebook prose.
const headingKey = (name: string) => name.trim().toLowerCase()
  .replace(/[‘’]/g, "'").replace(/\s+/g, ' ')

const spreadHeadingKey = (name: string) => headingKey(name).replace(/^the /, '')
const fields = ['upright', 'reversed', 'reflection'] as const
type Field = typeof fields[number]

function hasAllFields(entry: Partial<OracleGuide>): entry is OracleGuide {
  return fields.every(field => !!entry[field]?.trim())
}

/** Parse the numbered Midnight Oracle reference and its CARD SPREADS section. */
export function parsePrivateGuidebook(source: string): MidnightGuidebook {
  const lines = source.replace(/^\uFEFF/, '').split(/\r\n|\n|\r/)
  const divider = lines.findIndex(line => /^\s*CARD SPREADS:\s*$/i.test(line))
  if (divider < 0) throw new Error('Missing the CARD SPREADS section.')

  const cardByNumber = new Map(midnightDeck.cards.map(card => [card.number, card]))
  const cards: MidnightGuidebook['cards'] = {}
  let id: string | undefined
  let number = 0
  let entry: Partial<OracleGuide> = {}
  let field: Field | undefined
  let fieldLines: string[] = []

  function finishField() {
    if (field) entry[field] = fieldLines.join('\n').trim()
    field = undefined
    fieldLines = []
  }

  function finishCard() {
    finishField()
    if (!id) return
    if (!hasAllFields(entry)) throw new Error(`Card ${number} needs upright, reversed, and reflection text.`)
    cards[id] = entry
    entry = {}
  }

  for (const line of lines.slice(0, divider)) {
    if (/^\s*=+\s*$/.test(line)) continue
    const header = line.match(/^\s*(\d+)\.\s+(.+?)\s*$/)
    if (header) {
      finishCard()
      number = Number(header[1])
      const card = cardByNumber.get(number)
      if (!card || card.id !== `midnight-${number}`) throw new Error(`Unknown card number ${number}.`)
      if (headingKey(card.name) !== headingKey(header[2])) throw new Error(`Card ${number} does not match the Midnight Oracle deck.`)
      if (Object.hasOwn(cards, card.id)) throw new Error(`Card ${number} appears more than once.`)
      id = card.id
      continue
    }
    const label = line.match(/^\s*(upright|reversed|reflection)\s*:[ \t]*(.*)$/i)
    if (label) {
      if (!id) throw new Error('Guidebook text appears before the first card.')
      finishField()
      field = label[1].toLowerCase() as Field
      if (Object.hasOwn(entry, field)) throw new Error(`Card ${number} repeats its ${field} text.`)
      fieldLines.push(label[2])
    } else if (field) {
      fieldLines.push(line.trimStart())
    } else if (line.trim()) {
      throw new Error('Unexpected text outside a card meaning.')
    }
  }
  finishCard()
  if (Object.keys(cards).length !== midnightDeck.cards.length) {
    throw new Error(`Expected all ${midnightDeck.cards.length} Midnight Oracle cards; found ${Object.keys(cards).length}.`)
  }

  const spreadByName = new Map(oracleSpreadLibrary.map(spread => [spreadHeadingKey(spread.title), spread]))
  const spreads: MidnightGuidebook['spreads'] = {}
  let spreadId: string | undefined
  let guidanceLines: string[] = []

  function finishSpread() {
    if (!spreadId) return
    const guidance = guidanceLines.join('\n').trim()
    if (!guidance) throw new Error('A Midnight Oracle spread is missing its guidance.')
    spreads[spreadId] = guidance
    guidanceLines = []
  }

  for (const line of lines.slice(divider + 1)) {
    const header = line.match(/^\s*(.+?\bspread)\s*:\s*$/i)
    if (header) {
      finishSpread()
      const definition = spreadByName.get(spreadHeadingKey(header[1]))
      if (!definition) throw new Error('Unknown Midnight Oracle spread heading.')
      if (Object.hasOwn(spreads, definition.id)) throw new Error('A Midnight Oracle spread appears more than once.')
      spreadId = definition.id
    } else if (spreadId) {
      guidanceLines.push(line.trimStart())
    } else if (line.trim()) {
      throw new Error('Spread guidance appears before a spread heading.')
    }
  }
  finishSpread()
  if (Object.keys(spreads).length !== oracleSpreadLibrary.length) {
    throw new Error(`Expected all ${oracleSpreadLibrary.length} Midnight Oracle spreads; found ${Object.keys(spreads).length}.`)
  }
  return { cards, spreads }
}
