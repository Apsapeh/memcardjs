import type {
  ExamFile,
  ExamMeta,
  ExamTopicMeta,
  QuizQuestion,
} from '@/types'
import { dedupeQuestions } from '@/lib/quiz'

const modules = import.meta.glob('../../data/exam/*.json', {
  eager: true,
  import: 'default',
}) as Record<string, ExamFile>

const imageModules = import.meta.glob('../../data/exam/res/art/*.{png,webp}', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>

const imageUrls = new Map<string, string>()
for (const [path, url] of Object.entries(imageModules)) {
  const name = path.split('/').pop()
  if (name) imageUrls.set(name, url)
}

/** Resolve a JSON image reference to the URL emitted by Vite. */
export function resolveTopicImage(path: string | undefined): string {
  if (!path) return ''
  const name = path.split('/').pop() ?? ''
  return imageUrls.get(name) ?? path
}

export const exams: ExamMeta[] = Object.entries(modules)
  .map(([path, file]) => ({
    ...file,
    id: path.replace(/^.*\/([^/]+)\.json$/, '$1'),
  }))
  .sort((a, b) => a.name.localeCompare(b.name))

/** Every topic from every exam pack, enriched with its section/exam names. */
export const examTopics: ExamTopicMeta[] = exams.flatMap((exam) =>
  exam.sections.flatMap((section) =>
    section.topics.map((topic) => ({
      ...topic,
      sectionId: section.id,
      sectionTitle: section.title,
      examId: exam.id,
      examTitle: exam.name,
      imageUrl: resolveTopicImage(topic.image),
    })),
  ),
)

const topicIndex = new Map(examTopics.map((topic) => [topic.id, topic]))

export function getTopicById(id: string): ExamTopicMeta | undefined {
  return topicIndex.get(id)
}

/** Questions of a topic: the topic's own quiz + its exam-question quizzes. */
export function buildTopicQuestions(topic: ExamTopicMeta): QuizQuestion[] {
  const exam = exams.find((e) => e.id === topic.examId)
  const questionIds = topic.examQuestions ?? []
  const extra = questionIds.flatMap((id) => exam?.examQuestions[id]?.quiz ?? [])
  return dedupeQuestions([...topic.quiz, ...extra])
}

export interface ExamSelection {
  architecture: ExamTopicMeta
  painting: ExamTopicMeta
}

function randomItem<T>(items: T[]): T | undefined {
  if (items.length === 0) return undefined
  return items[Math.floor(Math.random() * items.length)]
}

function topicsOfSection(sectionId: string | undefined): ExamTopicMeta[] {
  if (!sectionId) return []
  return examTopics.filter((topic) => topic.sectionId === sectionId)
}

/**
 * Draw one architecture topic and one painting topic for an exam simulation.
 * Falls back to the first two sections when the expected section ids are missing.
 */
export function pickExamTopics(): ExamSelection | null {
  const sectionIds = exams[0]?.sections.map((section) => section.id) ?? []
  const architectureId =
    sectionIds.find((id) => id === 'architecture') ?? sectionIds[0]
  const paintingId =
    sectionIds.find((id) => id === 'painting') ??
    sectionIds.find((id) => id !== architectureId)

  const architecture = randomItem(topicsOfSection(architectureId))
  const painting = randomItem(topicsOfSection(paintingId))

  if (!architecture || !painting || architecture.id === painting.id) return null
  return { architecture, painting }
}

/** Combined exam questions for the drawn pair (deduplicated). */
export function buildExamQuestions(selection: ExamSelection): QuizQuestion[] {
  return dedupeQuestions([
    ...buildTopicQuestions(selection.architecture),
    ...buildTopicQuestions(selection.painting),
  ])
}
