import type { QuizQuestion } from '@/types'

export interface QuizSessionQuestion extends QuizQuestion {
  options: string[]
  /** Stable identity derived from the question text and its correct answers. */
  key: string
}

/** Stable key used to deduplicate questions and persist mistakes. */
export function questionKey(q: QuizQuestion): string {
  const rights = [...q.rightAnswers]
    .map((a) => normalizeAnswer(a))
    .sort()
    .join('|')
  return `${normalizeAnswer(q.question)}::${rights}`
}

function randomInRange(min: number, max: number): number {
  const lo = Math.ceil(Math.min(min, max))
  const hi = Math.floor(Math.max(min, max))
  if (hi < lo) return lo
  return lo + Math.floor(Math.random() * (hi - lo + 1))
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    const tmp = copy[i]!
    copy[i] = copy[j]!
    copy[j] = tmp
  }
  return copy
}

function buildOptions(q: QuizQuestion): string[] {
  const used = new Set<string>([...q.rightAnswers, ...q.wrongAnswers])
  const wrongs = [...q.wrongAnswers]

  for (const range of q.randomWrongAnswers ?? []) {
    let attempt = 0
    let candidate = ''
    do {
      candidate = String(randomInRange(range.from, range.to))
      attempt++
    } while (used.has(candidate) && attempt < 50)

    if (!used.has(candidate) && attempt < 50) {
      used.add(candidate)
      wrongs.push(candidate)
    }
  }

  return shuffle([...q.rightAnswers, ...wrongs])
}

export function buildQuizSession(questions: QuizQuestion[]): QuizSessionQuestion[] {
  return shuffle(questions).map((q) => ({
    ...q,
    key: questionKey(q),
    options: buildOptions(q),
  }))
}

/** Remove repeated questions (simultaneously preserves the first occurrence). */
export function dedupeQuestions(questions: QuizQuestion[]): QuizQuestion[] {
  const seen = new Set<string>()
  return questions.filter((q) => {
    const key = questionKey(q)
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

export function normalizeAnswer(value: string): string {
  return value.trim()
}

export function isQuestionCorrect(q: QuizSessionQuestion, selected: string[]): boolean {
  const wanted = new Set(q.rightAnswers.map(normalizeAnswer))
  const got = new Set(selected.map(normalizeAnswer))
  if (wanted.size !== got.size) return false
  for (const value of wanted) {
    if (!got.has(value)) return false
  }
  return true
}
