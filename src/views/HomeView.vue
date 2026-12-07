<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { RouterLink } from 'vue-router'
import { quizzes } from '@/data/quizzes'
import { useStatsStore } from '@/stores/stats'
import { useMistakesStore } from '@/stores/mistakes'
import { examTopics, exams } from '@/lib/exam'
import { getQuizStats, bestPct, lastPct, avgPct, averageAccuracy } from '@/lib/stats'

const stats = useStatsStore()
const mistakes = useMistakesStore()

onMounted(() => {
  stats.reload()
  mistakes.reload()
})

const topicCount = computed(() => (exams.length ? examTopics.length : 0))

const rows = computed(() =>
  quizzes.map((q) => {
    const s = getQuizStats(stats.data, q.slug)
    return {
      quiz: q,
      stats: s,
      best: bestPct(s),
      last: lastPct(s),
      avg: avgPct(s),
      accuracy: averageAccuracy(stats.data, q.slug),
      attempts: s?.attempts.length ?? 0,
    }
  }),
)

function questionCount(q: { questions: unknown[] }): number {
  return q.questions.length
}
</script>

<template>
  <section>
    <h2 class="section-title">Exam preparation</h2>
    <p class="muted" style="margin-top: 0">Build up topic by topic, then simulate the real exam.</p>

    <div class="mode-grid">
      <RouterLink to="/topics" class="card mode-card">
        <span class="mode-icon">📚</span>
        <h3>Topics</h3>
        <p>All exam topics in one list. Pick one and practise its questions.</p>
        <span class="mode-meta">{{ topicCount }} topics</span>
      </RouterLink>

      <RouterLink to="/exam" class="card mode-card">
        <span class="mode-icon">🎲</span>
        <h3>Exam simulation</h3>
        <p>One random architecture topic and one random painting topic.</p>
        <span class="mode-meta">Random pair</span>
      </RouterLink>

      <RouterLink to="/mistakes" class="card mode-card" :class="{ 'mode-card-empty': mistakes.count === 0 }">
        <span class="mode-icon">🛠️</span>
        <h3>Work on mistakes</h3>
        <p>Repeat the questions you answered wrong until they stick.</p>
        <span class="mode-meta">
          {{ mistakes.count === 0 ? 'No saved mistakes yet' : `${mistakes.count} to review` }}
        </span>
      </RouterLink>
    </div>

    <h2 class="section-title" style="margin-top: 2rem">Quiz packs</h2>
    <p class="muted" style="margin-top: 0">Pick a pack to start. Your results are saved locally.</p>

    <div class="quiz-grid">
      <RouterLink
        v-for="row in rows"
        :key="row.quiz.slug"
        :to="`/quiz/${row.quiz.slug}`"
        class="card quiz-card"
      >
        <h3>{{ row.quiz.name }}</h3>
        <div class="quiz-card-meta">
          {{ questionCount(row.quiz) }} questions ·
          {{ row.quiz.questions.filter((q) => q.mode === 's').length }} single ·
          {{ row.quiz.questions.filter((q) => q.mode === 'a').length }} multiple
        </div>
        <div class="quiz-stats-line">
          <span>Attempts <strong>{{ row.attempts }}</strong></span>
          <span>Best <strong>{{ row.best }}%</strong></span>
          <span>Last <strong>{{ row.attempts ? row.last + '%' : '—' }}</strong></span>
        </div>
        <div class="quiz-stats-line">
          <span>Avg <strong>{{ row.attempts ? row.avg + '%' : '—' }}</strong></span>
          <span>Accuracy <strong>{{ row.attempts ? row.accuracy + '%' : '—' }}</strong></span>
        </div>
      </RouterLink>
    </div>

    <p class="empty-state" v-if="rows.length === 0">
      No quizzes found. Add a JSON file to <code>data/quiz/</code>.
    </p>
  </section>
</template>
