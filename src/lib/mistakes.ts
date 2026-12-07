import type { MistakeData, MistakeEntry, QuizQuestion } from '@/types'
import { emptyMistakeData } from '@/types'
import type { QuizSessionQuestion } from '@/lib/quiz'

const STORAGE_KEY = 'memcardjs.mistakes.v1'

export interface AnswerOutcome {
  question: QuizSessionQuestion
  selected: string[]
  correct: boolean
}

function isValidMistakeData(value: unknown): value is MistakeData {
  if (!value || typeof value !== 'object') return false
  const data = value as MistakeData
  return data.version === 1 && typeof data.entries === 'object' && data.entries !== null
}

export function loadMistakes(): MistakeData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return emptyMistakeData()
    const parsed: unknown = JSON.parse(raw)
    return isValidMistakeData(parsed) ? parsed : emptyMistakeData()
  } catch {
    return emptyMistakeData()
  }
}

export function saveMistakes(data: MistakeData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
  } catch {
    // Storage full or unavailable — the mistake bank is best-effort.
  }
}

function snapshotQuestion(q: QuizQuestion): QuizQuestion {
  return {
    question: q.question,
    mode: q.mode,
    rightAnswers: q.rightAnswers,
    wrongAnswers: q.wrongAnswers,
    ...(q.randomWrongAnswers ? { randomWrongAnswers: q.randomWrongAnswers } : {}),
  }
}

/** Questions available for a "work on mistakes" session. */
export function mistakeQuestions(data: MistakeData): QuizQuestion[] {
  return Object.values(data.entries).map((entry) => entry.question)
}

/**
 * Apply a finished session to the mistake bank:
 * wrong answers are added/updated, right answers are removed.
 */
export function recordMistakeResults(
  data: MistakeData,
  results: AnswerOutcome[],
  source: string,
  date: Date = new Date(),
): MistakeData {
  const timestamp = date.toISOString()
  const entries: Record<string, MistakeEntry> = { ...data.entries }

  for (const result of results) {
    const key = result.question.key
    if (result.correct) {
      delete entries[key]
      continue
    }
    const existing = entries[key]
    entries[key] = {
      key,
      question: snapshotQuestion(result.question),
      source,
      selected: [...result.selected],
      misses: (existing?.misses ?? 0) + 1,
      addedAt: existing?.addedAt ?? timestamp,
      updatedAt: timestamp,
    }
  }

  return { version: 1, entries }
}

export function clearMistakeData(): MistakeData {
  return emptyMistakeData()
}
