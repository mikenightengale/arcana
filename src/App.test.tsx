import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { AppState, DeckCard, DeckManifest, RuntimeCard } from './types/tarot'
import App from './App'

const mocks = vi.hoisted(() => ({
  loadState: vi.fn(),
  saveState: vi.fn(),
  writeText: vi.fn(),
}))

vi.mock('./persistence/db', () => ({ loadState: mocks.loadState, saveState: mocks.saveState }))
vi.mock('virtual:pwa-register/react', () => ({ useRegisterSW: () => ({ updateServiceWorker: vi.fn() }) }))
vi.mock('./tarot/CrystalCard', () => ({ CrystalCard: () => null }))

const cards: DeckCard[] = Array.from({ length: 78 }, (_, number) => ({
  id: `card-${number}`, name: `Card ${number}`, arcana: number < 22 ? 'major' : 'minor', number,
  visual: { renderer: number < 22 ? 'major' : 'pip', theme: 'crystal', layout: 'classic' },
}))
const manifest: DeckManifest = { id: 'cathedral', name: 'Cathedral', cardBack: 'back.svg', cards }
const position = { number: 1, title: 'Focus', question: 'What should I notice?' }
const readingCard: RuntimeCard = { ...cards[0], id: 'the-fool', name: 'The Fool', orientation: 'reversed' }
const originalMatchMediaDescriptor = Object.getOwnPropertyDescriptor(window, 'matchMedia')
const state: AppState = {
  stage: 'reading',
  deck: { cards: cards.map((card, index) => ({ ...card, orientation: index % 2 ? 'upright' : 'reversed' })), nextCardIndex: 1, resetAt: 1 },
  spread: { title: 'A title that must be copied', positions: [position] },
  reading: [{ position, card: readingCard }],
  drawCount: 1,
  sourceText: '',
}

beforeEach(() => {
  mocks.loadState.mockResolvedValue(state)
  mocks.saveState.mockResolvedValue(undefined)
  mocks.writeText.mockResolvedValue(undefined)
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => manifest }))
  Object.defineProperty(window, 'matchMedia', { configurable: true, value: vi.fn().mockImplementation((media: string) => ({ matches: media === '(max-width: 760px)' ? false : true, addEventListener: vi.fn(), removeEventListener: vi.fn() })) })
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: mocks.writeText } })
})

afterEach(() => {
  vi.useRealTimers()
  cleanup()
  vi.unstubAllGlobals()
  if (originalMatchMediaDescriptor) Object.defineProperty(window, 'matchMedia', originalMatchMediaDescriptor)
  else delete (window as Partial<Window>).matchMedia
  vi.clearAllMocks()
  vi.restoreAllMocks()
})

describe('reading copy notifications', () => {
  it('shows the reversed guide meaning with a spread question without changing copied text', async () => {
    render(<App />)

    expect(await screen.findByText('Pause before a leap; uncertainty or avoidable risk may need attention.')).toBeInTheDocument()
    fireEvent.click(await screen.findByRole('button', { name: 'Copy reading' }))
    await waitFor(() => expect(mocks.writeText).toHaveBeenCalledTimes(1))
    expect(mocks.writeText).toHaveBeenLastCalledWith('A title that must be copied\n\n1. What should I notice?\nThe Fool — Reversed')
    expect(mocks.writeText.mock.calls[0][0]).not.toContain('Pause before a leap')
  })

  it('shows the upright guide meaning for an open draw without a spread', async () => {
    mocks.loadState.mockResolvedValue({
      ...state,
      spread: null,
      reading: [{ card: { ...readingCard, orientation: 'upright' } }],
    })
    render(<App />)

    expect(await screen.findByText('New beginnings, openness, and a willingness to explore.')).toBeInTheDocument()
  })

  it('defaults to independent readings and saves the checkbox preference', async () => {
    mocks.loadState.mockResolvedValue({ ...state, stage: 'setup', reading: null })
    render(<App />)
    const toggle = await screen.findByRole('checkbox', { name: 'Retain statistics across readings' })
    expect(toggle).not.toBeChecked()
    fireEvent.click(toggle)
    expect(mocks.saveState).toHaveBeenLastCalledWith(expect.objectContaining({ retainStatistics: true }))
  })

  it('clears retained counts when disabled without changing the deck', async () => {
    mocks.loadState.mockResolvedValue({ ...state, stage: 'setup', reading: null, retainStatistics: true,
      session: { readings: 1, counts: { 'the-fool': 1 } } })
    render(<App />)
    const toggle = await screen.findByRole('checkbox', { name: 'Retain statistics across readings' })
    expect(toggle).toBeChecked()
    fireEvent.click(toggle)
    expect(mocks.saveState).toHaveBeenLastCalledWith(expect.objectContaining({
      retainStatistics: false, session: undefined, deck: state.deck,
    }))
  })

  it('copies only descriptive statistics without recounting a restored reading', async () => {
    mocks.loadState.mockResolvedValue({ ...state, retainStatistics: true, session: { readings: 2, counts: { 'the-fool': 2 } } })
    render(<App />)
    fireEvent.click(await screen.findByText('Reading statistics'))
    fireEvent.click(screen.getByRole('button', { name: 'Copy statistics' }))
    const text = mocks.writeText.mock.calls[0][0]
    expect(text).toContain('Reversed: 1 (100%)')
    expect(text).toContain('Session · 2 readings')
    expect(text).toContain('Most frequent (×2)')
    expect(text).not.toContain(position.question)
    expect(text).not.toContain('Pause before a leap')
  })

  it('allows repeated copies and reports each success', async () => {
    render(<App />)
    const copyButton = await screen.findByRole('button', { name: 'Copy reading' })

    fireEvent.click(copyButton)
    await waitFor(() => expect(mocks.writeText).toHaveBeenCalledTimes(1))
    expect(await screen.findByText('Reading copied to clipboard.')).toBeInTheDocument()
    expect(mocks.writeText).toHaveBeenLastCalledWith('A title that must be copied\n\n1. What should I notice?\nThe Fool — Reversed')

    fireEvent.click(copyButton)
    await waitFor(() => expect(mocks.writeText).toHaveBeenCalledTimes(2))
    expect(screen.getByText('Reading copied to clipboard.')).toBeInTheDocument()
  })

  it('shows clipboard failures as error toasts', async () => {
    mocks.writeText.mockRejectedValueOnce(new Error('Clipboard denied'))
    render(<App />)

    fireEvent.click(await screen.findByRole('button', { name: 'Copy reading' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Clipboard access was unavailable.')
  })

  it('shows invalid spread input as a warning toast', async () => {
    mocks.loadState.mockResolvedValue({ ...state, stage: 'setup', spread: null, reading: null, sourceText: 'not a numbered spread' })
    render(<App />)

    fireEvent.click(await screen.findByRole('button', { name: 'Shuffle the deck' }))
    const warning = await screen.findByText(/We couldn’t find numbered or bulleted questions/)
    expect(warning.closest('.notification-toast')).toHaveClass('notification-toast-warning')
  })
})

describe('multiple spread setup', () => {
  it('counts all questions across titled spreads and previews each title', async () => {
    mocks.loadState.mockResolvedValue({
      ...state,
      stage: 'setup',
      spread: null,
      reading: null,
      sourceText: '',
      drawCount: 20,
    })
    render(<App />)
    const prompt = `Tarot Spread — “First”\n\n1. What is first?\n\nTarot Spread — “Second”\n\n1. What is next?`
    fireEvent.change(await screen.findByLabelText(/Your spread/), { target: { value: prompt } })
    expect(screen.getByText('2 questions detected')).toBeInTheDocument()
    expect(screen.getByText('2 cards will be drawn')).toBeInTheDocument()
    expect(screen.queryByText('First')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Spread preview/, expanded: false }))
    expect(screen.getByText('First')).toBeInTheDocument()
    expect(screen.getByText('Second')).toBeInTheDocument()
  })
})

describe('interactive shuffle', () => {
  beforeEach(() => {
    let value = 0
    vi.spyOn(globalThis.crypto, 'getRandomValues').mockImplementation((array) => {
      (array as Uint32Array)[0] = value++
      return array
    })
  })

  function lastSaved(predicate: (saved: AppState) => boolean): AppState | undefined {
    return mocks.saveState.mock.calls.map(([saved]) => saved as AppState).reverse().find(predicate)
  }

  function setupState(): AppState {
    return {
      ...state,
      stage: 'setup',
      deck: { cards: cards.map((card) => ({ ...card, orientation: 'upright' })), nextCardIndex: 0, resetAt: 1 },
      spread: null,
      reading: null,
      drawCount: 1,
      sourceText: '',
      shuffleStatus: undefined,
    }
  }

  it('resets into a fresh shuffled deck and clears drawn reading progress', async () => {
    vi.mocked(globalThis.crypto.getRandomValues).mockImplementation((array) => {
      (array as Uint32Array)[0] = 0
      return array
    })
    mocks.loadState.mockResolvedValue(state)
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Reset the Deck' }))
    const reset = mocks.saveState.mock.calls.map(([saved]) => saved as AppState).at(-1)!
    expect(reset.deck.cards.map((card) => card.id)).toEqual([...cards.slice(1), cards[0]].map((card) => card.id))
    expect(reset.deck.cards.every((card) => card.orientation === 'upright')).toBe(true)
    expect(reset.deck.nextCardIndex).toBe(0)
    expect(reset.stage).toBe('setup')
    expect(reset.spread).toBeNull()
    expect(reset.reading).toBeNull()
  })

  it('loads only Crystal Geometry and defaults saved states without a deck choice to it', async () => {
    mocks.loadState.mockResolvedValue(setupState())
    render(<App />)
    await screen.findByRole('button', { name: /Shuffle the deck/ })
    expect(fetch).toHaveBeenCalledTimes(1)
    expect(fetch).toHaveBeenCalledWith(expect.stringContaining('/decks/cathedral/deck.json'))
    expect(screen.getByRole('link', { name: 'Explore deck images' })).toHaveAttribute('href', expect.stringContaining('/gallery/crystal'))
    expect(screen.queryByText(/Nocturne|The Veil|Choose a deck/)).not.toBeInTheDocument()
    await waitFor(() => expect(mocks.saveState.mock.calls.some(([saved]) => (saved as AppState).deckId === 'cathedral')).toBe(true))
  })

  it.each(['nocturne', 'veil'])('migrates saved %s cards to Crystal Geometry while keeping progress', async (deckId) => {
    const legacyState = setupState()
    legacyState.deckId = deckId
    legacyState.deck.cards = [...legacyState.deck.cards.slice(12), ...legacyState.deck.cards.slice(0, 12)]
    legacyState.deck.nextCardIndex = 9
    legacyState.deck.cards[0] = { ...legacyState.deck.cards[0], orientation: 'reversed', visual: { renderer: 'major', theme: 'crystal', layout: 'legacy' } }
    legacyState.reading = [{ card: { ...legacyState.deck.cards[0] } }]
    mocks.loadState.mockResolvedValue(legacyState)
    render(<App />)

    await screen.findByRole('button', { name: /Shuffle the deck/ })
    const saved = await waitFor(() => {
      const latest = mocks.saveState.mock.calls.map(([value]) => value as AppState).at(-1)
      expect(latest?.deckId).toBe('cathedral')
      return latest!
    })
    expect(saved.deck.nextCardIndex).toBe(9)
    expect(saved.deck.cards.map(({ id }) => id)).toEqual(legacyState.deck.cards.map(({ id }) => id))
    expect(saved.deck.cards[0]).toMatchObject({ id: legacyState.deck.cards[0].id, orientation: 'reversed', visual: cards.find((card) => card.id === legacyState.deck.cards[0].id)!.visual })
    expect(saved.reading?.[0].card.visual).toEqual(cards.find((card) => card.id === legacyState.deck.cards[0].id)!.visual)
  })

  it('clears valid spread text and restores the open-draw count', async () => {
    const starting = setupState()
    starting.drawCount = 7
    mocks.loadState.mockResolvedValue(starting)
    render(<App />)
    fireEvent.change(await screen.findByLabelText(/Your spread/), { target: { value: '1. What should I notice?' } })
    expect(await screen.findByText('1 question detected')).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText(/Your spread/), { target: { value: '' } })
    expect(screen.getByLabelText(/Your spread/)).toHaveValue('')
    expect(screen.queryByText('1 question detected')).not.toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: 'Cards to draw' })).toHaveValue('20')
  })

  it('clears invalid spread text and restores the open-draw count', async () => {
    mocks.loadState.mockResolvedValue({ ...setupState(), sourceText: 'not a numbered spread' })
    render(<App />)
    expect(await screen.findByText('No numbered or bulleted questions detected yet')).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText(/Your spread/), { target: { value: '' } })
    expect(screen.getByLabelText(/Your spread/)).toHaveValue('')
    expect(screen.queryByText('No numbered or bulleted questions detected yet')).not.toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: 'Cards to draw' })).toHaveValue('20')
  })

  it('uses the custom reading editor for unheaded questions and updates the draw action', async () => {
    mocks.loadState.mockResolvedValue(setupState())
    render(<App />)
    const spreadInput = await screen.findByLabelText(/Your spread/)
    expect(screen.getByRole('button', { name: 'Your Reading' })).toHaveAttribute('aria-pressed', 'true')
    fireEvent.change(spreadInput, { target: { value: '1. What is the right time?\n2. How will this plan work?' } })
    expect(screen.getByText('2 cards will be drawn')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Shuffle the deck' })).toBeInTheDocument()
    await waitFor(() => expect(mocks.saveState.mock.calls.some(([saved]) => (saved as AppState).sourceText.includes('What is the right time?'))).toBe(true))
  })

  it('persists edits and converts explicit tarot questions without drawing', async () => {
    mocks.loadState.mockResolvedValue(setupState())
    const first = render(<App />)
    fireEvent.change(await screen.findByLabelText(/Your spread/), { target: { value: '# Tarot Spread — Plans\n1. What now?\n3. Will it work?' } })
    expect(screen.getByText('Missing numbers: 2')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Spread preview/ }))
    fireEvent.change(screen.getByLabelText('1. Question'), { target: { value: 'Should I start?' } })
    fireEvent.click(screen.getByRole('button', { name: /Convert to Yes/ }))
    const draft = mocks.saveState.mock.calls.at(-1)![0] as AppState
    first.unmount()
    mocks.loadState.mockResolvedValue(draft)
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Answer questions' }))
    expect(screen.getByText('1. Should I start?')).toBeInTheDocument()
    expect(screen.getByText('3. Will it work?')).toBeInTheDocument()
    expect((mocks.saveState.mock.calls.at(-1)![0] as AppState).deck).toEqual(draft.deck)
  })

  it('restores a custom blank draw after reload', async () => {
    mocks.loadState.mockResolvedValue(setupState())
    const first = render(<App />)
    fireEvent.change(await screen.findByLabelText('Cards to draw'), { target: { value: '37' } })
    await waitFor(() => expect(mocks.saveState).toHaveBeenLastCalledWith(expect.objectContaining({ drawCount: 37 })))
    first.unmount()
    mocks.loadState.mockResolvedValue(mocks.saveState.mock.lastCall![0])
    render(<App />)
    expect(await screen.findByLabelText('Cards to draw')).toHaveValue('37')
    fireEvent.click(screen.getByRole('button', { name: 'Shuffle the deck' }))
    expect(await screen.findByText('37', { selector: '.draw-count-note strong' })).toBeInTheDocument()
  })

  it.each([10, 20, 40, 60])('selects the %i-card preset', async (count) => {
    mocks.loadState.mockResolvedValue(setupState())
    render(<App />)
    const select = await screen.findByRole('combobox', { name: 'Cards to draw' })
    expect((select as HTMLSelectElement).options).toHaveLength(78)
    fireEvent.click(screen.getByRole('button', { name: String(count) }))
    expect(select).toHaveValue(String(count))
    await waitFor(() => expect(mocks.saveState.mock.calls.some(([saved]) => (saved as AppState).drawCount === count)).toBe(true))
  })

  it('explains the shuffle mechanics and dismisses the help with Escape or an outside press', async () => {
    mocks.loadState.mockResolvedValue(setupState())
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: /Shuffle the deck/ }))

    const help = screen.getByRole('button', { name: 'How shuffling works' })
    expect(help).toHaveAttribute('aria-expanded', 'false')
    fireEvent.click(help)
    expect(help).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('region', { name: 'How shuffling works' })).toHaveTextContent('order and orientation of every undrawn card')
    expect(screen.getByRole('region', { name: 'How shuffling works' })).toHaveTextContent('one card at a time every 300–360 ms')
    expect(screen.getByRole('region', { name: 'How shuffling works' })).toHaveTextContent('Release to set the deck')

    fireEvent.keyDown(document, { key: 'Escape' })
    expect(help).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('region', { name: 'How shuffling works' })).not.toBeInTheDocument()

    fireEvent.click(help)
    fireEvent.pointerDown(screen.getByText('Ready when you are.'))
    expect(help).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('region', { name: 'How shuffling works' })).not.toBeInTheDocument()
  })

  it('changes the working deck during a hold, freezes immediately on release, and draws that order', async () => {
    mocks.loadState.mockResolvedValue({ ...setupState(), sourceText: '1. What matters?' })
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: /Shuffle the deck/ }))
    const hold = await screen.findByRole('button', { name: 'Hold to shuffle; release to stop' })
    vi.useFakeTimers()

    act(() => fireEvent.pointerDown(hold, { button: 0, pointerId: 7 }))
    expect(hold).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Draw cards' })).toBeDisabled()
    const duringHold = lastSaved((saved) => saved.shuffleStatus === 'holding' && saved.deck.cards.map((card) => card.id).join() !== cards.map((card) => card.id).join())
    expect(duringHold).toBeDefined()
    const workingOrder = duringHold!.deck.cards.map((card) => card.id)

    act(() => fireEvent.pointerUp(hold, { pointerId: 7 }))
    expect(screen.getByText('The deck is set.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Draw cards' })).toBeEnabled()
    const frozen = lastSaved((saved) => saved.shuffleStatus === 'frozen')!
    expect(frozen.deck.cards.map((card) => card.id)).toEqual(workingOrder)

    const savesAtRelease = mocks.saveState.mock.calls.length
    act(() => { vi.advanceTimersByTime(1000) })
    expect(mocks.saveState.mock.calls.slice(savesAtRelease).every(([saved]) => (saved as AppState).deck.cards.map((card) => card.id).join() === workingOrder.join())).toBe(true)

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Draw cards' }))
      await Promise.resolve()
    })
    expect(screen.getByText(frozen.deck.cards[0].name)).toBeInTheDocument()
    const drawn = lastSaved((saved) => saved.stage === 'reading')!
    expect(drawn.deck.cards.map((card) => card.id)).toEqual(workingOrder)
    expect(drawn.deck.nextCardIndex).toBe(1)
  })

  it('does not finish a pending draw after returning to preparation', async () => {
    mocks.loadState.mockResolvedValue(setupState())
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: /Shuffle the deck/ }))
    const hold = await screen.findByRole('button', { name: 'Hold to shuffle; release to stop' })
    fireEvent.pointerDown(hold, { button: 0, pointerId: 9 })

    let finishFrozenSave!: () => void
    const frozenSave = new Promise<void>((resolve) => { finishFrozenSave = resolve })
    mocks.saveState.mockImplementation((saved: AppState) => saved.shuffleStatus === 'frozen' ? frozenSave : Promise.resolve())
    fireEvent.pointerUp(hold, { pointerId: 9 })
    fireEvent.click(screen.getByRole('button', { name: 'Draw cards' }))
    fireEvent.click(screen.getByRole('button', { name: 'Return to preparation' }))
    expect(await screen.findByRole('region', { name: 'Reading setup' })).toBeInTheDocument()

    await act(async () => { finishFrozenSave(); await frozenSave })

    expect(screen.getByRole('region', { name: 'Reading setup' })).toBeInTheDocument()
    expect(mocks.saveState.mock.calls.map(([saved]) => saved as AppState).some((saved) => saved.stage === 'reading')).toBe(false)
  })

  it('freezes safely on pointer cancellation and can resume the same deck on a later hold', async () => {
    mocks.loadState.mockResolvedValue(setupState())
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: /Shuffle the deck/ }))
    const hold = await screen.findByRole('button', { name: 'Hold to shuffle; release to stop' })
    vi.useFakeTimers()
    act(() => fireEvent.pointerDown(hold, { button: 0, pointerId: 2 }))
    const firstSession = lastSaved((saved) => saved.shuffleStatus === 'holding')!.deck.cards.map((card) => card.id)
    act(() => fireEvent.pointerCancel(hold, { pointerId: 2 }))
    expect(screen.getByText('The deck is set.')).toBeInTheDocument()
    expect(lastSaved((saved) => saved.shuffleStatus === 'frozen')!.deck.cards.map((card) => card.id)).toEqual(firstSession)

    act(() => fireEvent.click(screen.getByRole('button', { name: 'Shuffle again' })))
    act(() => fireEvent.pointerDown(hold, { button: 0, pointerId: 3 }))
    const resumed = lastSaved((saved) => saved.shuffleStatus === 'holding')!
    expect(resumed.deck.cards.map((card) => card.id)).not.toEqual(firstSession)
    act(() => fireEvent.pointerUp(hold, { pointerId: 3 }))
  })

  it('recovers a persisted interrupted hold as frozen and does not resume it after reload', async () => {
    const interrupted = { ...setupState(), stage: 'shuffling' as const, shuffleStatus: 'holding' as const }
    mocks.loadState.mockResolvedValue(interrupted)
    render(<App />)
    expect(await screen.findByText('The deck is set.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Draw cards' })).toBeEnabled()
    expect(mocks.saveState.mock.calls.some(([saved]) => (saved as AppState).shuffleStatus === 'holding')).toBe(false)
  })

  it('makes the last remaining card drawable without starting a no-op shuffle', async () => {
    mocks.loadState.mockResolvedValue({
      ...setupState(), sourceText: '1. What matters?',
      deck: { cards: cards.map((card) => ({ ...card, orientation: 'upright' })), nextCardIndex: 77, resetAt: 1 },
    })
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: /Shuffle the deck/ }))
    expect(screen.getByText('The deck is set.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Draw cards' })).toBeEnabled()
  })

  it('uses keyboard hold and release even with reduced motion enabled', async () => {
    mocks.loadState.mockResolvedValue(setupState())
    const originalMatchMedia = window.matchMedia
    Object.defineProperty(window, 'matchMedia', { configurable: true, value: vi.fn().mockReturnValue({ matches: true, addListener: vi.fn(), removeListener: vi.fn() }) })
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: /Shuffle the deck/ }))
    const hold = await screen.findByRole('button', { name: 'Hold to shuffle; release to stop' })
    vi.useFakeTimers()
    act(() => fireEvent.keyDown(hold, { key: ' ', code: 'Space', repeat: false }))
    expect(hold).toHaveAttribute('aria-pressed', 'true')
    const firstStep = lastSaved((saved) => saved.shuffleStatus === 'holding')!.deck.cards.map((card) => card.id)
    act(() => fireEvent.keyDown(hold, { key: ' ', code: 'Space', repeat: true }))
    act(() => vi.advanceTimersByTime(250))
    expect([...mocks.saveState.mock.calls].map(([saved]) => saved as AppState).every((saved) => saved.shuffleStatus !== 'holding' || saved.deck.cards.map((card) => card.id).join() === firstStep.join())).toBe(true)
    act(() => vi.advanceTimersByTime(110))
    expect([...mocks.saveState.mock.calls].map(([saved]) => saved as AppState).some((saved) => saved.shuffleStatus === 'holding' && saved.deck.cards.map((card) => card.id).join() !== firstStep.join())).toBe(true)
    act(() => fireEvent.keyUp(hold, { key: ' ', code: 'Space' }))
    expect(screen.getByText('The deck is set.')).toBeInTheDocument()
    Object.defineProperty(window, 'matchMedia', { configurable: true, value: originalMatchMedia })
  })
})

describe('manual yes/no readings', () => {
  function setupState(): AppState {
    return {
      ...state,
      stage: 'setup',
      spread: null,
      reading: null,
      sourceText: '',
      drawCount: 20,
      deck: { cards: cards.map((card) => ({ ...card, orientation: 'upright' })), nextCardIndex: 0, resetAt: 1 },
      shuffleStatus: undefined,
    }
  }

  function lastSaved(predicate: (saved: AppState) => boolean): AppState | undefined {
    return mocks.saveState.mock.calls.map(([saved]) => saved as AppState).reverse().find(predicate)
  }

  it('skips cards and shuffle for a yes/no investigation with a descriptive title and subsection', async () => {
    const exhausted = { ...setupState(), deck: { ...setupState().deck, nextCardIndex: 78 } }
    mocks.loadState.mockResolvedValue(exhausted)
    render(<App />)
    fireEvent.change(await screen.findByLabelText('Your spread', { exact: false }), { target: { value: `### Why Did the Dream Specifically Show Toxic Friend A Kissing Me? — Yes/No Investigation

### I. Why a Kiss Instead of Another Form of Interaction?

* Was the kiss chosen because Toxic Friend A specifically desires kissing me?
* Was the kiss intended to communicate literal sexual desire rather than a general desire for approval?` } })
    expect(screen.getByText('0 cards will be drawn')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Spread preview/, expanded: false }))
    expect(document.querySelectorAll('.question-type-badge')).toHaveLength(2)
    fireEvent.click(screen.getByRole('button', { name: 'Answer questions' }))
    expect(await screen.findByRole('heading', { name: 'Your reading' })).toBeInTheDocument()
    expect(screen.getAllByRole('radio', { name: 'Yes' })).toHaveLength(2)
    expect(screen.queryByRole('button', { name: 'Draw cards' })).not.toBeInTheDocument()
    const saved = lastSaved((value) => value.stage === 'reading')!
    expect(saved.reading).toEqual([])
    expect(saved.deck).toEqual(exhausted.deck)
    fireEvent.click(screen.getAllByRole('radio', { name: 'Other' })[1])
    expect(screen.getAllByRole('radio', { name: 'Other' })[1]).toBeChecked()
  })

  it('resumes unanswered questions, wraps around gaps and copies filtered answers', async () => {
    mocks.loadState.mockResolvedValue(setupState())
    const view = render(<App />)
    fireEvent.change(await screen.findByLabelText('Your spread', { exact: false }), {
      target: { value: '1. Is it ready?\n2. Is it clear?\n3. Is it complete?' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Answer questions' }))
    const groups = await screen.findAllByRole('group')
    fireEvent.keyDown(groups[1], { key: 'u' })
    expect(screen.getByText('0 of 3 answered')).toBeInTheDocument()
    fireEvent.click(screen.getAllByRole('radio', { name: 'Uncertain' })[1])
    expect(groups[2]).toHaveFocus()
    expect(groups[1]).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Custom response')).not.toBeInTheDocument()
    fireEvent.click(screen.getAllByRole('radio', { name: 'Other' })[1])
    const text = screen.getByLabelText('Custom response')
    expect(text).toHaveFocus()
    fireEvent.change(text, { target: { value: 'Nearly there' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(groups[0]).toHaveFocus()
    const saved = lastSaved(value => value.stage === 'reading')
    view.unmount()
    mocks.loadState.mockResolvedValue(saved)
    render(<App />)
    expect(await screen.findByText('2 of 3 answered')).toBeInTheDocument()
    const progress = screen.getByRole('progressbar', { name: 'Questions answered' })
    expect(progress).not.toHaveClass('complete')
    expect(screen.getAllByRole('group')[0]).toHaveFocus()
    expect(screen.getByLabelText('Unanswered only')).toBeChecked()
    expect(screen.getAllByRole('group')).toHaveLength(1)
    fireEvent.click(screen.getByRole('radio', { name: 'Refused' }))
    expect(screen.getByText('3 of 3 answered')).toBeInTheDocument()
    expect(progress).toHaveClass('complete')
    fireEvent.click(screen.getByRole('button', { name: 'Copy reading' }))
    expect(mocks.writeText).toHaveBeenCalledWith(expect.stringMatching(/Refused.*Uncertain.*Custom: Nearly there/s))
  })

  it('routes an unheaded list of binary questions directly to answers', async () => {
    mocks.loadState.mockResolvedValue(setupState())
    render(<App />)
    fireEvent.change(await screen.findByLabelText('Your spread', { exact: false }), { target: { value: '* Is it ready?\n* Would that be helpful?' } })
    expect(screen.getByText('0 cards will be drawn')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Answer questions' }))
    expect(await screen.findAllByRole('radio', { name: 'No' })).toHaveLength(2)
    expect(lastSaved((value) => value.stage === 'reading')?.deck.nextCardIndex).toBe(0)
  })

  it('starts without shuffling even with an exhausted deck, saves exclusive answers, and restores them', async () => {
    mocks.loadState.mockResolvedValue({ ...state, stage: 'setup', reading: null, spread: null, sourceText: '', deck: { ...state.deck, nextCardIndex: 78 } })
    const view = render(<App />)
    fireEvent.change(await screen.findByLabelText('Your spread', { exact: false }), { target: { value: '## 🔮 Yes/No Questions — “Check”\n25. Is it ready?' } })
    expect(screen.getByText('0 cards will be drawn')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Answer questions' }))
    const yes = await screen.findByRole('radio', { name: 'Yes' })
    fireEvent.click(yes)
    expect(yes).not.toBeInTheDocument()
    fireEvent.click(screen.getByLabelText('Unanswered only'))
    const reviewedYes = screen.getByRole('radio', { name: 'Yes' })
    expect(reviewedYes).toBeChecked()
    expect(reviewedYes.closest('label')).toHaveClass('answer-yes')
    expect(reviewedYes.nextElementSibling?.querySelector('[aria-hidden]')).toHaveTextContent('✓')
    fireEvent.click(screen.getByRole('radio', { name: 'Other' }))
    expect(reviewedYes).not.toBeChecked()
    const other = screen.getByRole('radio', { name: 'Other' })
    expect(screen.getByLabelText('Custom response')).toHaveFocus()
    expect(other.closest('label')).toHaveClass('answer-other')
    expect(other.nextElementSibling?.querySelector('[aria-hidden]')).toHaveTextContent('!')
    await waitFor(() => expect(mocks.saveState).toHaveBeenLastCalledWith(expect.objectContaining({ stage: 'reading', reading: [], yesNoAnswers: { 0: 'Other' }, deck: expect.objectContaining({ nextCardIndex: 78 }) })))
    const saved = mocks.saveState.mock.calls.at(-1)![0]
    view.unmount()
    mocks.loadState.mockResolvedValue(saved)
    render(<App />)
    await screen.findByText('1 of 1 answered')
    fireEvent.click(screen.getByLabelText('Unanswered only'))
    expect(screen.getByRole('radio', { name: 'Other' })).toBeChecked()
    fireEvent.click(screen.getByRole('button', { name: 'Copy reading' }))
    await waitFor(() => expect(mocks.writeText).toHaveBeenLastCalledWith('Check\n\n25. Is it ready?\nOther'))
  })

  it('shows only unanswered applicable follow-ups and restores an in-progress branch', async () => {
    mocks.loadState.mockResolvedValue(setupState())
    const view = render(<App />)
    const input = await screen.findByLabelText('Your spread', { exact: false })
    fireEvent.change(input, { target: { value: `GARDEN CHECK

1. Is it sunny?
2. Is the soil ready?
3. Is there room to plant?
   [IF YES]
   3a. Is there room for herbs?
   3b. Is there room for flowers?
   [IF NO]
   3c. Is a window box an option?` } })
    expect(screen.getByText('0 cards will be drawn')).toBeInTheDocument()
    expect(screen.getByText('6 questions detected')).toBeInTheDocument()
    expect(screen.queryByText(/Duplicate numbers/)).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Answer questions' }))
    const group = (label: string) => screen.getByRole('group', { name: new RegExp('^' + label + '[.]') })
    const answer = (label: string, choice: string) => fireEvent.click(within(group(label)).getByRole('radio', { name: choice }))
    expect(await screen.findAllByRole('group')).toHaveLength(3)
    answer('1', 'Yes')
    expect(screen.queryByRole('group', { name: /^1[.]/ })).not.toBeInTheDocument()
    answer('2', 'No')
    answer('3', 'Yes')
    expect(group('3a')).toHaveFocus()
    expect(group('3b')).toBeInTheDocument()
    expect(screen.queryByRole('group', { name: /^3c[.]/ })).not.toBeInTheDocument()
    answer('3a', 'Yes')
    const saved = lastSaved(value => value.stage === 'reading')!
    view.unmount()
    mocks.loadState.mockResolvedValue(saved)
    render(<App />)
    expect(await screen.findByRole('group', { name: /^3b[.]/ })).toHaveFocus()
    expect(screen.getAllByRole('group')).toHaveLength(1)
    fireEvent.click(screen.getByLabelText('Unanswered only'))
    answer('3', 'No')
    expect(group('3c')).toHaveFocus()
    expect(screen.queryByRole('group', { name: /^3[ab][.]/ })).not.toBeInTheDocument()
    answer('3c', 'No')
    fireEvent.click(screen.getByRole('button', { name: 'Copy reading' }))
    await waitFor(() => expect(mocks.writeText.mock.calls.at(-1)?.[0]).toMatch(/\[IF NO\].*3c[.]/s))
    expect(mocks.writeText.mock.calls.at(-1)?.[0]).not.toMatch(/3[ab][.]/)
    answer('3', 'Uncertain')
    expect(screen.getByText('3 of 3 answered')).toBeInTheDocument()
    expect(screen.queryByRole('group', { name: /^3[abc][.]/ })).not.toBeInTheDocument()
  })

  it('draws only the tarot positions in a mixed reading and copies both result types', async () => {
    mocks.loadState.mockResolvedValue({ ...state, stage: 'setup', reading: null, spread: null, sourceText: '' })
    render(<App />)
    fireEvent.change(await screen.findByLabelText('Your spread', { exact: false }), { target: { value: '## Tarot Spread — “Tarot”\n1. What now?\n## Yes/No Questions — “Check”\n25. Is it ready?' } })
    expect(screen.getByText('1 card will be drawn')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Shuffle the deck' }))
    const hold = screen.getByRole('button', { name: 'Hold to shuffle; release to stop' })
    fireEvent.keyDown(hold, { key: ' ' })
    fireEvent.keyUp(hold, { key: ' ' })
    fireEvent.click(screen.getByRole('button', { name: 'Draw cards' }))
    const no = await screen.findByRole('radio', { name: 'No' })
    fireEvent.click(no)
    expect(no.closest('label')).toHaveClass('answer-no')
    expect(no.nextElementSibling?.querySelector('[aria-hidden]')).toHaveTextContent('✕')
    await waitFor(() => expect(mocks.saveState).toHaveBeenLastCalledWith(expect.objectContaining({ reading: expect.any(Array), yesNoAnswers: { 1: 'No' } })))
    const saved = mocks.saveState.mock.calls.at(-1)![0] as AppState
    expect(saved.reading).toHaveLength(1)
    expect(saved.deck.nextCardIndex).toBe(2)
    expect(saved.reading![0].position?.question).toBe('What now?')
    fireEvent.click(screen.getByRole('button', { name: 'Copy reading' }))
    await waitFor(() => expect(mocks.writeText.mock.calls.at(-1)?.[0]).toContain('Check\n\n25. Is it ready?\nNo'))
    expect(mocks.writeText.mock.calls.at(-1)?.[0]).toContain('Tarot\n\n1. What now?\nCard ')
  })

  it('automatically detects a plain part heading without a type dropdown', async () => {
    mocks.loadState.mockResolvedValue({ ...state, stage: 'setup', reading: null, sourceText: '' })
    render(<App />)
    fireEvent.change(await screen.findByLabelText('Your spread', { exact: false }), { target: { value: 'Part 2 — Yes/No Questions\n1. Ready?' } })
    expect(screen.queryByRole('combobox', { name: 'Cards to draw' })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Answer questions' }))
    expect(await screen.findByRole('radio', { name: 'Yes' })).toBeInTheDocument()
  })
})

describe('reading depth presets', () => {
  beforeEach(() => mocks.loadState.mockResolvedValue(null))

  it('defaults to 20 and respects pasted question counts', async () => {
    render(<App />)
    expect(await screen.findByRole('combobox', { name: 'Cards to draw' })).toHaveValue('20')
    expect(screen.queryByText(/Prepare your reading/)).not.toBeInTheDocument()
    fireEvent.change(screen.getByRole('combobox', { name: 'Cards to draw' }), { target: { value: '40' } })
    fireEvent.change(screen.getByLabelText(/Your spread/), { target: { value: '1. What matters?' } })
    expect(screen.getByText('1 card will be drawn')).toBeInTheDocument()
    expect(screen.queryByRole('combobox', { name: 'Cards to draw' })).not.toBeInTheDocument()
    fireEvent.change(screen.getByLabelText(/Your spread/), { target: { value: '' } })
    expect(screen.getByRole('combobox', { name: 'Cards to draw' })).toHaveValue('20')
    fireEvent.change(screen.getByRole('combobox', { name: 'Cards to draw' }), { target: { value: '60' } })
    fireEvent.click(screen.getByRole('button', { name: 'Shuffle the deck' }))
    expect(await screen.findByText('60', { selector: '.draw-count-note strong' })).toBeInTheDocument()
  })
})

describe('preset spread readings', () => {
  beforeEach(() => mocks.loadState.mockResolvedValue(null))

  it('converts a personalized preset into an editable manual investigation', async () => {
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Spread Library' }))
    fireEvent.click(screen.getByRole('button', { name: /Celtic Cross/ }))
    fireEvent.change(screen.getByLabelText('Question for Present Situation'), { target: { value: 'Is my project ready?' } })
    fireEvent.click(screen.getByRole('button', { name: /Convert to Yes/ }))
    expect(screen.getByDisplayValue('Is my project ready?')).toBeInTheDocument()
    expect(screen.getByText('0 cards will be drawn')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Answer questions' })).toBeEnabled()
  })

  it('previews and edits without consuming cards, reloads the draft, draws through the existing shuffle, and restores the reading', async () => {
    const view = render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Spread Library' }))
    expect(screen.getByRole('button', { name: /Shuffle the deck/ })).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: /Celtic Cross/ }))
    fireEvent.change(screen.getByLabelText('Question for Present Situation'), { target: { value: 'What surrounds my project?' } })
    await waitFor(() => expect(mocks.saveState).toHaveBeenLastCalledWith(expect.objectContaining({ preparationMode: 'library', spread: expect.objectContaining({ presetId: 'celtic-cross' }) })))
    const draft = mocks.saveState.mock.calls.at(-1)![0] as AppState
    expect(draft.deck.nextCardIndex).toBe(0)
    expect(draft.reading).toBeNull()
    expect(draft.spread!.positions[0].question).toBe('What surrounds my project?')
    view.unmount()
    mocks.loadState.mockResolvedValue(draft)
    const restored = render(<App />)
    expect(await screen.findByLabelText('Question for Present Situation')).toHaveValue('What surrounds my project?')
    fireEvent.click(screen.getByRole('button', { name: 'Begin this spread' }))
    expect(await screen.findByRole('button', { name: 'Draw cards' })).toBeDisabled()
    expect(document.querySelectorAll('.spread-slot')).toHaveLength(10)
    const hold = screen.getByRole('button', { name: 'Hold to shuffle; release to stop' })
    fireEvent.keyDown(hold, { key: ' ' })
    fireEvent.keyUp(hold, { key: ' ' })
    const frozen = [...mocks.saveState.mock.calls].reverse().find(([value]) => (value as AppState).shuffleStatus === 'frozen')![0] as AppState
    expect(frozen.deck.nextCardIndex).toBe(0)
    fireEvent.click(screen.getByRole('button', { name: 'Draw cards' }))
    await screen.findByRole('heading', { name: 'Your reading' })
    const drawn = mocks.saveState.mock.calls.at(-1)![0] as AppState
    expect(drawn.reading).toHaveLength(10)
    expect(drawn.deck.nextCardIndex).toBe(10)
    expect(drawn.reading!.map(entry => entry.card.id)).toEqual(frozen.deck.cards.slice(0,10).map(card => card.id))
    expect(drawn.reading!.map(entry => entry.position?.number)).toEqual([1,2,3,4,5,6,7,8,9,10])
    expect(drawn.reading![0].position?.question).toBe('What surrounds my project?')
    fireEvent.click(screen.getByRole('button', { name: 'Copy reading' }))
    await waitFor(() => expect(mocks.writeText).toHaveBeenCalledWith(expect.stringContaining('Category: Traditional')))
    expect(mocks.writeText.mock.calls.at(-1)![0]).toContain('1. **Present Situation**\n   What surrounds my project?')
    restored.unmount()
    mocks.loadState.mockResolvedValue(drawn)
    render(<App />)
    await screen.findByRole('heading', { name: 'Your reading' })
    expect(screen.getByRole('region', { name: 'Celtic Cross layout' })).toBeInTheDocument()
    expect(screen.getByText('What surrounds my project?', { selector: 'p' })).toBeInTheDocument()
    expect(screen.getByRole('status', { name: '68 cards remain' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Prepare another reading' }))
    expect(screen.getByRole('button', { name: 'Your Reading' })).toHaveAttribute('aria-pressed','true')
    expect(screen.getByRole('status', { name: '68 cards remain' })).toBeInTheDocument()
  })

  it('does not shuffle a preset when there are too few remaining cards', async () => {
    mocks.loadState.mockResolvedValue({ ...state, stage: 'setup', spread: null, reading: null, sourceText: '', deck: { ...state.deck, nextCardIndex: 77 } })
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Spread Library' }))
    fireEvent.click(screen.getByRole('button', { name: /Three-Card Spread/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Begin this spread' }))
    expect(await screen.findByText('3 cards requested. 1 cards remain. Reset the deck before continuing.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Draw cards' })).not.toBeInTheDocument()
  })
})

describe('Midnight Oracle', () => {
  it('draws an Oracle layout, copies it, and preserves each deck across reloads', async () => {
    mocks.loadState.mockResolvedValue({ ...state, stage: 'setup', spread: null, reading: null })
    const app = render(<App />)
    const selector = await screen.findByLabelText('Reading deck')
    expect(selector).toHaveValue('cathedral')
    fireEvent.change(selector, { target: { value: 'midnight' } })
    expect(screen.getByRole('status', { name: '50 cards remain' })).toBeInTheDocument()
    expect(within(screen.getByLabelText('Cards to draw')).getByRole('option', { name: '50' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^60$/ })).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /^Spread Library$/ }))
    const presets = screen.getByLabelText('Choose a reading preset')
    expect(within(presets).getAllByRole('option')).toHaveLength(6)
    fireEvent.change(presets, { target: { value: 'midnight-gothic-mirror' } })
    fireEvent.click(screen.getByRole('button', { name: 'Begin this spread' }))
    const hold = await screen.findByRole('button', { name: 'Hold to shuffle; release to stop' })
    fireEvent.keyDown(hold, { key: ' ' })
    fireEvent.keyUp(hold, { key: ' ' })
    fireEvent.click(screen.getByRole('button', { name: 'Draw cards' }))
    expect(await screen.findByText('Reflection:')).toBeInTheDocument()
    expect(screen.getByRole('status', { name: '47 cards remain' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: /^Arcana$/ })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Copy reading' }))
    expect(mocks.writeText).toHaveBeenCalledWith(expect.stringContaining('Midnight Oracle Spread'))

    const saved = mocks.saveState.mock.lastCall![0] as AppState
    app.unmount()
    mocks.loadState.mockResolvedValue(saved)
    render(<App />)
    expect(await screen.findByText('Reflection:')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Prepare another reading' }))
    const reloaded = screen.getByLabelText('Reading deck')
    expect(reloaded).toHaveValue('midnight')
    fireEvent.change(reloaded, { target: { value: 'cathedral' } })
    expect(screen.getByRole('status', { name: '77 cards remain' })).toBeInTheDocument()
    fireEvent.change(reloaded, { target: { value: 'midnight' } })
    expect(screen.getByRole('status', { name: '47 cards remain' })).toBeInTheDocument()
  })
})

describe('Copy Reading preferences', () => {
  it('saves preferences per deck, restores them on reload, and copies through the clipboard button', async () => {
    const { midnightDeck, getOracleGuide } = await import('./tarot/midnight')
    const first = { ...midnightDeck.cards[0], orientation: 'upright' as const }
    mocks.loadState.mockResolvedValue({
      ...state, deckId: midnightDeck.id, spread: null, reading: [{ card: first }],
      deck: { ...state.deck, cards: [first] },
      readingExportPreferences: { cathedral: { meaningMode: 'names', includeReflections: false, includeGuidance: false } },
    })
    const firstRender = render(<App />)
    fireEvent.click(await screen.findByText('Copy reading options'))
    expect(screen.getByLabelText('Card meanings')).toHaveValue('applicable')
    expect(screen.getByLabelText('Include reflection questions')).not.toBeChecked()
    expect(screen.getByLabelText('Include spread interpretation guidance')).toBeChecked()
    fireEvent.change(screen.getByLabelText('Card meanings'), { target: { value: 'both' } })
    fireEvent.click(screen.getByLabelText('Include reflection questions'))
    fireEvent.click(screen.getByLabelText('Include spread interpretation guidance'))
    const expected = {
      cathedral: { meaningMode: 'names', includeReflections: false, includeGuidance: false },
      midnight: { meaningMode: 'both', includeReflections: true, includeGuidance: false },
    }
    await waitFor(() => expect(mocks.saveState).toHaveBeenLastCalledWith(expect.objectContaining({ readingExportPreferences: expected })))
    const saved = mocks.saveState.mock.lastCall![0]
    firstRender.unmount()
    mocks.loadState.mockResolvedValue(saved)

    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Copy reading' }))
    await waitFor(() => expect(mocks.writeText).toHaveBeenCalledWith(expect.stringContaining(getOracleGuide(first.id)!.reversed)))
    expect(mocks.writeText.mock.lastCall![0]).toContain(getOracleGuide(first.id)!.reflection)
  })
})

describe('Private Guidebook', () => {
  it('imports text, restores it on reload, rejects bad replacements, replaces and removes it', async () => {
    const { midnightDeck, getOracleGuide } = await import('./tarot/midnight')
    const { oracleSpreadLibrary } = await import('./tarot/spreads')
    const first = { ...midnightDeck.cards[0], orientation: 'reversed' as const }
    const active = { ...state, deckId: midnightDeck.id, spread: null, reading: [{ card: first }],
      deck: { ...state.deck, cards: midnightDeck.cards.map(card => ({ ...card, orientation: 'reversed' as const })) } }
    const guideText = (version: string) => [
      ...midnightDeck.cards.map((card, i) => `${i + 1}. ${card.name}\nUpright: ${version} upright ${i}\nReversed: ${version} reversed ${i}\nReflection: ${version} reflection ${i}`),
      'CARD SPREADS:',
      ...oracleSpreadLibrary.map(spread => `${spread.title}:\n${version} synthetic spread text.`),
    ].join('\n\n')
    const select = (label: string, content: string) => {
      const file = new File([content], 'synthetic-guide.txt', { type: 'text/plain' })
      Object.defineProperty(file, 'text', { value: async () => content })
      fireEvent.change(screen.getByLabelText(label), { target: { files: [file] } })
    }

    mocks.loadState.mockResolvedValue(active)
    const firstRender = render(<App />)
    fireEvent.click(await screen.findByText('Copy reading options'))
    expect(screen.getByText(/Public summarized meanings active/)).toBeInTheDocument()
    const fetches = vi.mocked(fetch).mock.calls.length
    select('Import private guidebook', guideText('First fixture'))
    expect(await screen.findByText(/Original guidebook meanings active · 50 cards and 5 spreads/)).toBeInTheDocument()
    expect(screen.getByText('First fixture reversed 0')).toBeInTheDocument()
    expect(screen.getByText('First fixture reflection 0')).toBeInTheDocument()
    expect(fetch).toHaveBeenCalledTimes(fetches)
    await waitFor(() => expect(mocks.saveState).toHaveBeenLastCalledWith(expect.objectContaining({
      midnightGuidebook: expect.objectContaining({ cards: expect.any(Object), spreads: expect.any(Object) }),
    })))
    const saved = mocks.saveState.mock.lastCall![0]
    firstRender.unmount()

    mocks.loadState.mockResolvedValue(saved)
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Copy reading' }))
    await waitFor(() => expect(mocks.writeText).toHaveBeenCalledWith(expect.stringContaining('First fixture reversed 0')))
    expect(mocks.writeText.mock.lastCall![0]).not.toContain('First fixture reflection 0')
    fireEvent.click(screen.getByText('Copy reading options'))
    select('Replace imported guidebook', 'not a reference')
    expect(await screen.findByText(/No guidebook was changed/)).toBeInTheDocument()
    expect(screen.getByText('First fixture reversed 0')).toBeInTheDocument()

    select('Replace imported guidebook', guideText('Second fixture'))
    expect(await screen.findByText('Second fixture reversed 0')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Remove imported guidebook' }))
    expect(await screen.findByText(/Public summarized meanings active/)).toBeInTheDocument()
    expect(screen.getByText(getOracleGuide(first.id)!.reversed)).toBeInTheDocument()
    await waitFor(() => expect(mocks.saveState).toHaveBeenLastCalledWith(expect.objectContaining({ midnightGuidebook: undefined })))
  })
})
