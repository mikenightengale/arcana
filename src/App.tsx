import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { NotificationToast, type ToastMessage, type ToastVariant } from './NotificationToast'
import { loadState, saveState } from './persistence/db'
import { recordReading, readingStatistics } from './tarot/statistics'
import { defaultReadingExportPreferences, formatReading } from './tarot/formatter'
import { mapReading } from './tarot/mapping'
import { DeckGallery } from './tarot/DeckGallery'
import { parseSpread, reviewNumbering } from './tarot/parser'
import { createReadyDeck, cycleTopCardToBottom, drawCards, remainingCards, shuffleDeck } from './tarot/shuffle'
import type { AppState, DeckManifest, ReadingExportPreferences, YesNoAnswer } from './types/tarot'
import { OracleGallery } from './tarot/OracleGallery'
import { midnightDeck } from './tarot/midnight'
import { parsePrivateGuidebook } from './tarot/privateGuidebook'
import { SpreadLibrary } from './tarot/SpreadLibrary'
import { SpreadLayout } from './tarot/SpreadLayout'
import './spreads.css'
import { ReadingView } from './ReadingView'
import { appPath, assetPath, canonicalGalleryPath, galleryPath, isGalleryPath } from './paths'

function App() {
  const [state, setState] = useState<AppState | null>(null)
  const [manifests, setManifests] = useState<DeckManifest[]>([])
  const [error, setError] = useState('')
  const [toast, setToast] = useState<ToastMessage | null>(null)
  const [showPreview, setShowPreview] = useState(false)
  const [showShuffleHelp, setShowShuffleHelp] = useState(false)
  const [updateReady, setUpdateReady] = useState(false)
  const stateRef = useRef<AppState | null>(null)
  const shuffleHelpRef = useRef<HTMLDivElement>(null)
  const holding = useRef(false)
  const shuffleTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const frozenWrite = useRef<Promise<void>>(Promise.resolve())
  const shuffleMotion = useRef(0)
  const activePointer = useRef<number | null>(null)
  const activeKey = useRef<string | null>(null)
  const dealing = useRef(false)
  const copyDialog = useRef<HTMLDialogElement>(null)
  const toastId = useRef(0)
  const notify = useCallback((variant: ToastVariant, message: string) => {
    setToast({ id: ++toastId.current, variant, message })
  }, [])
  const dismissToast = useCallback(() => setToast(null), [])
  const { updateServiceWorker } = useRegisterSW({
    onNeedRefresh() { setUpdateReady(true) },
  })

  useEffect(() => {
    const currentUrl = new URL(window.location.href)
    const canonicalPath = canonicalGalleryPath(currentUrl.pathname)
    if (canonicalPath !== currentUrl.pathname) {
      currentUrl.pathname = canonicalPath
      window.history.replaceState(window.history.state, '', currentUrl)
    }
  }, [])

  useEffect(() => {
    let alive = true
    Promise.all([
      fetch(appPath('decks/cathedral/deck.json')).then((response) => {
        if (!response.ok) throw new Error('The Crystal Geometry deck manifest could not be loaded.')
        return response.json() as Promise<DeckManifest>
      }),
      loadState(),
    ]).then(([cathedral, saved]) => {
      if (!alive) return
      if (cathedral.id !== 'cathedral' || cathedral.cards.length !== 78 || new Set(cathedral.cards.map((card) => card.id)).size !== 78) {
        throw new Error('The Crystal Geometry deck must contain exactly 78 unique cards.')
      }
      setManifests([{ ...cathedral, name: 'Crystal Geometry' }, midnightDeck])
      const activeDeck = saved?.deckId === midnightDeck.id ? midnightDeck : cathedral
      const canonicalCards = new Map(activeDeck.cards.map((card) => [card.id, card]))
      const hydrate = <T extends { id: string; orientation: 'upright' | 'reversed' }>(card: T) => ({ ...card, ...(canonicalCards.get(card.id) ?? {}), orientation: card.orientation })
      const migrated = saved ? {
        ...saved,
        spread: saved.spread ?? (saved.sourceText
          ? parseSpread(saved.sourceText, saved.questionType ?? 'tarot', saved.questionType == null)
          : null),
        session: saved.retainStatistics ? saved.session : undefined,
        deckId: activeDeck.id,
        deck: { ...saved.deck, cards: saved.deck.cards.map(hydrate) },
        reading: saved.reading?.map((entry) => ({ ...entry, card: hydrate(entry.card) })) ?? null,
        // A hold cannot resume after reload. Preserve the last mutation and
        // recover into a settled, drawable state.
        shuffleStatus: saved.stage === 'shuffling'
          ? (saved.shuffleStatus === 'holding' || !saved.shuffleStatus ? 'frozen' as const : saved.shuffleStatus)
          : saved.shuffleStatus,
      } : null
      const initialState = migrated ?? {
        stage: 'setup' as const, deckId: 'cathedral', deck: createReadyDeck(cathedral.cards), spread: null,
        reading: null, yesNoAnswers: {}, drawCount: 20, sourceText: '',
      }
      stateRef.current = initialState
      setState(initialState)
    }).catch((reason: unknown) => {
      if (alive) setError(reason instanceof Error ? reason.message : 'Arcana could not start.')
    })
    return () => { alive = false }
  }, [])

  const manifest = manifests.find((deck) => deck.id === state?.deckId) ?? manifests.find((deck) => deck.id === 'cathedral') ?? null

  useEffect(() => {
    if (state) void saveState(state).catch(() => notify('error', 'Your latest changes could not be saved in this browser.'))
  }, [state])

  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') releaseShuffle()
    }
    const onWindowPointerEnd = (event: PointerEvent) => {
      if (activePointer.current === event.pointerId) releaseShuffle()
    }
    window.addEventListener('blur', releaseShuffle)
    window.addEventListener('pointerup', onWindowPointerEnd)
    window.addEventListener('pointercancel', onWindowPointerEnd)
    document.addEventListener('visibilitychange', onVisibilityChange)
    return () => {
      window.removeEventListener('blur', releaseShuffle)
      window.removeEventListener('pointerup', onWindowPointerEnd)
      window.removeEventListener('pointercancel', onWindowPointerEnd)
      document.removeEventListener('visibilitychange', onVisibilityChange)
      holding.current = false
      if (shuffleTimer.current) clearTimeout(shuffleTimer.current)
    }
  }, [])

  useEffect(() => {
    if (state?.stage !== 'shuffling') {
      setShowShuffleHelp(false)
      return
    }
    if (!showShuffleHelp) return

    const onPointerDown = (event: PointerEvent) => {
      if (!shuffleHelpRef.current?.contains(event.target as Node)) setShowShuffleHelp(false)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setShowShuffleHelp(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [showShuffleHelp, state?.stage])

  const exportPreferences = manifest ? state?.readingExportPreferences?.[manifest.id] ?? defaultReadingExportPreferences(manifest.id) : undefined
  const parsed = state?.spread
  const review = useMemo(() => parsed && !parsed.presetId ? reviewNumbering(parsed) : null, [parsed])
  const count = parsed ? parsed.positions.filter((position) => position.type !== 'yes-no').length : (state?.drawCount ?? 20)
  const deckSize = manifest?.cards.length ?? 78
  const remaining = state ? remainingCards(state.deck) : deckSize
  const deckStatus = remaining <= 13 ? 'critical' : remaining <= 26 ? 'low' : 'normal'

  function update(patch: Partial<AppState>) {
    const current = stateRef.current
    if (!current) return
    const next = { ...current, ...patch }
    stateRef.current = next
    setState(next)
    setToast(null)
  }

  function selectDeck(id: string) {
    const current = stateRef.current
    const next = manifests.find(deck => deck.id === id)
    if (!current || current.stage !== 'setup' || !manifest || !next || next.id === manifest.id) return
    const incoming = current.inactiveDecks?.[id]
    const inactiveDecks = { ...current.inactiveDecks, [manifest.id]: { deck: current.deck, session: current.session } }
    delete inactiveDecks[id]
    update({
      deckId: id, deck: incoming?.deck ?? createReadyDeck(next.cards),
      session: current.retainStatistics ? incoming?.session : undefined, inactiveDecks,
      spread: current.spread?.presetId ? null : current.spread,
      drawCount: current.spread?.presetId ? 20 : Math.min(current.drawCount, next.cards.length),
    })
  }

  function onSpreadChange(sourceText: string) {
    const current = stateRef.current
    if (!current) return
    const spread = sourceText.trim() ? parseSpread(sourceText, current.questionType ?? 'tarot', current.questionType == null) : null
    update({ sourceText, spread, preparationMode: 'custom', drawCount: spread ? spread.positions.filter(position => position.type !== 'yes-no').length : 20 })
  }

  function onQuestionTypeChange(questionType?: 'tarot' | 'yes-no') {
    const current = stateRef.current
    if (!current || current.questionType === questionType) return
    const spread = parseSpread(current.sourceText, questionType ?? 'tarot', questionType == null)
    // Changing mode must keep any edits made in the review.
    spread?.positions.forEach((position, index) => {
      position.question = current.spread?.positions[index]?.question ?? position.question
    })
    update({ questionType, spread, drawCount: spread ? spread.positions.filter(position => position.type !== 'yes-no').length : current.drawCount })
  }

  function convertToInvestigation() {
    if (!parsed) return
    if (parsed.presetId) {
      const lines = parsed.positions.map(p => `${p.number}. **${p.title}**: ${p.question.replace(/\s*\n\s*/g, ' ')}`)
      const sourceText = [`# ${parsed.title}`, ...lines].join('\n')
      const spread = {
        title: parsed.title,
        positions: parsed.positions.map(({ number, title, question }) => ({ number, title, question, type: 'yes-no' as const })),
      }
      update({ preparationMode: 'custom', sourceText, spread, questionType: 'yes-no', drawCount: 0 })
    } else {
      onQuestionTypeChange('yes-no')
    }
    setShowPreview(true)
  }

  function editQuestion(index: number, question: string) {
    if (!parsed) return
    const positions = parsed.positions.map((position, i) => i === index ? { ...position, question } : position)
    update({ spread: { ...parsed, positions } })
  }

  function beginShuffle() {
    const current = stateRef.current
    if (!current) return
    if (!parsed && current.sourceText.trim()) {
      notify('warning', 'We couldn’t find numbered or bulleted questions. Check the spread format or clear it to draw without a spread.')
      return
    }
    if (parsed?.positions.some(p => !p.question.trim())) {
      notify('warning', 'Enter a question for every position before beginning.')
      return
    }
    if (parsed && count === 0) {
      update({ spread: parsed, stage: 'reading', reading: [], yesNoAnswers: {}, drawCount: 0 })
      return
    }
    if (!Number.isInteger(count) || count < 1 || count > deckSize) {
      notify('warning', `Choose a number of cards from 1 to ${deckSize}.`)
      return
    }
    if (count > remaining) {
      notify('warning', `${count} cards requested. ${remaining} cards remain. Reset the deck before continuing.`)
      return
    }
    update({ deck: shuffleDeck(current.deck), spread: parsed, stage: 'shuffling', shuffleStatus: remaining === 1 ? 'frozen' : 'ready', reading: null, yesNoAnswers: {}, drawCount: count })
  }

  function applyShuffleStep() {
    if (!holding.current) return
    const current = stateRef.current
    if (!current || current.stage !== 'shuffling') return
    const next: AppState = { ...current, deck: cycleTopCardToBottom(current.deck), shuffleStatus: 'holding' }
    stateRef.current = next
    setState(next)
    shuffleMotion.current += 1
    if (shuffleMotion.current % 3 === 0 && typeof navigator.vibrate === 'function') navigator.vibrate(8)
    if (remainingCards(next.deck) > 1) {
      shuffleTimer.current = setTimeout(applyShuffleStep, 300 + Math.floor(Math.random() * 61))
    } else {
      releaseShuffle()
    }
  }

  function startShuffle() {
    const current = stateRef.current
    if (!current || current.stage !== 'shuffling' || holding.current || remainingCards(current.deck) < 2) return
    holding.current = true
    update({ shuffleStatus: 'holding' })
    applyShuffleStep()
  }

  function onShufflePointerDown(event: React.PointerEvent<HTMLButtonElement>) {
    if (event.button !== 0 || (activePointer.current !== null)) return
    event.preventDefault()
    activePointer.current = event.pointerId
    try { event.currentTarget.setPointerCapture(event.pointerId) } catch { /* Pointer capture is unavailable in some test browsers. */ }
    startShuffle()
  }

  function onShufflePointerUp(event: React.PointerEvent<HTMLButtonElement>) {
    if (activePointer.current !== event.pointerId) return
    event.preventDefault()
    releaseShuffle()
  }

  function onShufflePointerCancel() {
    releaseShuffle()
  }

  function onShuffleKeyDown(event: React.KeyboardEvent<HTMLButtonElement>) {
    if (event.key !== ' ' && event.key !== 'Enter') return
    event.preventDefault()
    if (event.repeat || activeKey.current) return
    activeKey.current = event.key
    startShuffle()
  }

  function onShuffleKeyUp(event: React.KeyboardEvent<HTMLButtonElement>) {
    if (event.key !== activeKey.current) return
    event.preventDefault()
    releaseShuffle()
  }

  function releaseShuffle() {
    if (!holding.current) return
    holding.current = false
    activePointer.current = null
    activeKey.current = null
    if (shuffleTimer.current) {
      clearTimeout(shuffleTimer.current)
      shuffleTimer.current = null
    }
    if (typeof navigator.vibrate === 'function') navigator.vibrate(0)
    const current = stateRef.current
    if (!current || current.stage !== 'shuffling') return
    const frozen: AppState = { ...current, shuffleStatus: 'frozen' }
    stateRef.current = frozen
    setState(frozen)
    frozenWrite.current = saveState(frozen).catch(() => notify('error', 'The settled deck could not be saved in this browser.'))
  }

  async function deal() {
    const current = stateRef.current
    if (!current || current.stage !== 'shuffling' || current.shuffleStatus !== 'frozen' || holding.current || dealing.current) return
    dealing.current = true
    try {
      await frozenWrite.current
      // Saving the frozen deck can outlive the shuffle screen. Do not let a
      // draw that was started there overwrite a newer reset or navigation.
      if (stateRef.current !== current) return
      const result = drawCards(current.deck, count)
      const reading = mapReading(result.cards, parsed ?? current.spread)
      const nextState: AppState = {
        ...current,
        session: current.retainStatistics ? recordReading(current.session, reading) : undefined,
        deck: result.deck,
        spread: parsed ?? current.spread,
        reading,
        stage: 'reading',
        shuffleStatus: undefined,
        drawCount: count,
      }
      // Save the immutable draw before starting its visual presentation.
      await saveState(nextState)
      if (stateRef.current !== current) return
      setToast(null)
      stateRef.current = nextState
      setState(nextState)
    } catch (reason) {
      notify('error', reason instanceof Error ? reason.message : 'The cards could not be drawn or saved.')
    } finally {
      dealing.current = false
    }
  }

  function newReading() {
    if (!state) return
    update({ stage: 'setup', preparationMode: 'custom', questionType: undefined, shuffleStatus: undefined, spread: null, reading: null, yesNoAnswers: {}, sourceText: '', drawCount: 20 })
  }

  function resetDeck() {
    if (!state || !manifest) return
    releaseShuffle()
    update({ deck: createReadyDeck(manifest.cards), stage: 'setup', preparationMode: 'custom', questionType: undefined, shuffleStatus: undefined, spread: null, reading: null, yesNoAnswers: {}, drawCount: 20, sourceText: '' })
  }

  function setReadingExportPreferences(deckId: string, options: ReadingExportPreferences) {
    update({ readingExportPreferences: { ...stateRef.current?.readingExportPreferences, [deckId]: options } })
  }

  async function importPrivateGuidebook(file: File) {
    try {
      if (file.size > 1024 * 1024) throw new Error('Choose a plain-text guidebook under 1 MiB.')
      const guidebook = parsePrivateGuidebook(await file.text())
      update({ midnightGuidebook: guidebook })
      notify('success', 'Private Midnight Oracle guidebook imported.')
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : 'The reference file could not be read.'
      notify('error', `${message} No guidebook was changed.`)
    }
  }

  async function copyText(text: string, label: string) {
    if (!state?.reading) return
    try {
      await navigator.clipboard.writeText(text)
      notify('success', `${label} copied to clipboard.`)
    } catch {
      const area = copyDialog.current?.querySelector('textarea')
      if (area) area.value = text
      copyDialog.current?.showModal?.()
      area?.select()
      notify('error', 'Clipboard access was unavailable. Select and copy the reading text instead.')
    }
  }

  if (error && !state) return <main className="boot-error"><h1>Arcana</h1><p>{error}</p></main>
  if (!state || !manifest) return <main className="loading"><span className="loading-sigil" aria-hidden="true">✳</span><p>Opening the table</p></main>

  const cardBackUrl = assetPath(`decks/${manifest.id}/${manifest.cardBack}`)

  if (canonicalGalleryPath(window.location.pathname) === galleryPath('midnight')) return <OracleGallery />
  if (isGalleryPath(window.location.pathname)) {
    const galleryManifest = manifests.find(deck => deck.id === 'cathedral')!
    const galleryBackUrl = assetPath(`decks/${galleryManifest.id}/${galleryManifest.cardBack}`)
    return <DeckGallery deckId={galleryManifest.id} deckName="Crystal Geometry" cards={galleryManifest.cards} cardBackUrl={galleryBackUrl} onReturn={() => { window.location.href = appPath() }} />
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#top" aria-label="Arcana home">
          <img className="brand-logo" src={assetPath('icons/arcana.svg')} alt="" />
          <span><strong>Arcana</strong></span>
        </a>
        <nav className="steps" aria-label="Reading steps">
          <span className={state.stage === 'setup' ? 'step active' : 'step'}><i>01</i> Prepare</span>
          <span className="step-rule" />
          <span className={state.stage === 'shuffling' ? 'step active' : 'step'}><i>02</i> Shuffle</span>
          <span className="step-rule" />
          <span className={state.stage === 'reading' ? 'step active' : 'step'}><i>03</i> Reading</span>
        </nav>
        <div className={`deck-status deck-status-${deckStatus}`} role="status" aria-label={`${remaining} ${remaining === 1 ? 'card remains' : 'cards remain'}${deckStatus === 'critical' ? ', very low' : deckStatus === 'low' ? ', running low' : ''}`}>
          <span className="status-dot" aria-hidden="true" />
          {remaining} <span>{remaining === 1 ? 'card remains' : 'cards remain'}</span>
        </div>
      </header>

      <main id="top" className={`main-content stage-${state.stage}`}>
        {state.stage === 'setup' && <section className="setup-view" aria-label="Reading setup">
          <div className="cover">
            <img src={assetPath('icons/table.svg')} width="500" height="360" alt="" />
            <h1>New <em>reading</em></h1>
            <a href={galleryPath(manifest.id === midnightDeck.id ? 'midnight' : 'crystal')} aria-label="Explore deck images">{manifest.name} <span aria-hidden="true">↗</span></a>
          </div>
          <div className="console">
          <div className="type-row">
            <label htmlFor="reading-deck">Reading deck</label>
            <select id="reading-deck" value={manifest.id} onChange={event => selectDeck(event.target.value)}>
              {manifests.map(deck => <option key={deck.id} value={deck.id}>{deck.name} · {deck.cards.length} cards</option>)}
            </select>
          </div>
          <div className="preparation-modes" role="group" aria-label="Choose a spread">
            {([['custom', 'Your Reading'], ['library', 'Spread Library']] as const).map(([mode, label]) => <button type="button" key={mode} aria-pressed={(state.preparationMode === 'library' ? 'library' : 'custom') === mode} onClick={() => { if ((state.preparationMode === 'library' ? 'library' : 'custom') !== mode) update({ preparationMode: mode, questionType: undefined, spread: null, sourceText: '', drawCount: 20 }) }}>{label}</button>)}
          </div>
          {state.preparationMode === 'library' && <SpreadLibrary key={manifest.id} oracle={manifest.id === midnightDeck.id} spread={state.spread} onSelect={spread => update({ spread, sourceText: '', drawCount: spread.positions.length })} onBegin={beginShuffle} cardBackUrl={cardBackUrl} />}
          {state.preparationMode !== 'library' && <>
              <div className="spread-heading">
                <label htmlFor="spread-input">Your spread <small>Optional</small></label>
                {state.sourceText.length > 0 && <button type="button" className="text-button clear-spread" onClick={() => { onSpreadChange(''); document.getElementById('spread-input')?.focus() }}>Clear</button>}
              </div>
              <textarea id="spread-input" value={state.sourceText} onChange={(event) => onSpreadChange(event.target.value)} placeholder="Paste numbered or bulleted questions from ChatGPT here…" spellCheck={false} />
              <div className="type-row">
                <label htmlFor="mode">Question type</label>
                <select id="mode" value={state.questionType ?? 'auto'} onChange={event => onQuestionTypeChange(event.target.value === 'auto' ? undefined : event.target.value as 'tarot' | 'yes-no')}>
                  <option value="auto">Auto-detect</option>
                  <option value="tarot">{manifest.id === midnightDeck.id ? 'Oracle cards' : 'Tarot'}</option>
                  <option value="yes-no">Yes / No</option>
                </select>
              </div>
              {state.sourceText.trim() && <div className={`parse-status ${parsed ? 'valid' : 'invalid'}`} role="status">
                <span aria-hidden="true">{parsed ? '✓' : '!'}</span>
                {parsed ? `${parsed.positions.length} ${parsed.positions.length === 1 ? 'question' : 'questions'} detected` : 'No numbered or bulleted questions detected yet'}
              </div>}
              {review && <div className="import-summary" role="status">
                {review.count > 1 && <div>{review.count} spreads detected · All included</div>}
                {review.warnings.map(message => <div className="number-warning" key={message}>{message}</div>)}
              </div>}
              {parsed && <div className="preview-wrap">
                <button className="text-button preview-toggle" onClick={() => setShowPreview((value) => !value)} aria-expanded={showPreview}>Spread preview · Edit questions <span>{showPreview ? '−' : '+'}</span></button>
                {showPreview && <>
                <p className="edit-hint">{state.questionType === 'yes-no' && 'Reword open questions for a Yes/No answer. '}Changing the original paste resets edits.</p>
                {parsed.title && <h3>{parsed.title}</h3>}
                <ol className="spread-preview">{parsed.positions.map((position, index) => <li key={`${position.sectionTitle ?? parsed.title ?? 'spread'}-${position.number}-${index}`}>
                  {position.sectionTitle && (index === 0 || parsed.positions[index - 1]?.sectionTitle !== position.sectionTitle) && <h3>{position.sectionTitle}</h3>}
                  <label htmlFor={`question-${index}`}><strong>{position.numberLabel ?? position.number}. {position.title || 'Question'}</strong> {position.type === 'yes-no' && <small className="question-type-badge">Yes / No</small>}{position.condition && <small> If {position.condition.answer}</small>}</label>
                  <textarea id={`question-${index}`} rows={2} required value={position.question} onChange={event => editQuestion(index, event.target.value)} />
                </li>)}</ol></>}
              </div>}
          </>}
          {parsed && count > 0 && <button type="button" className="text-button convert-mode" onClick={convertToInvestigation}>Convert to Yes/No investigation</button>}
          <div className="counts">
            {parsed ? <strong>{count} card{count === 1 ? '' : 's'} will be drawn</strong> : state.preparationMode !== 'library' && <>
              <label htmlFor="quantity">Cards to draw</label>
              <p>Leave the spread empty for a blank draw.</p>
              <div className="choices">
                {[10, 20, 40, 60].filter(n => n <= deckSize).map(n => <button key={n} aria-pressed={count === n} onClick={() => update({ drawCount: n })}>{n}</button>)}
                <select id="quantity" value={count} onChange={event => update({ drawCount: Number(event.target.value) })}>
                  {Array.from({ length: deckSize }, (_, i) => <option key={i} value={i+1}>{i+1}</option>)}
                </select>
              </div>
            </>}
          </div>
          <div className="setup-actions">
            <button className="primary-button shuffle-start-button" onClick={beginShuffle} disabled={state.preparationMode === 'library' && (!state.spread?.presetId || state.spread.positions.some(p => !p.question.trim()))}>
              <span>{parsed && count === 0 ? 'Answer questions' : 'Shuffle the deck'}</span><svg className="shuffle-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="M2 6h2.5c2 0 3.2.9 4.3 2.5l6.4 9c1.1 1.6 2.4 2.5 4.3 2.5H22"/><path d="m18 14 4 4-4 4"/><path d="M2 18h2.5c2 0 3.2-.9 4.3-2.5l6.4-9C16.3 4.9 17.6 4 19.5 4H22"/><path d="m18 2 4 4-4 4"/></svg>
            </button>
            {remaining < deckSize && <button className="text-button reset-setup" onClick={() => update({ deck: createReadyDeck(manifest.cards) })}>Reset the Deck</button>}
          </div>
          <label className="session-control">
            <input type="checkbox" checked={state.retainStatistics ?? false}
              onChange={event => update({ retainStatistics: event.target.checked, session: undefined, inactiveDecks: Object.fromEntries(Object.entries(state.inactiveDecks ?? {}).map(([id, { deck }]) => [id, { deck }])) })} />
            Retain statistics across readings
          </label>
          <p className="privacy-note"><span aria-hidden="true">◈</span> Your cards and readings stay on this device.</p>
          </div>
        </section>}

        {state.stage === 'shuffling' && <section className="shuffle-view" aria-labelledby="screen-title">
          <div className="eyebrow"><span /> THE TABLE IS SET <span /></div>
          <h1 id="screen-title">Set the <em>deck</em>{state.spread?.title && <> for <span className="shuffle-spread-title">{state.spread.title}</span></>}</h1>
          <div className="shuffle-guidance" ref={shuffleHelpRef}>
            <div className="shuffle-instructions">
              <p className="ceremony-line">Hold while the cards move.<br />Release when the moment feels right.</p>
              <button
                type="button"
                className="shuffle-help-toggle"
                aria-label="How shuffling works"
                aria-expanded={showShuffleHelp}
                aria-controls="shuffle-help-popover"
                onClick={() => setShowShuffleHelp((open) => !open)}
              >?</button>
            </div>
            <div id="shuffle-help-popover" className="shuffle-help-popover" role="region" aria-label="How shuffling works" hidden={!showShuffleHelp}>
              <p>Choosing “Shuffle the deck” randomizes the order and orientation of every undrawn card before you reach this page.</p>
              <p>Hold to cycle the top card to the bottom, one card at a time every 300–360 ms. Release to set the deck, then choose Draw Cards to reveal your reading.</p>
            </div>
          </div>
          <div className={`shuffle-table ${state.shuffleStatus === 'holding' ? 'is-shuffling' : ''} ${state.shuffleStatus === 'frozen' ? 'is-frozen' : ''}`} aria-hidden="true">
            <span className="shuffle-orbit orbit-one" /><span className="shuffle-orbit orbit-two" />
            <div className="shuffle-stack"><img src={cardBackUrl} alt="" /><img src={cardBackUrl} alt="" /><img src={cardBackUrl} alt="" /></div>
            <span className="shuffle-spark spark-a">✧</span><span className="shuffle-spark spark-b">·</span><span className="shuffle-spark spark-c">✦</span>
          </div>
          <p className="shuffle-status" role="status" aria-live="polite">
            {state.shuffleStatus === 'holding' ? 'The cards are moving.' : state.shuffleStatus === 'frozen' ? 'The deck is set.' : 'Ready when you are.'}
          </p>
          <button
            className={`primary-button hold-shuffle-button ${state.shuffleStatus === 'holding' ? 'is-held' : ''}`}
            type="button"
            aria-label="Hold to shuffle; release to stop"
            aria-pressed={state.shuffleStatus === 'holding'}
            onPointerDown={onShufflePointerDown}
            onPointerUp={onShufflePointerUp}
            onPointerCancel={onShufflePointerCancel}
            onLostPointerCapture={onShufflePointerCancel}
            onKeyDown={onShuffleKeyDown}
            onKeyUp={onShuffleKeyUp}
          >
            <span>{state.shuffleStatus === 'holding' ? 'Release to stop' : 'Hold to shuffle'}</span><svg className="shuffle-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="M2 6h2.5c2 0 3.2.9 4.3 2.5l6.4 9c1.1 1.6 2.4 2.5 4.3 2.5H22"/><path d="m18 14 4 4-4 4"/><path d="M2 18h2.5c2 0 3.2-.9 4.3-2.5l6.4-9C16.3 4.9 17.6 4 19.5 4H22"/><path d="m18 2 4 4-4 4"/></svg>
          </button>
          <p className="draw-count-note">A reading of <strong>{count}</strong> {count === 1 ? 'card' : 'cards'}</p>
          <button className="primary-button draw-button" onClick={deal} disabled={state.shuffleStatus !== 'frozen' || holding.current}><span>Draw cards</span><svg className="draw-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><rect x="3" y="3" width="12" height="17" rx="1.5"/><path d="M7 7h4M18 8v12m-4-4 4 4 4-4"/></svg></button>
          {state.shuffleStatus === 'frozen' && <button className="text-button return-button" onClick={() => update({ shuffleStatus: 'ready' })}>Shuffle again</button>}
          {state.spread?.presetId && <SpreadLayout spread={state.spread} cardBackUrl={cardBackUrl} />}
          <button className="text-button return-button" onClick={() => { releaseShuffle(); update({ stage: 'setup', shuffleStatus: undefined }) }}>Return to preparation</button>
        </section>}

        {state.stage === 'reading' && state.reading && <ReadingView reading={state.reading} spread={state.spread} answers={state.yesNoAnswers} onAnswer={(index: number, answer: YesNoAnswer) => update({ yesNoAnswers: { ...stateRef.current?.yesNoAnswers, [index]: answer } })} onCopy={() => copyText(formatReading(state.reading!, state.spread, state.yesNoAnswers, exportPreferences, state.midnightGuidebook), 'Reading')}
          exportPreferences={exportPreferences} onExportPreferences={options => setReadingExportPreferences(manifest.id, options)}
          supportsReflections={manifest.id === midnightDeck.id}
          guidebook={state.midnightGuidebook}
          onImportGuidebook={manifest.id === midnightDeck.id ? importPrivateGuidebook : undefined}
          onRemoveGuidebook={() => update({ midnightGuidebook: undefined })}
          statistics={state.reading.length ? readingStatistics(state.reading, state.session, new Map(manifest.cards.map(card => [card.id, card.name]))) : undefined}
          onCopyStatistics={text => copyText(text, 'Statistics')} onNew={newReading} onReset={remaining < deckSize ? resetDeck : undefined} />}
      </main>
      {state.reading && <dialog ref={copyDialog} aria-label="Copy manually">
        <textarea readOnly aria-label="Reading text" onFocus={event => event.target.select()} />
        <button className="secondary-button" onClick={() => copyDialog.current?.close()}>Close</button>
      </dialog>}
      {toast && <NotificationToast key={toast.id} toast={toast} onDismiss={dismissToast} />}
      {updateReady && <div className="update-toast" role="status"><span>A new version of Arcana is available.</span><button onClick={() => updateServiceWorker(true)}>Update</button><button className="dismiss" aria-label="Dismiss update notice" onClick={() => setUpdateReady(false)}>×</button></div>}
    </div>
  )
}

export default App
