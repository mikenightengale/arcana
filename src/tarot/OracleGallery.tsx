import { appPath } from '../paths'
import { midnightDeck } from './midnight'
import { OracleFace } from './OracleCard'

export function OracleGallery() {
  return <main className="oracle-gallery" aria-labelledby="oracle-gallery-title">
    <a className="text-button" href={appPath()}>← Return to the table</a>
    <h1 id="oracle-gallery-title">Midnight <em>Oracle</em></h1>
    <p>50 original ink-and-silver illustrations, one for every card in the deck.</p>
    <ol className="oracle-gallery-grid">
      {midnightDeck.cards.map(card => <li key={card.id}>
        <span className="visually-hidden">{card.name}</span>
        <OracleFace card={{ ...card, orientation: 'upright' }} />
      </li>)}
    </ol>
  </main>
}
