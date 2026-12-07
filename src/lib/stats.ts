import type { QuizAttempt, QuizStats, StatsData } from '@/types'
import { emptyStatsData } from '@/types'

const STORAGE_KEY = 'memcardjs.stats.v1'
const MAX_ATTEMPTS_PER_QUIZ = 25

function isValidStatsData(value: unknown): value is StatsData {
  if (!value || typeof value !== 'object') return false
  const data = value as StatsData
  return data.version === 1 && typeof data.quizzes === 'object' && data.quizzes !== null
}

export function loadStats(): StatsData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return emptyStatsData()
    const parsed: unknown = JSON.parse(raw)
    return isValidStatsData(parsed) ? parsed : emptyStatsData()
  } catch {
    return emptyStatsData()
  }
}

export function saveStats(data: StatsData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
  } catch {
    // Storage full or unavailable — stats are best-effort, never crash the app.
  }
}

export function getQuizStats(data: StatsData, slug: string): QuizStats | undefined {
  return data.quizzes[slug]
}

export function recordAttempt(
  data: StatsData,
  slug: string,
  correct: number,
  total: number,
  date: Date = new Date(),
): StatsData {
  const pct = total > 0 ? Math.round((correct / total) * 100) : 0
  const attempt: QuizAttempt = { date: date.toISOString(), correct, total, pct }

  const existing = data.quizzes[slug] ?? { attempts: [], totalCorrect: 0, totalQuestions: 0 }
  const attempts = [...existing.attempts, attempt].slice(-MAX_ATTEMPTS_PER_QUIZ)

  return {
    version: 1,
    quizzes: {
      ...data.quizzes,
      [slug]: {
        attempts,
        totalCorrect: existing.totalCorrect + correct,
        totalQuestions: existing.totalQuestions + total,
      },
    },
  }
}

export function bestPct(stats: QuizStats | undefined): number {
  if (!stats || stats.attempts.length === 0) return 0
  return Math.max(...stats.attempts.map((a) => a.pct))
}

export function lastPct(stats: QuizStats | undefined): number {
  if (!stats || stats.attempts.length === 0) return 0
  return stats.attempts[stats.attempts.length - 1]?.pct ?? 0
}

export function avgPct(stats: QuizStats | undefined): number {
  if (!stats || stats.attempts.length === 0) return 0
  const sum = stats.attempts.reduce((acc, a) => acc + a.pct, 0)
  return Math.round(sum / stats.attempts.length)
}

export function averageAccuracy(data: StatsData, slug: string): number {
  const stats = data.quizzes[slug]
  if (!stats || stats.totalQuestions === 0) return 0
  return Math.round((stats.totalCorrect / stats.totalQuestions) * 100)
}

export function clearStats(slug?: string): StatsData {
  const data = loadStats()
  if (slug) {
    const { [slug]: _removed, ...rest } = data.quizzes
    return { ...data, quizzes: rest }
  }
  return emptyStatsData()
}
