import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { QuizMeta, QuizQuestion, SessionImage } from '@/types'
import type { QuizSessionQuestion } from '@/lib/quiz'
import { buildQuizSession, isQuestionCorrect } from '@/lib/quiz'
import { getQuizBySlug } from '@/data/quizzes'
import {
  buildExamQuestions,
  buildTopicQuestions,
  getTopicById,
  pickExamTopics,
  type ExamSelection,
} from '@/lib/exam'
import { useStatsStore } from '@/stores/stats'
import { useMistakesStore } from '@/stores/mistakes'

export type SessionKind = 'quiz' | 'topic' | 'exam' | 'mistakes'

export interface QuizSessionSource {
  /** Stable key used for statistics. */
  id: string
  name: string
  kind: SessionKind
  questions: QuizQuestion[]
  /** Extra context shown above the quiz (e.g. the drawn exam topics). */
  notes: string[]
  /** Images of the topic(s) being practised. */
  images: SessionImage[]
  /** Where "Take again" should navigate. */
  retryPath: string
}

export const useQuizStore = defineStore('quiz', () => {
  const stats = useStatsStore()
  const mistakes = useMistakesStore()

  const source = ref<QuizSessionSource | null>(null)
  const quiz = computed<QuizMeta | null>(() => {
    if (!source.value) return null
    return {
      id: source.value.id,
      slug: source.value.id,
      name: source.value.name,
      questions: source.value.questions,
    }
  })
  const questions = ref<QuizSessionQuestion[]>([])
  const answers = ref<string[][]>([])
  const currentIndex = ref(0)
  const finished = ref(false)
  const recorded = ref(false)
  const checked = ref<boolean[]>([])

  const kind = computed<SessionKind | null>(() => source.value?.kind ?? null)
  const notes = computed<string[]>(() => source.value?.notes ?? [])
  const images = computed<SessionImage[]>(() => source.value?.images ?? [])
  const retryPath = computed(() => source.value?.retryPath ?? '/')

  const total = computed(() => questions.value.length)
  const currentQuestion = computed<QuizSessionQuestion | undefined>(
    () => questions.value[currentIndex.value],
  )
  const selected = computed<string[]>(() => answers.value[currentIndex.value] ?? [])
  const answeredCount = computed(
    () => answers.value.filter((a) => a.length > 0).length,
  )
  const checkedCount = computed(
    () => checked.value.filter(Boolean).length,
  )
  const progress = computed(() =>
    total.value > 0 ? ((currentIndex.value + 1) / total.value) * 100 : 0,
  )
  const isLast = computed(() => currentIndex.value === total.value - 1)
  const isCurrentQuestionChecked = computed(
    () => checked.value[currentIndex.value] ?? false,
  )

  const results = computed(() =>
    questions.value.map((q, i) => ({
      question: q,
      selected: answers.value[i] ?? [],
      correct: isQuestionCorrect(q, answers.value[i] ?? []),
    })),
  )

  const correctCount = computed(() => results.value.filter((r) => r.correct).length)
  const pct = computed(() =>
    total.value > 0 ? Math.round((correctCount.value / total.value) * 100) : 0,
  )
  const checkedCorrectCount = computed(() =>
    questions.value.reduce(
      (count, q, i) =>
        count +
        (checked.value[i] && isQuestionCorrect(q, answers.value[i] ?? []) ? 1 : 0),
      0,
    ),
  )
  const currentResult = computed<{ correct: boolean } | null>(() => {
    const q = currentQuestion.value
    if (!q || !isCurrentQuestionChecked.value) return null
    return { correct: isQuestionCorrect(q, selected.value) }
  })

  function start(next: QuizSessionSource): boolean {
    if (next.questions.length === 0) return false
    source.value = next
    questions.value = buildQuizSession(next.questions)
    answers.value = questions.value.map(() => [])
    checked.value = questions.value.map(() => false)
    currentIndex.value = 0
    finished.value = false
    recorded.value = false
    return true
  }

  function startPack(slug: string): boolean {
    const meta = getQuizBySlug(slug)
    if (!meta) return false
    return start({
      id: meta.slug,
      name: meta.name,
      kind: 'quiz',
      questions: meta.questions,
      notes: [],
      images: [],
      retryPath: `/quiz/${meta.slug}`,
    })
  }

  function startTopic(topicId: string): boolean {
    const topic = getTopicById(topicId)
    if (!topic) return false
    const details = [topic.sectionTitle, topic.author, topic.year].filter(
      (value): value is string => Boolean(value),
    )
    return start({
      id: `topic:${topic.id}`,
      name: topic.title,
      kind: 'topic',
      questions: buildTopicQuestions(topic),
      notes: details,
      images: topic.imageUrl
        ? [{ src: topic.imageUrl, alt: topic.title, caption: topic.title }]
        : [],
      retryPath: `/topic/${topic.id}`,
    })
  }

  function startExamSimulation(selection?: ExamSelection): boolean {
    const picked = selection ?? pickExamTopics()
    if (!picked) return false
    const drawn = [picked.architecture, picked.painting]
    return start({
      id: 'exam',
      name: 'Exam simulation',
      kind: 'exam',
      questions: buildExamQuestions(picked),
      notes: [
        `${picked.architecture.sectionTitle}: ${picked.architecture.title}`,
        `${picked.painting.sectionTitle}: ${picked.painting.title}`,
      ],
      images: drawn
        .filter((topic) => Boolean(topic.imageUrl))
        .map((topic) => ({
          src: topic.imageUrl,
          alt: topic.title,
          caption: topic.title,
        })),
      retryPath: '/exam',
    })
  }

  function startMistakes(): boolean {
    const questionsToRepeat = mistakes.questions()
    if (questionsToRepeat.length === 0) return false
    return start({
      id: 'mistakes',
      name: 'Work on mistakes',
      kind: 'mistakes',
      questions: questionsToRepeat,
      notes: [],
      images: [],
      retryPath: '/mistakes',
    })
  }

  /** Review only the questions missed in the session that just finished. */
  function startMistakesFromLastAttempt(): boolean {
    const wrongQuestions = results.value
      .filter((result) => !result.correct)
      .map((result) => result.question)
    if (wrongQuestions.length === 0) return false

    const previous = source.value
    return start({
      id: 'mistakes',
      name: 'Work on mistakes',
      kind: 'mistakes',
      questions: wrongQuestions,
      notes: previous?.notes ?? [],
      images: previous?.images ?? [],
      retryPath: '/result-mistakes',
    })
  }

  function selectOption(option: string) {
    const q = questions.value[currentIndex.value]
    if (!q || finished.value) return
    if (checked.value[currentIndex.value]) return
    const current = answers.value[currentIndex.value] ?? []
    let next: string[]
    if (q.mode === 's') {
      next = current.includes(option) ? [] : [option]
    } else {
      next = current.includes(option)
        ? current.filter((o) => o !== option)
        : [...current, option]
    }
    answers.value = answers.value.map((a, i) => (i === currentIndex.value ? next : a))
    // Single-choice questions are graded the moment they are picked.
    if (q.mode === 's' && next.length > 0) {
      checkCurrent()
    }
  }

  function checkCurrent() {
    if (finished.value) return
    const index = currentIndex.value
    if (checked.value[index]) return
    if ((answers.value[index] ?? []).length === 0) return
    checked.value = checked.value.map((c, i) => (i === index ? true : c))
  }

  function isQuestionAnswered(index: number): boolean {
    return (answers.value[index] ?? []).length > 0
  }

  function isQuestionChecked(index: number): boolean {
    return checked.value[index] ?? false
  }

  function next() {
    if (finished.value) return
    const index = currentIndex.value
    if (!isQuestionAnswered(index)) return
    if (!isQuestionChecked(index)) return
    if (index < total.value - 1) {
      currentIndex.value++
    } else {
      finish()
    }
  }

  function back() {
    if (finished.value || currentIndex.value === 0) return
    currentIndex.value--
  }

  function goTo(index: number) {
    if (finished.value || index < 0 || index >= total.value) return
    currentIndex.value = index
  }

  function finish() {
    if (finished.value || !source.value) return
    finished.value = true
    if (!recorded.value) {
      recorded.value = true
      stats.record(source.value.id, correctCount.value, total.value)
      mistakes.record(results.value, source.value.name)
    }
  }

  function restart() {
    if (!source.value) return
    if (source.value.retryPath === '/mistakes') {
      startMistakes()
      return
    }
    start(source.value)
  }

  function exit() {
    source.value = null
    questions.value = []
    answers.value = []
    checked.value = []
    currentIndex.value = 0
    finished.value = false
    recorded.value = false
  }

  return {
    source,
    quiz,
    kind,
    notes,
    images,
    retryPath,
    questions,
    answers,
    currentIndex,
    finished,
    total,
    currentQuestion,
    selected,
    answeredCount,
    checkedCount,
    progress,
    isLast,
    isCurrentQuestionChecked,
    currentResult,
    checkedCorrectCount,
    results,
    correctCount,
    pct,
    start,
    startPack,
    startTopic,
    startExamSimulation,
    startMistakes,
    startMistakesFromLastAttempt,
    selectOption,
    checkCurrent,
    isQuestionAnswered,
    isQuestionChecked,
    next,
    back,
    goTo,
    finish,
    restart,
    exit,
  }
})
