<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useStatsStore } from '@/stores/stats'
import { quizzes } from '@/data/quizzes'
import { examTopics } from '@/lib/exam'
import type { QuizStats } from '@/types'
import {
  getQuizStats,
  bestPct,
  lastPct,
  avgPct,
  averageAccuracy,
} from '@/lib/stats'

const stats = useStatsStore()

onMounted(() => stats.reload())

interface StatRow {
  slug: string
  name: string
  stats: QuizStats | undefined
  attempts: number
  best: number
  last: number
  avg: number
  accuracy: number
}

function toRow(slug: string, name: string): StatRow {
  const s = getQuizStats(stats.data, slug)
  return {
    slug,
    name,
    stats: s,
    attempts: s?.attempts.length ?? 0,
    best: bestPct(s),
    last: lastPct(s),
    avg: avgPct(s),
    accuracy: averageAccuracy(stats.data, slug),
  }
}

const packRows = computed<StatRow[]>(() =>
  quizzes.map((q) => toRow(q.slug, q.name)),
)

const examRows = computed<StatRow[]>(() => {
  const topicRows = examTopics
    .map((topic) => toRow(`topic:${topic.id}`, topic.title))
    .filter((row) => row.attempts > 0)
  const modeRows = [
    toRow('exam', 'Exam simulation'),
    toRow('mistakes', 'Work on mistakes'),
  ].filter((row) => row.attempts > 0)
  return [...topicRows, ...modeRows]
})

const allRows = computed(() => [...packRows.value, ...examRows.value])

const overall = computed(() => {
  let attempts = 0
  let correct = 0
  let total = 0
  for (const row of allRows.value) {
    const s = row.stats
    if (!s) continue
    attempts += s.attempts.length
    correct += s.totalCorrect
    total += s.totalQuestions
  }
  return {
    attempts,
    correct,
    total,
    accuracy: total > 0 ? Math.round((correct / total) * 100) : 0,
    best: allRows.value.length ? Math.max(...allRows.value.map((r) => r.best)) : 0,
  }
})

const recentAttempts = computed(() => {
  const all = allRows.value.flatMap((r) =>
    r.stats?.attempts.map((a) => ({ slug: r.slug, quizName: r.name, ...a })) ?? [],
  )
  return all.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 12)
})

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleString()
  } catch {
    return iso
  }
}

function clearOne(slug: string, name: string) {
  if (window.confirm(`Clear all stats for "${name}"?`)) {
    stats.clear(slug)
  }
}

function clearAll() {
  if (window.confirm('Clear all quiz stats? This cannot be undone.')) {
    stats.clear()
  }
}
</script>

<template>
  <section>
    <div class="section-title">Statistics</div>

    <div class="stat-tiles">
      <div class="card stat-tile">
        <div class="value">{{ overall.attempts }}</div>
        <div class="label">Attempts</div>
      </div>
      <div class="card stat-tile">
        <div class="value">{{ overall.accuracy }}%</div>
        <div class="label">Accuracy</div>
      </div>
      <div class="card stat-tile">
        <div class="value">{{ overall.best }}%</div>
        <div class="label">Best quiz score</div>
      </div>
      <div class="card stat-tile">
        <div class="value">{{ overall.correct }}/{{ overall.total }}</div>
        <div class="label">Correct</div>
      </div>
    </div>

    <h3 class="section-title" style="font-size: 1.1rem">Per quiz</h3>

    <div v-for="row in packRows" :key="row.slug" class="card stat-card">
      <div class="stat-card-head">
        <h3>{{ row.name }}</h3>
        <button
          v-if="row.attempts"
          class="btn btn-danger btn-sm"
          @click="clearOne(row.slug, row.name)"
        >Clear</button>
      </div>

      <div v-if="row.attempts === 0" class="muted" style="font-size: 0.85rem">No attempts yet.</div>

      <template v-else>
        <div class="bar-track">
          <div class="bar-fill" :style="{ width: row.avg + '%' }"></div>
        </div>
        <div class="stat-row">
          <span>Attempts <strong>{{ row.attempts }}</strong></span>
          <span>Best <strong>{{ row.best }}%</strong></span>
          <span>Last <strong>{{ row.last }}%</strong></span>
          <span>Avg <strong>{{ row.avg }}%</strong></span>
          <span>Accuracy <strong>{{ row.accuracy }}%</strong></span>
        </div>
        <div class="muted" style="font-size: 0.78rem; margin-top: 0.4rem">
          {{ row.stats?.totalCorrect }}/{{ row.stats?.totalQuestions }} answers correct
        </div>
      </template>
    </div>

    <template v-if="examRows.length">
      <h3 class="section-title" style="font-size: 1.1rem; margin-top: 1.25rem">Exam preparation</h3>

      <div v-for="row in examRows" :key="row.slug" class="card stat-card">
        <div class="stat-card-head">
          <h3>{{ row.name }}</h3>
          <button class="btn btn-danger btn-sm" @click="clearOne(row.slug, row.name)">Clear</button>
        </div>

        <div class="bar-track">
          <div class="bar-fill" :style="{ width: row.avg + '%' }"></div>
        </div>
        <div class="stat-row">
          <span>Attempts <strong>{{ row.attempts }}</strong></span>
          <span>Best <strong>{{ row.best }}%</strong></span>
          <span>Last <strong>{{ row.last }}%</strong></span>
          <span>Avg <strong>{{ row.avg }}%</strong></span>
          <span>Accuracy <strong>{{ row.accuracy }}%</strong></span>
        </div>
        <div class="muted" style="font-size: 0.78rem; margin-top: 0.4rem">
          {{ row.stats?.totalCorrect }}/{{ row.stats?.totalQuestions }} answers correct
        </div>
      </div>
    </template>

    <h3 class="section-title" style="font-size: 1.1rem">Recent attempts</h3>

    <div v-if="recentAttempts.length === 0" class="empty-state">No attempts yet.</div>

    <ul class="review-list" v-else>
      <li v-for="(a, i) in recentAttempts" :key="i" class="card review-item" :class="a.pct >= 70 ? 'good' : 'bad'">
        <div class="review-question">{{ a.quizName }}</div>
        <div class="review-answer">
          {{ formatDate(a.date) }} · {{ a.correct }}/{{ a.total }} correct ({{ a.pct }}%)
        </div>
      </li>
    </ul>

    <div class="results-actions" style="margin-top: 1.25rem">
      <button class="btn btn-danger" @click="clearAll">Clear all stats</button>
    </div>
  </section>
</template>
