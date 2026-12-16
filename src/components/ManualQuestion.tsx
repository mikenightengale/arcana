import { useRef } from 'react'
import type { TarotPosition, YesNoAnswer } from '../types/tarot'

const choices = ['Yes', 'No', 'Uncertain', 'Refused', 'Other'] as const
const icons = ['✓', '✕', '?', '–', '!']

export function ManualQuestion({ position, index, answer, save }: {
  position: TarotPosition
  index: number
  answer?: YesNoAnswer
  save: (answer: YesNoAnswer, editing?: boolean) => void
}) {
  const input = useRef<HTMLInputElement>(null)
  const written = typeof answer === 'object' ? answer.custom : ''
  const other = answer === 'Other' || typeof answer === 'object'

  return <fieldset className="question-entry yes-no-question" id={`question-${index}`} tabIndex={-1}>
    <legend>{position.numberLabel ?? position.number}. {position.title && `${position.title}: `}{position.question}</legend>
    <div className="answer-options">
      {choices.map((value, i) => <label className={`answer-box answer-${value.toLowerCase()}`} key={value}>
        <input type="radio" name={`answer-${index}`} value={value} checked={value === 'Other' ? other : answer === value} onChange={() => save(value, value === 'Other')} />
        <span><i className="answer-icon" aria-hidden="true">{icons[i]}</i>{value}</span>
      </label>)}
    </div>
    {other && <div className="written-answer">
      <input id={`custom-${index}`} ref={input} aria-label="Custom response" placeholder="Custom response (optional)" defaultValue={written} />
      <button type="button" className="secondary-button" onClick={() => {
        const custom = input.current?.value.trim()
        save(custom ? { custom } : 'Other')
      }}>Save</button>
    </div>}
    {!answer && <p className="answer-status">Choose an answer</p>}
  </fieldset>
}
