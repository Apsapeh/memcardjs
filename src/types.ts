export type QuestionMode = 's' | 'a'

export interface RandomAnswerRange {
  from: number
  to: number
}

export interface QuizQuestion {
  question: string
  mode: QuestionMode
  rightAnswers: string[]
  wrongAnswers: string[]
  randomWrongAnswers?: RandomAnswerRange[]
}

export interface QuizFile {
  name: string
  questions: QuizQuestion[]
}

export interface QuizMeta extends QuizFile {
  id: string
  slug: string
}

// --- Exam preparation data (data/exam/*.json) ---

export interface ExamQuestion {
  id: string
  category?: string
  text: string
  theory?: string[]
  quiz: QuizQuestion[]
}

export interface ExamTopic {
  id: string
  title: string
  author?: string
  year?: string
  image?: string
  examQuestions?: string[]
  theory?: string[]
  quiz: QuizQuestion[]
}

export interface ExamSection {
  id: string
  title: string
  topics: ExamTopic[]
}

export interface ExamFile {
  name: string
  description?: string
  sections: ExamSection[]
  examQuestions: Record<string, ExamQuestion>
}

export interface ExamMeta extends ExamFile {
  id: string
}

export interface ExamTopicMeta extends ExamTopic {
  sectionId: string
  sectionTitle: string
  examId: string
  examTitle: string
  /** Resolved, bundled URL for the topic image. */
  imageUrl: string
}

// --- Session media ---

export interface SessionImage {
  src: string
  alt: string
  caption?: string
}

// --- Stats (localStorage-backed) ---

export interface QuizAttempt {
  date: string // ISO timestamp
  correct: number
  total: number
  pct: number // 0-100
}

export interface QuizStats {
  attempts: QuizAttempt[]
  totalCorrect: number
  totalQuestions: number
}

export interface StatsData {
  version: 1
  quizzes: Record<string, QuizStats> // keyed by quiz slug
}

export function emptyStatsData(): StatsData {
  return { version: 1, quizzes: {} }
}

// --- Mistake bank (localStorage-backed) ---

export interface MistakeEntry {
  key: string
  /** Snapshot of the question so it can be replayed without the source pack. */
  question: QuizQuestion
  /** Human-readable name of the session the mistake came from. */
  source: string
  /** Answers picked the last time the question was missed. */
  selected: string[]
  /** How many times the question has been missed. */
  misses: number
  addedAt: string
  updatedAt: string
}

export interface MistakeData {
  version: 1
  entries: Record<string, MistakeEntry>
}

export function emptyMistakeData(): MistakeData {
  return { version: 1, entries: {} }
}
