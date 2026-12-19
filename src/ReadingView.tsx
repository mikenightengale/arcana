import { OracleFace, OracleMeaning } from './tarot/OracleCard'
import { ManualQuestion } from './components/ManualQuestion'
import type { readingStatistics } from './tarot/statistics'
import { Fragment, memo, useLayoutEffect, useEffect, useRef, useState, type CSSProperties } from 'react'
import { assetPath } from './paths'
import { readingEntries } from './tarot/mapping'
import { SpreadLayout } from './tarot/SpreadLayout'
import { CrystalCard } from './tarot/CrystalCard'
import { getCardMeaning } from './tarot/meanings'
import type { MidnightGuidebook, ReadingExportPreferences, ReadingMeaningMode, ReadingPosition, TarotSpread, YesNoAnswer, YesNoAnswers } from './types/tarot'

// Native lazy decoding avoids constructing SVG scenes during mobile scrolling.
const mobileQuery = '(max-width: 820px), (pointer: coarse)'

function useMobileArt() {
  const [mobile, setMobile] = useState(() => window.matchMedia?.(mobileQuery).matches ?? false)
  useEffect(() => {
    const media = window.matchMedia?.(mobileQuery)
    if (!media) return
    const sync = () => setMobile(media.matches)
    sync()
    media.addEventListener('change', sync)
    return () => media.removeEventListener('change', sync)
  }, [])
  return mobile
}

function MobileArt({ card }: { card: ReadingPosition['card'] }) {
  const [failed, setFailed] = useState(false)
  const reversed = card.orientation === 'reversed'
  return <div className="card-art-wrap">
    {failed ? <CrystalCard card={card} reversed={reversed} animations={false} /> :
      <img className={reversed ? 'card-art reversed' : 'card-art'}
        src={assetPath(`decks/cathedral/mobile/${card.id}.webp`)}
        alt={reversed ? `${card.name}, reversed` : card.name}
        loading="lazy" decoding="async" onError={() => setFailed(true)} />}
  </div>
}

// Keep the fixed-size frame in the layout while deferring detailed SVGs.
const ReadingArt = memo(function ReadingArt({ card }: { card: ReadingPosition['card'] }) {
  const frame = useRef<HTMLDivElement>(null)
  const [ready, setReady] = useState(() => typeof IntersectionObserver === 'undefined')
  useEffect(() => {
    if (ready || !frame.current) return
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) setReady(true)
    }, { rootMargin: '400px' })
    observer.observe(frame.current)
    return () => observer.disconnect()
  }, [ready])

  return <div className="card-art-wrap" ref={frame}>
    {ready && <CrystalCard className="card-art" card={card} reversed={card.orientation === 'reversed'} reveal />}
  </div>
})

const statIcons = {
  Upright: ['emerald', 'M12 21V3m-7 7 7-7 7 7'],
  Reversed: ['flame', 'M12 3v18m-7-7 7 7 7-7'],
  Major: ['lavender', 'M12 2l2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5Z'],
  Minor: ['ice', 'M8 3h12v15H8zM4 7v15h12'],
  Wands: ['amber', 'M4 21 17 8m-5 5V7m-4 10h6M16 9q-1-6 5-6 0 6-5 6Z'],
  Cups: ['cyan', 'M4 4h16q-1 11-8 11T4 4ZM12 15v6m-5 0h10M5 8h14'],
  Swords: ['silver', 'M8 13 18 3l4-1-1 4-10 10M5 11l8 8m-4-4-6 6m-1-2 3 3'],
  Pentacles: ['emerald', 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 5l4 13-11-8h14L8 18Z'],
  'Court cards': ['amber', 'M3 6l5 5 4-8 4 8 5-5-2 11H5ZM6 21h12'],
}

export function ReadingView({ reading, spread, statistics, onCopyStatistics, onCopy, onNew, onReset, answers = {}, onAnswer, exportPreferences, onExportPreferences, supportsReflections, guidebook, onImportGuidebook, onRemoveGuidebook }: {
  exportPreferences?: ReadingExportPreferences; onExportPreferences?: (options: ReadingExportPreferences) => void
  supportsReflections?: boolean
  guidebook?: MidnightGuidebook; onImportGuidebook?: (file: File) => Promise<void>; onRemoveGuidebook?: () => void
  statistics?: ReturnType<typeof readingStatistics>
  onCopyStatistics?: (text: string) => void
  answers?: YesNoAnswers; onAnswer?: (index: number, answer: YesNoAnswer) => void
  reading: ReadingPosition[]; spread: TarotSpread | null; onCopy: () => void; onNew: () => void; onReset?: () => void
}) {
  const Art = useMobileArt() ? MobileArt : ReadingArt
  const [importingGuidebook, setImportingGuidebook] = useState(false)
  const [onlyPending, setOnlyPending] = useState(true)
  const [editingOther, setEditingOther] = useState<number>()
  const entries = readingEntries(reading, spread, answers)
  const questions = entries.filter(entry => entry.position?.type === 'yes-no')
  const pending = questions.filter(({ index }) => !answers[index]).map(({ index }) => index)
  const answered = questions.length - pending.length
  const visible = onlyPending ? entries.filter(({ position, index }) => position?.type !== 'yes-no' || !answers[index] || index === editingOther) : entries
  useLayoutEffect(() => {
    if (editingOther !== undefined) document.getElementById(`custom-${editingOther}`)?.focus()
  }, [editingOther])

  const focusNext = useRef<number | 'complete' | undefined>(answered || !reading.length ? pending[0] : undefined)

  useLayoutEffect(() => {
    const target = focusNext.current
    if (target === undefined) return
    focusNext.current = undefined
    const element = document.getElementById(target === 'complete' ? 'answer-progress' : `question-${target}`)
    element?.focus({ preventScroll: true })
    element?.scrollIntoView?.({ block: 'nearest' })
  })

  return <section className="reading-view" aria-labelledby="screen-title">
    <div className="eyebrow"><span /> YOUR QUESTIONS AT THE TABLE <span /></div>
    <h1 id="screen-title">Your <em>reading</em></h1>
    <p className="intro">{spread?.title ? `A quiet moment with “${spread.title}”` : 'A quiet moment with your questions.'}</p>
    {statistics && <details className="reading-stats">
      <summary>Reading statistics</summary>
      <div className="stats-grid">
        {statistics.groups.map(({ title, rows }) => <div key={title}>
          <h2>{title}</h2>
          {rows.map(({ label, count, percent }) => <div className="stat-row" key={label}>
            <span className="stat-label">
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none"
                stroke={`var(--cg-${statIcons[label][0]})`} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d={statIcons[label][1]} />
              </svg>
              {label}
            </span>
            <span className="stat-track" aria-hidden="true"><i style={{ width: `${percent ?? 0}%` }} /></span>
            <span>{count}{percent !== null && ` · ${percent}%`}</span>
          </div>)}
        </div>)}
      </div>
      {statistics.heading && <h2>{statistics.heading}</h2>}
      {statistics.sessionLines.map(line => <p key={line}>{line}</p>)}
      {statistics.heading && <div className="stats-note" role="note">
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
          <circle cx="10" cy="10" r="8" />
          <path d="M10 9v5M10 6v.2" />
        </svg>
        <span>Deck resets keep these counts. Uncheck <strong>Retain statistics across readings</strong> in setup to clear them.</span>
      </div>}
      <button className="secondary-button" onClick={() => onCopyStatistics?.(statistics.text)}>Copy statistics</button>
    </details>}
    {reading.length > 0 && exportPreferences && onExportPreferences && <details className="reading-export-options">
      <summary>Copy reading options</summary>
      <div>
        <label>Card meanings <select value={exportPreferences.meaningMode}
          onChange={event => onExportPreferences({ ...exportPreferences, meaningMode: event.currentTarget.value as ReadingMeaningMode })}>
          <option value="names">Names and orientations only</option>
          <option value="applicable">Applicable orientation meaning</option>
          <option value="both">Both orientation meanings</option>
        </select></label>
        {supportsReflections && <label><input type="checkbox" checked={exportPreferences.includeReflections}
          onChange={event => onExportPreferences({ ...exportPreferences, includeReflections: event.currentTarget.checked })} /> Include reflection questions</label>}
        <label><input type="checkbox" checked={exportPreferences.includeGuidance}
          onChange={event => onExportPreferences({ ...exportPreferences, includeGuidance: event.currentTarget.checked })} /> Include spread interpretation guidance</label>
      </div>
      {onImportGuidebook && <fieldset className="private-guidebook">
        <legend>Private Guidebook</legend>
        <p role="status">{guidebook
          ? `Original guidebook meanings active · ${Object.keys(guidebook.cards).length} cards and ${Object.keys(guidebook.spreads).length} spreads imported.`
          : 'Public summarized meanings active. No private guidebook imported.'}</p>
        <label>{guidebook ? 'Replace imported guidebook' : 'Import private guidebook'}
          <input type="file" accept=".txt,text/plain" disabled={importingGuidebook} onChange={async event => {
            const file = event.currentTarget.files?.[0]
            event.currentTarget.value = ''
            if (!file) return
            setImportingGuidebook(true)
            try { await onImportGuidebook(file) } finally { setImportingGuidebook(false) }
          }} />
        </label>
        <small>The text stays in this browser. Copy Reading may put it on your clipboard.</small>
        {guidebook && <button className="text-button" type="button" disabled={importingGuidebook}
          onClick={onRemoveGuidebook}>Remove imported guidebook</button>}
      </fieldset>}
    </details>}
    {questions.length > 0 && <div className="answer-tools" id="answer-progress" tabIndex={-1}>
      <strong aria-live="polite">{answered} of {questions.length} answered</strong>
      <progress className={answered === questions.length ? "complete" : undefined} aria-label="Questions answered" max={questions.length} value={answered} />
      <label><input type="checkbox" checked={onlyPending} onChange={event => {
        if (event.target.checked) focusNext.current = pending[0]
        setEditingOther(undefined)
        setOnlyPending(event.target.checked)
      }} /> Unanswered only</label>
      {pending.length > 0 && <button type="button" className="text-button" onClick={() => document.getElementById(`question-${pending[0]}`)?.focus()}>
        {answered ? 'Resume investigation' : 'First question'}
      </button>}
      {onlyPending && !pending.length && editingOther === undefined && <small>All answered. Turn off the filter to review.</small>}
    </div>}
    {spread?.presetId ? <SpreadLayout spread={spread} reading={reading} guidebook={guidebook} /> : <div className="reading-grid">
      {visible.map(({ position, card, index }, order, entries) => <Fragment key={index}>
        {position?.sectionTitle && (order === 0 || entries[order - 1].position?.sectionTitle !== position.sectionTitle) && <h2 className="reading-section-title">{position.sectionTitle}</h2>}
        {position?.type === 'yes-no' ? <ManualQuestion position={position} index={index}
          answer={answers[index]} save={(answer, editing) => {
            setEditingOther(editing ? index : undefined)
            onAnswer?.(index, answer)
            if (editing) return
            const nextAnswers = { ...answers, [index]: answer }
            const remaining = readingEntries(reading, spread, nextAnswers)
              .filter(entry => entry.position?.type === 'yes-no' && !nextAnswers[entry.index])
              .map(entry => entry.index)
            focusNext.current = remaining.find(i => i > index) ?? remaining[0] ?? 'complete'
          }} /> : card && <article
        className="reading-card"
        key={`${index}-${card.id}`}
        style={{
          '--cascade-delay': `${Math.min(index * 36, 360)}ms`,
          '--cascade-delay-mobile': `${Math.min(index * 16, 160)}ms`,
        } as CSSProperties}
      >
        {card.arcana === 'oracle' ? <OracleFace card={card} /> : <Art card={card} />}
        <div className="card-copy"><span className="position-index">{String(position?.number ?? index + 1).padStart(2, '0')}</span><div className="position-text">{position?.title && <h2>{position.title}</h2>}{position?.question && <p>{position.question}</p>}</div></div>
        <div className="card-label"><strong className="card-name">{card.name}</strong>{card.orientation === 'reversed' && <span className="card-orientation">Reversed</span>}</div>
        {card.arcana === 'oracle' ? <OracleMeaning card={card} guidebook={guidebook} /> : <p className="card-meaning">{getCardMeaning(card.id, card.orientation) ?? 'A meaning guide is not available for this card.'}</p>}
      </article>}
      </Fragment>)}
    </div>}
    <div className="reading-actions">
      <button className="primary-button copy-button" onClick={onCopy}>
        <svg className="reading-action-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><rect x="8" y="8" width="12" height="13" rx="2" /><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h3" /></svg>
        <span>Copy reading</span>
      </button>
      <button className="secondary-button" onClick={onNew}>
        <svg className="reading-action-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><rect x="5" y="3" width="14" height="18" rx="2" /><path d="M12 8v8m-4-4h8" /></svg>
        <span>Prepare another reading</span>
      </button>
      {onReset && <button className="secondary-button reading-reset-button" onClick={onReset}>
        <svg className="reading-action-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="M3 11a9 9 0 1 1 2.6 6.4L3 15" /><path d="M3 20v-5h5" /></svg>
        <span>Reset the Deck</span>
      </button>}
    </div>
  </section>
}
