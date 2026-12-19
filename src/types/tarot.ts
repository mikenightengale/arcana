export type Orientation = 'upright' | 'reversed'
export type Stage = 'setup' | 'shuffling' | 'reading'
export type ShuffleStatus = 'ready' | 'holding' | 'frozen'
export type Suit = 'wands' | 'cups' | 'swords' | 'pentacles'
export type Arcana = 'major' | 'minor' | 'oracle'

export interface CardVisual {
  renderer: 'major' | 'pip' | 'court'
  theme?: 'crystal'
  composition?: string
  primarySymbol?: string
  layout: string
  animation?: string
  symbolCount?: number
}

export interface DeckCard {
  id: string
  name: string
  arcana: Arcana
  number?: number
  suit?: Suit
  rank?: string
  visual?: CardVisual
}

export interface DeckManifest {
  id: string
  name: string
  cardBack: string
  cards: DeckCard[]
}

export interface RuntimeCard extends DeckCard {
  orientation: Orientation
}

export interface DeckState {
  cards: RuntimeCard[]
  nextCardIndex: number
  resetAt: number
}

export type QuestionType = 'tarot' | 'yes-no'
export type YesNoAnswer = 'Yes' | 'No' | 'Uncertain' | 'Refused' | 'Other' | { custom: string }
export type YesNoAnswers = Record<number, YesNoAnswer>

export interface PositionLayout { x: number; y: number; rotation?: number; layer?: number }

export interface TarotPosition {
  id?: string
  meaning?: string
  layout?: PositionLayout
  drawOrder?: number
  displayOrder?: number
  type?: QuestionType
  number: number
  /** Original alphanumeric label for a follow-up, such as 3a. */
  numberLabel?: string
  /** Zero-based parent position in the original spread order. */
  condition?: { parentIndex: number; answer: 'Yes' | 'No' }
  title?: string
  question: string
  /** Section heading when the prompt contains multiple spreads. */
  sectionTitle?: string
}

export interface TarotSpread {
  /** Additional explicit boundaries when headings or numbers alone are ambiguous. */
  spreadStarts?: number[]
  presetId?: string
  category?: string
  description?: string
  useCases?: string[]
  provenance?: 'Traditional' | 'Arcana preset' | 'Midnight Oracle'
  title?: string
  positions: TarotPosition[]
}

export interface ReadingPosition {
  position?: TarotPosition
  card: RuntimeCard
}

export interface ReadingSession { readings: number; counts: Record<string, number> }

export type ReadingMeaningMode = 'names' | 'applicable' | 'both'
export interface ReadingExportPreferences {
  meaningMode: ReadingMeaningMode
  includeReflections: boolean
  includeGuidance: boolean
}

export type OracleGuide = Record<Orientation | 'reflection', string>

export interface MidnightGuidebook {
  cards: Record<string, OracleGuide>
  spreads: Record<string, string>
}

export interface AppState {
  /** Imported locally; deliberately absent from deck assets and older saves. */
  midnightGuidebook?: MidnightGuidebook
  readingExportPreferences?: Record<string, ReadingExportPreferences>
  retainStatistics?: boolean
  session?: ReadingSession
  preparationMode?: 'free' | 'custom' | 'library'
  stage: Stage
  /** Missing or unknown IDs from older saves fall back to Crystal Geometry. */
  deckId?: string
  inactiveDecks?: Record<string, { deck: DeckState; session?: ReadingSession }>
  /** Optional for compatibility with browser states saved before hold-to-shuffle. */
  shuffleStatus?: ShuffleStatus
  deck: DeckState
  spread: TarotSpread | null
  reading: ReadingPosition[] | null
  drawCount: number
  questionType?: QuestionType
  yesNoAnswers?: YesNoAnswers
  sourceText: string
}
