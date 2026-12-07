<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { useQuizStore } from '@/stores/quiz'

const store = useQuizStore()
const router = useRouter()

const hasSession = computed(() => store.quiz !== null && store.total > 0)
const results = computed(() => store.results)
const wrongCount = computed(() => results.value.filter((result) => !result.correct).length)

function retry() {
  router.push(store.retryPath)
}

const retryLabel = computed(() => (store.kind === 'exam' ? '🎲 New exam' : '↻ Take again'))

function reviewMark(r: { correct: boolean; selected: string[] }): string {
  return r.correct ? 'Correct' : r.selected.length === 0 ? 'Skipped' : 'Wrong'
}
</script>

<template>
  <section v-if="!hasSession" class="empty-state">
    <h2>No session yet</h2>
    <p class="muted">Take a quiz first to see results.</p>
    <RouterLink to="/" class="btn btn-secondary">Back to home</RouterLink>
  </section>

  <section v-else>
    <div class="card score-hero">
      <div class="score-pct">{{ store.pct }}%</div>
      <div class="score-detail">
        {{ store.correctCount }} of {{ store.total }} questions correct
      </div>
      <div class="score-detail muted">{{ store.quiz?.name }}</div>
    </div>

    <div class="results-actions">
      <button class="btn btn-primary" @click="retry">{{ retryLabel }}</button>
      <RouterLink v-if="wrongCount" to="/result-mistakes" class="btn btn-secondary">
        🛠️ Work on mistakes ({{ wrongCount }})
      </RouterLink>
      <RouterLink to="/" class="btn btn-secondary">Home</RouterLink>
      <RouterLink to="/stats" class="btn btn-secondary">Stats</RouterLink>
    </div>

    <h3 class="section-title">Review</h3>
    <ul class="review-list">
      <li
        v-for="(r, i) in results"
        :key="i"
        class="card review-item"
        :class="r.correct ? 'good' : 'bad'"
      >
        <div class="review-question">
          {{ i + 1 }}. {{ r.question.question }}
          <span class="review-mark" :class="r.correct ? 'good' : 'bad'">
            {{ reviewMark(r) }}
          </span>
        </div>
        <div class="review-answer">
          <span v-if="r.selected.length">You chose: {{ r.selected.join(', ') }}</span>
          <span v-else>No answer</span>
          <br />
          Correct: {{ r.question.rightAnswers.join(', ') }}
        </div>
      </li>
    </ul>
  </section>
</template>
