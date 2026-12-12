import { cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ReadingPosition } from './types/tarot'
import { ReadingView } from './ReadingView'
afterEach(cleanup)

describe('Crystal Geometry reading card', () => {
  it('renders the Crystal Geometry art and keeps reversed orientation accessible', () => {
    const reading: ReadingPosition[] = [{ card: {
      id: 'the-fool', name: 'The Fool', arcana: 'major', number: 0, orientation: 'reversed',
      visual: { renderer: 'major', theme: 'crystal', layout: 'classic' },
    } }]
    const { container } = render(<ReadingView reading={reading} spread={null} onCopy={vi.fn()} onNew={vi.fn()} />)
    expect(container.querySelector('svg.crystal-card')).toHaveAttribute('aria-label', 'The Fool, reversed')
    expect(container.querySelector('svg.crystal-card g[transform="rotate(180 120 192)"]')).toBeInTheDocument()
  })
})

it('uses lazy static art on mobile and preserves reversed orientation if loading fails', () => {
  vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }))
  try {
    const reading: ReadingPosition[] = [{ card: {
      id: 'the-fool', name: 'The Fool', arcana: 'major', number: 0, orientation: 'reversed',
      visual: { renderer: 'major', theme: 'crystal', layout: 'classic' },
    } }]
    const { getByRole } = render(<ReadingView reading={reading} spread={null} onCopy={vi.fn()} onNew={vi.fn()} />)
    const image = getByRole('img', { name: 'The Fool, reversed' })
    expect(image).toHaveAttribute('src', expect.stringContaining('/mobile/the-fool.webp'))
    expect(image).toHaveAttribute('loading', 'lazy')
    expect(image).toHaveClass('reversed')
    fireEvent.error(image)
    expect(getByRole('img', { name: 'The Fool, reversed' })).toHaveClass('motion-off')
  } finally {
    vi.unstubAllGlobals()
  }
})
