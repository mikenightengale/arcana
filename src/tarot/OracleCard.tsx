import { getOracleGuide } from './midnight'
import type { RuntimeCard } from '../types/tarot'

export function OracleFace({ card }: { card: RuntimeCard }) {
  return <div className="oracle-face" aria-hidden="true">
    <span>{String(card.number).padStart(2, '0')}</span><b style={card.orientation === 'reversed' ? { transform: 'rotate(180deg)' } : undefined}>☾</b><strong>{card.name}</strong>
  </div>
}

export function OracleMeaning({ card }: { card: RuntimeCard }) {
  const guide = getOracleGuide(card.id)
  if (!guide) return null
  return <div className="oracle-meaning">
    <p><strong>{card.orientation === 'reversed' ? 'Reversed' : 'Upright'}:</strong> {guide[card.orientation]}</p>
    <p><strong>Reflection:</strong> {guide.reflection}</p>
  </div>
}
