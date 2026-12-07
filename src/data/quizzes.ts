import type { QuizFile, QuizMeta } from '@/types'

const modules = import.meta.glob('../../data/quiz/*.json', {
  eager: true,
  import: 'default',
}) as Record<string, QuizFile>

export const quizzes: QuizMeta[] = Object.entries(modules)
  .map(([path, file]) => {
    const slug = path.replace(/^.*\/([^/]+)\.json$/, '$1')
    return { ...file, id: slug, slug }
  })
  .sort((a, b) => a.name.localeCompare(b.name))

export function getQuizBySlug(slug: string): QuizMeta | undefined {
  return quizzes.find((q) => q.slug === slug)
}
