import { useEffect, useRef, useState } from 'react'
import type { TarotSpread } from '../types/tarot'
import { createPresetSpread, oracleSpreadLibrary, spreadCategories, spreadLibrary } from './spreads'
import { SpreadLayout } from './SpreadLayout'

export function SpreadLibrary({ spread, onSelect, onBegin, cardBackUrl, oracle = false }: {
  spread: TarotSpread | null; onSelect: (spread: TarotSpread) => void; onBegin: () => void; cardBackUrl: string; oracle?: boolean
}) {
  const [category, setCategory] = useState('All')
  const choices = oracle ? oracleSpreadLibrary : spreadLibrary
  const selected = spread?.presetId ? spread : null
  const previewRef = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    if (!selected) return
    previewRef.current?.focus({ preventScroll: true })
    previewRef.current?.scrollIntoView?.({ block: 'start', behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }, [selected?.presetId])
  return <section className="spread-library panel" aria-labelledby="library-title">
    <h2 id="library-title">Spread Library</h2><p className="field-hint">Choose a shape for your questions. Preview and personalize it before setting the deck.</p>
    <label className="spread-preset-select-label" htmlFor="spread-preset-select">Choose a reading preset
      <select id="spread-preset-select" className="spread-preset-select" value={selected?.presetId ?? ''} onChange={event => {
        const definition = choices.find(item => item.id === event.target.value)
        if (definition) onSelect(createPresetSpread(definition))
      }}>
        <option value="">Select a preset…</option>
        {choices.map(item => <option key={item.id} value={item.id}>{item.title} · {item.cardCount} cards</option>)}
      </select>
    </label>
    {!oracle && <div className="spread-filters" role="group" aria-label="Filter spreads by category">
      {['All', ...spreadCategories].map(value => <button type="button" key={value} aria-pressed={category === value} onClick={() => setCategory(value)}>{value}</button>)}
    </div>}
    <div className="spread-library-grid">{choices.filter(item => oracle || category === 'All' || item.category === category).map(item => <button type="button" className="spread-choice" key={item.id} aria-pressed={selected?.presetId === item.id} onClick={() => onSelect(createPresetSpread(item))}>
      <small>{item.category} · {item.provenance}</small><strong>{item.title}</strong><span>{item.cardCount} {oracle ? 'oracle' : 'tarot'} cards · {item.difficulty}</span><p>{item.description}</p><small>Use for: {item.useCases.join(' · ')}</small>
    </button>)}</div>
    {selected && <div className="preset-preview">
      <h2 tabIndex={-1} ref={previewRef}>{selected.title}</h2><p>{selected.description}</p><p className="field-hint">Most useful for: {selected.useCases?.join(' · ')}</p>
      <SpreadLayout key={selected.presetId} spread={selected} cardBackUrl={cardBackUrl} onQuestionChange={(id, question) => onSelect({ ...selected, positions: selected.positions.map(p => p.id === id ? { ...p, question } : p) })} />
      <button type="button" className="primary-button" onClick={onBegin} disabled={selected.positions.some(p => !p.question.trim())}>Begin this spread</button>
      {selected.positions.some(p => !p.question.trim()) && <p role="status">Enter a question for every position before beginning.</p>}
    </div>}
  </section>
}
