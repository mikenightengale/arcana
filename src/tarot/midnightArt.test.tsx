import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { midnightDeck } from './midnight'
import { midnightScene } from './midnightArt'
import { OracleFace } from './OracleCard'
import { OracleGallery } from './OracleGallery'
import { canonicalGalleryPath, galleryPath } from '../paths'

describe('Midnight Oracle illustrations', () => {
  it('has a different hand-drawn silhouette and details for each of the 50 cards', () => {
    const scenes = midnightDeck.cards.map(card => midnightScene(card.id))
    expect(scenes).toHaveLength(50)
    expect(scenes.every(scene => scene?.[0].startsWith('M') && scene[1].startsWith('M'))).toBe(true)
    expect(new Set(scenes.map(scene => scene?.[0])).size).toBe(50)
    expect(new Set(scenes.map(scene => scene?.[1])).size).toBe(50)
    expect(midnightScene('midnight-51')).toBeUndefined()
    expect(midnightScene('the-fool')).toBeUndefined()
  })

  it('renders every original illustration in the gallery and preserves existing gallery routes', () => {
    const { container } = render(<OracleGallery />)
    const cards = within(screen.getByRole('list')).getAllByRole('listitem')
    expect(cards).toHaveLength(50)
    expect(cards[0]).toHaveTextContent('Wings of Ruin')
    expect(cards[49]).toHaveTextContent('The Bleeding Roots')
    expect(container.querySelectorAll('.oracle-illustration .oracle-silver')).toHaveLength(50)
    expect(canonicalGalleryPath(galleryPath('midnight') + '/')).toBe(galleryPath('midnight'))
    expect(canonicalGalleryPath(galleryPath())).toBe(galleryPath())
  })

  it('rotates the etched artwork on reversal without rotating the visible name', () => {
    const card = midnightDeck.cards[0]
    const { container, rerender } = render(<OracleFace card={{ ...card, orientation: 'upright' }} />)
    expect(container.querySelector('svg g')).not.toHaveAttribute('transform')
    rerender(<OracleFace card={{ ...card, orientation: 'reversed' }} />)
    expect(container.querySelector('svg g')).toHaveAttribute('transform', 'rotate(180 50 50)')
    expect(container.querySelector('.oracle-card-title')).toHaveTextContent(card.name)
    expect(container.querySelector('.oracle-card-title')).not.toHaveAttribute('transform')
  })
})
