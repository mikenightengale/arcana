import { getOracleGuide } from './midnight'
import { midnightScene } from './midnightArt'
import type { MidnightGuidebook, RuntimeCard } from '../types/tarot'

export function OracleFace({ card }: { card: RuntimeCard }) {
  const scene = midnightScene(card.id)
  const reversed = card.orientation === 'reversed'
  return <div className="oracle-face" aria-hidden="true" data-orientation={card.orientation}>
    <span className="oracle-card-number">{String(card.number).padStart(2, '0')}</span>
    <svg className="oracle-illustration" viewBox="0 0 100 100" focusable="false" aria-hidden="true">
      <g transform={reversed ? 'rotate(180 50 50)' : undefined}>
        <path className="oracle-engraving" d="M50 6Q87 12 94 50Q87 88 50 94Q13 88 6 50Q13 12 50 6Z M50 1v5m49 44h-5m-44 49v-5m-49-44h5" />
        {scene ? <>
          <path className="oracle-ink" d={scene[0]} />
          <path className="oracle-silver" d={scene[1]} />
        </> : <path className="oracle-ink" d="M60 23A29 29 0 1 0 77 70A28 28 0 0 1 60 23Z" />}
      </g>
    </svg>
    <strong className="oracle-card-title">{card.name}</strong>
  </div>
}

export function OracleMeaning({ card, guidebook }: { card: RuntimeCard; guidebook?: MidnightGuidebook }) {
  const guide = getOracleGuide(card.id, guidebook)
  if (!guide) return null
  return <div className="oracle-meaning">
    <p><strong>{card.orientation === 'reversed' ? 'Reversed' : 'Upright'}:</strong> {guide[card.orientation]}</p>
    <p><strong>Reflection:</strong> {guide.reflection}</p>
  </div>
}
