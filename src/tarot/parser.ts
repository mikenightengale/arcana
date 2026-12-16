import manifest from '../../public/decks/cathedral/deck.json'
import type { QuestionType, TarotPosition, TarotSpread } from '../types/tarot'

const clean = (value: string) => value
  .replace(/!?\[([^\]]+)\]\([^)]+\)/g, '$1')
  .replace(/(\*\*|__|~~|`)(.+?)\1/g, '$2')
  .replace(/(?<!\w)([*_])([^*_]+?)\1(?!\w)/g, '$2')
  .replace(/\\([*_~`#\[\]])/g, '$1').trim()

function prepareLine(raw: string) {
  const line = raw.replace(/^\s*(?:>\s*)+/, '').trimEnd()
  if (/^\s*(?:```|~~~|---+$|___+$|\*\*\*+$)/.test(line)) return ''
  return line
    .replace(/^(\s*)(?:\*\*|__)(\d+[a-zA-Z]*[.)/])(?:\*\*|__)/, '$1$2')
    .replace(/^(\s*)(\*\*|__)(\d+[a-zA-Z]*[.)/]\s+.+)\2$/, '$1$3')
    .replace(/^(\s*[-*+]\s+)\[[ xX]\]\s+/, '$1')
}

// Pasted documents often prefix section labels with a part number or emoji.
const sectionLabel = (value: string) => clean(value).replace(/^[^\p{L}\p{N}]*/u, '').replace(/^(?:part|section)\s+(?:\d+|[ivx]+)\s*[—–:.)-]\s*/i, '')
const headingType = (value: string): QuestionType | undefined => {
  const label = sectionLabel(value)
  if (/^Tarot(?:\s+(?:Spread|Questions?))?\b/i.test(label)
    || /[—–:]\s*(?:\d+[-\s]+card\s+)?tarot\b/i.test(label)) return 'tarot'
  // Yes/no also identifies the reading type at the end of descriptive titles.
  return /\byes\s*[/–—-]\s*no\b/i.test(label) ? 'yes-no' : undefined
}
const normalizeTitle = (value: string) => {
  const label = sectionLabel(value)
  const name = label.replace(/^(?:Tarot(?:\s+(?:Spread|Questions?))?|Yes\s*[/–—-]\s*No(?:\s+(?:Questions?|Spread))?)\s*[—–:-]?\s*/i, '')
  return (name || label).replace(/^['“](.*)['”]$/, '$1')
}
const isSubheading = (value: string) => clean(value).split(/\s+/).every((word) => /^(?:[\p{Lu}][\p{L}\p{N}'’/-]*|and|or|the|a|an|of|for|to|in|on|with)$/u.test(word.replace(/[,;:]$/, '')))
const cardNames = new Set(manifest.cards.map((card) => card.name.toLowerCase()))
const isPreviousResult = (value: string) => /^(?:yes|no|uncertain|refused|other|unanswered|custom: .*)$/i.test(clean(value)) || cardNames.has(clean(value).replace(/\s*[—–-]\s*reversed$/i, '').toLowerCase())
const isYesNoQuestion = (question: string) => /^(?:am|are|can|could|did|do|does|had|has|have|is|may|might|must|shall|should|was|were|will|would)\b/i.test(question.trim()) && question.trim().endsWith('?')
// Accept escaped Markdown punctuation, slash separators, and stray slashes
// after the separator without changing slashes inside the question itself.
const numberedPattern = /^\s*(\d+)([a-zA-Z]*)\s*\\*[.)/](?:\s*[\\/])*\s+(.+)$/

export function parseSpread(input: string, defaultType: QuestionType = 'tarot', inferBinary = true): TarotSpread | null {
  const lines = input.replace(/\r\n?/g, '\n').split('\n').map(prepareLine)
  const sections: { title?: string; positions: TarotPosition[]; explicitTarot: boolean }[] = []
  let type = defaultType
  let title: string | undefined
  let positions: TarotPosition[] = []
  let current: TarotPosition | undefined
  let barePosition = false
  let followingTitle: string | undefined
  let parentTitle: string | undefined
  let explicitTarot = false
  const spreadStarts: number[] = []
  let positionCount = 0
  let branch: { parent: TarotPosition; parentIndex: number; answer: 'Yes' | 'No' } | undefined
  const branchParents = new WeakSet<TarotPosition>()

  const finishCurrent = () => {
    if (!current) return
    // A plain list item with no continuation is itself a question, even
    // when it has no question mark (for example, "1. test").
    if (barePosition && !current.question && current.title) {
      current.question = current.title
      delete current.title
    }
    if (type === 'yes-no') current.type = type
    positions.push(current)
    positionCount++
    current = undefined
    if (followingTitle) {
      sections.push({ ...(title ? { title } : {}), positions, explicitTarot })
      positions = []
      title = followingTitle
      followingTitle = undefined
    }
  }

  const finishSection = () => {
    finishCurrent()
    if (positions.length) sections.push({ ...(title ? { title } : {}), positions, explicitTarot })
    title = undefined
    positions = []
  }

  const isSpreadTitle = (line: string) => headingType(line) !== undefined

  for (const [lineIndex, rawLine] of lines.entries()) {
    const line = rawLine.trim()
    if (!line) continue
    const marker = clean(line).match(/^\[IF\s+(YES|NO)\]$/i)
    if (marker) {
      if (current && !current.numberLabel) branch = {
        parent: current, parentIndex: positionCount, answer: marker[1].toUpperCase() === 'YES' ? 'Yes' : 'No',
      }
      else if (branch && current?.condition) branch = {
        ...branch, answer: marker[1].toUpperCase() === 'YES' ? 'Yes' : 'No',
      }
      continue
    }
    const heading = line.match(/^#{1,6}\s+(.+?)\s*#*$/)
    const numbered = line.match(numberedPattern)
    const bulleted = line.match(/^[*+\-•]\s+(.+)$/)
    const headingText = clean(heading?.[1] ?? line)
    if (!heading && current?.question && isPreviousResult(line)) continue
    let nextIndex = lineIndex + 1
    while (nextIndex < lines.length && !lines[nextIndex].trim()) nextIndex++
    const nextLine = lines[nextIndex]?.trim() ?? ''
    const emphasized = /^(?:\*\*|__).+(?:\*\*|__)$/.test(line) && !clean(line).endsWith('?')
    const isPlainHeading = !numbered && !bulleted && (isSubheading(line) || emphasized)
      && (numberedPattern.test(nextLine) || /^[*+\-•]\s+/.test(nextLine))
      && (rawLine === rawLine.trimStart())
      && (lineIndex === 0 || !lines[lineIndex - 1].trim() || emphasized || line === line.toUpperCase())
    const isExplicitSpreadHeading = !numbered && !bulleted && (isSpreadTitle(headingText) || /^spread\s+\d+\b/i.test(clean(headingText)))
    // Preserve an investigation title when the first group has its own heading.
    if ((heading || isPlainHeading) && title && !title.endsWith(':') && !sections.length && !positions.length && !current && !isExplicitSpreadHeading) {
      parentTitle ??= title
      title = normalizeTitle(headingText)
      continue
    }
    if (isExplicitSpreadHeading || isPlainHeading || (heading && (sections.length > 0 || positions.length > 0 || current || !title))) {
      finishSection()
      branch = undefined
      if (isExplicitSpreadHeading && positionCount && spreadStarts.at(-1) !== positionCount) {
        spreadStarts.push(positionCount)
      }
      const declaredType = headingType(headingText)
      if (declaredType) explicitTarot = declaredType === 'tarot'
      type = declaredType ?? type
      title = normalizeTitle(headingText)
      continue
    }
    if (!title && positions.length === 0 && !current && !numbered && !bulleted) {
      const declaredType = headingType(line)
      if (declaredType) explicitTarot = declaredType === 'tarot'
      type = declaredType ?? type
      title = normalizeTitle(line)
      continue
    }
    if (numbered || bulleted) {
      finishCurrent()
      const number = numbered ? Number(numbered[1]) : positions.length + 1
      const suffix = numbered?.[2]?.toLowerCase()
      if (!suffix || branch?.parent.number !== number) branch = undefined
      let content = (numbered ? numbered[3] : bulleted![1]).trim()
      // Some rich-text copies flatten the next subsection onto the question.
      const inlineHeading = content.match(/^(.*\?)\s+([\p{Lu}][^?]*[\p{L}])$/u)
      if (inlineHeading && isSubheading(inlineHeading[2])) {
        content = inlineHeading[1]
        followingTitle = normalizeTitle(inlineHeading[2])
      }
      const boldPosition = content.match(/^\*\*(.+?)\*\*\s*(?:[:—–-]\s*)?(.*)$/) || content.match(/^__(.+?)__\s*(?:[:—–-]\s*)?(.*)$/)
      const plainTitle = content.match(/^([^:—–?]+?)\s*[:—–]\s*(.+)$/)
      if (boldPosition && (!boldPosition[2] || /^(?:\*\*.+?\*\*|__.+?__)\s*[:—–-]/.test(content)
        || (!/^(?:what|how|why|when|where|which|who)$/i.test(boldPosition[1])
          && /^(?:what|how|why|when|where|which|who|is|does|will|should|can)\b/i.test(boldPosition[2])))) {
        const label = clean(boldPosition[1])
        const question = clean(boldPosition[2])
        current = !question && label.endsWith('?')
          ? { number, question: label }
          : { number, title: label, question }
        barePosition = !question
      } else if (plainTitle && !content.endsWith('?')) {
        current = { number, title: clean(plainTitle[1]), question: clean(plainTitle[2]) }
        barePosition = false
      } else {
        current = content.endsWith('?')
          ? { number, question: clean(content.replace(/^\*\*(.*?)\*\*$/, '$1')) }
          : { number, title: clean(content), question: '' }
        barePosition = !content.endsWith('?')
      }
      if (suffix) current.numberLabel = `${number}${suffix}`
      if (branch) {
        current.condition = { parentIndex: branch.parentIndex, answer: branch.answer }
        branchParents.add(branch.parent)
      }
      continue
    }
    if (current) {
      if (barePosition && current.title && /^(?:is|are|was|were|do|does|did|can|could|will|would|should|has|have|had|what|why|how|when|where|which|who)\b/i.test(current.title)) {
        current.question = current.title
        delete current.title
        barePosition = false
      }
      current.question = [current.question, clean(line)].filter(Boolean).join(' ')
    }
  }
  finishSection()
  if (!sections.length) return null
  const multiple = sections.length > 1
  // Infer manual answers only when every untyped question has yes/no phrasing.
  // An explicit Tarot heading always keeps the card-drawing workflow.
  const inferredYesNo = inferBinary && defaultType === 'tarot'
    && sections.every((section) => section.positions.every((position) => isYesNoQuestion(position.question)))
  const normalized = sections.flatMap((section) => section.positions.map((position): TarotPosition => {
    const { condition, ...rest } = position
    const manualBranch = inferBinary && !section.explicitTarot && (condition || branchParents.has(position))
    const questionType = !inferBinary ? defaultType : position.type ??
      (manualBranch || (inferredYesNo && !section.explicitTarot) ? 'yes-no' : undefined)
    return {
      ...rest,
      ...(questionType ? { type: questionType } : {}),
      ...(condition && questionType === 'yes-no' ? { condition } : {}),
      ...((multiple || parentTitle) && section.title ? { sectionTitle: section.title } : {}),
      question: position.question.trim(),
    }
  }))
  if (normalized.some((position) => !position.question)) return null
  // A restart under a new title is already visible in the positions.
  const extraStarts = spreadStarts.filter(i => normalized[i] && (normalized[i].number !== 1 ||
    normalized[i].sectionTitle === normalized[i - 1].sectionTitle))
  return { ...(extraStarts.length ? { spreadStarts: extraStarts } : {}), ...(parentTitle ? { title: parentTitle } : !multiple && sections[0].title ? { title: sections[0].title } : {}), positions: normalized }
}

// A section can continue the previous sequence unless explicitly marked as a new spread.
export function reviewNumbering({ positions, spreadStarts }: TarotSpread) {
  const groups: TarotPosition[][] = []
  const starts = new Set(spreadStarts)
  for (const [index, position] of positions.entries()) {
    const previous = groups.at(-1)?.at(-1)
    if (!previous || starts.has(index) || (position.sectionTitle !== previous.sectionTitle && position.number === 1 && !position.numberLabel)) {
      groups.push([])
    }
    groups.at(-1)!.push(position)
  }
  const warnings: string[] = []
  groups.forEach((group, index) => {
    const seen = new Set<number>()
    const duplicates = new Set<number>()
    const missing: string[] = []
    for (const { number, numberLabel } of group) {
      if (numberLabel) continue
      if (seen.has(number)) duplicates.add(number)
      seen.add(number)
    }
    // Report ranges without allocating one element per missing question.
    let next = 1
    for (const number of [...seen].sort((a, b) => a - b)) {
      if (number > next) missing.push(number === next + 1 ? String(next) : `${next}–${number - 1}`)
      next = number + 1
    }
    const prefix = groups.length > 1 ? `Spread ${index + 1} · ` : ''
    if (duplicates.size) warnings.push(prefix + 'Duplicate numbers: ' + [...duplicates].join(', '))
    if (missing.length) warnings.push(prefix + 'Missing numbers: ' + missing.join(', '))
  })
  return { count: groups.length, warnings }
}
