<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import { useRoute, useRouter, RouterLink } from 'vue-router'
import { useQuizStore } from '@/stores/quiz'
import { useMistakesStore } from '@/stores/mistakes'

const route = useRoute()
const router = useRouter()
const store = useQuizStore()
const mistakes = useMistakesStore()

type LoadError = '' | 'not-found' | 'no-exam' | 'empty-mistakes' | 'no-attempt-mistakes'

const loadError = ref<LoadError>('')

const quizRoutes = new Set(['quiz', 'topic', 'exam', 'mistakes', 'result-mistakes'])

function loadSession() {
  const routeName = String(route.name ?? '')
  if (!quizRoutes.has(routeName)) return
  loadError.value = ''

  if (routeName === 'quiz') {
    if (!store.startPack(String(route.params.slug ?? ''))) loadError.value = 'not-found'
  } else if (routeName === 'topic') {
    if (!store.startTopic(String(route.params.topicId ?? ''))) loadError.value = 'not-found'
  } else if (routeName === 'exam') {
    if (!store.startExamSimulation()) loadError.value = 'no-exam'
  } else if (routeName === 'mistakes') {
    mistakes.reload()
    if (!store.startMistakes()) loadError.value = 'empty-mistakes'
  } else if (routeName === 'result-mistakes') {
    if (!store.startMistakesFromLastAttempt()) loadError.value = 'no-attempt-mistakes'
  }

  if (!loadError.value && store.finished) router.push('/results')
}

onMounted(loadSession)
watch(() => route.fullPath, loadSession)

const errorTitle = computed(() => {
  if (loadError.value === 'not-found') return 'Quiz not found'
  if (loadError.value === 'no-exam') return 'No exam data'
  if (loadError.value === 'no-attempt-mistakes') return 'No mistakes in this attempt'
  return 'Nothing to review'
})

const errorText = computed(() => {
  if (loadError.value === 'not-found') return "This quiz doesn't exist or is not configured."
  if (loadError.value === 'no-exam') return 'Exam data is missing or has no topics to draw from.'
  if (loadError.value === 'no-attempt-mistakes') {
    return 'You answered every question correctly in the last attempt — nothing to review.'
  }
  return "You have no saved mistakes yet. Take a quiz first — wrong answers will appear here."
})

function finishQuiz() {
  store.finish()
  if (store.finished) {
    router.push('/results')
  }
}

const question = computed(() => store.currentQuestion)
const answered = computed(() => store.selected.length > 0)
const checked = computed(() => store.isCurrentQuestionChecked)
const result = computed(() => store.currentResult)
const current = computed(() => store.currentIndex + 1)
const total = computed(() => store.total)

const kindLabel = computed(() => {
  if (store.kind === 'quiz') return 'Quiz pack'
  if (store.kind === 'topic') return 'Topic practice'
  if (store.kind === 'exam') return 'Exam simulation'
  if (store.kind === 'mistakes') return 'Work on mistakes'
  return ''
})

const missedCorrect = computed(() => {
  if (!checked.value || !question.value) return []
  return question.value.rightAnswers.filter((option) => !store.selected.includes(option))
})

function isPicked(option: string) {
  return store.selected.includes(option)
}

function isCorrectOption(option: string) {
  return question.value?.rightAnswers.includes(option) ?? false
}

function optionClass(option: string) {
  if (!checked.value) return isPicked(option) ? 'selected' : ''
  if (isCorrectOption(option)) return isPicked(option) ? 'correct' : 'correct-missed'
  if (isPicked(option)) return 'wrong'
  return ''
}

function optionMark(option: string) {
  if (!checked.value) return isPicked(option) ? '✓' : ''
  if (isCorrectOption(option)) return '✓'
  if (isPicked(option)) return '✗'
  return ''
}
</script>

<template>
  <section v-if="loadError" class="empty-state">
    <h2>{{ errorTitle }}</h2>
    <p class="muted">{{ errorText }}</p>
    <div class="results-actions" style="padding-bottom: 0">
      <RouterLink to="/" class="btn btn-secondary">Back to home</RouterLink>
      <RouterLink v-if="loadError === 'empty-mistakes'" to="/topics" class="btn btn-primary">
        Browse topics
      </RouterLink>
      <RouterLink v-if="loadError === 'no-attempt-mistakes'" to="/results" class="btn btn-secondary">
        Back to results
      </RouterLink>
    </div>
  </section>

  <section v-else-if="!question" class="empty-state">
    <p class="muted">Loading quiz…</p>
  </section>

  <section v-else>
    <div class="session-head">
      <div>
        <div class="session-kind">{{ kindLabel }}</div>
        <h2 class="session-name">{{ store.quiz?.name }}</h2>
      </div>
    </div>
    <ul v-if="store.notes.length" class="session-notes">
      <li v-for="note in store.notes" :key="note">{{ note }}</li>
    </ul>

    <div
      v-if="store.images.length"
      class="session-images"
      :class="{ 'session-images-pair': store.images.length > 1 }"
    >
      <figure v-for="image in store.images" :key="image.src" class="session-image">
        <img :src="image.src" :alt="image.alt" loading="lazy" decoding="async" />
        <figcaption v-if="image.caption">{{ image.caption }}</figcaption>
      </figure>
    </div>

    <div class="progress-track" role="progressbar" :aria-valuenow="current" :aria-valuemax="total">
      <div class="progress-bar" :style="{ width: (current / total * 100) + '%' }"></div>
    </div>
    <div class="progress-label">
      Question {{ current }} of {{ total }} · {{ store.checkedCount }}/{{ total }} checked
      · {{ store.checkedCorrectCount }} correct
    </div>

    <div class="question-label">{{ question.mode === 's' ? 'Single choice' : 'Multiple choice' }}</div>
    <h2 class="question-text">{{ question.question }}</h2>
    <p class="mode-hint">
      {{ question.mode === 's' ? 'Choose one answer' : 'Select all answers that apply' }}
    </p>

    <ul class="options" :class="{ 'mode-multi': question.mode === 'a' }">
      <li v-for="option in question.options" :key="option">
        <button
          class="option-btn"
          :class="optionClass(option)"
          :disabled="checked"
          :aria-pressed="store.selected.includes(option)"
          @click="store.selectOption(option)"
        >
          <span class="option-mark">{{ optionMark(option) }}</span>
          <span>{{ option }}</span>
        </button>
      </li>
    </ul>

    <div
      v-if="checked && result"
      class="result-banner"
      :class="result.correct ? 'good' : 'bad'"
      role="status"
    >
      <span class="result-icon">{{ result.correct ? '✅' : '❌' }}</span>
      <div class="result-text">
        <strong>{{ result.correct ? 'Correct!' : 'Wrong' }}</strong>
        <span v-if="result.correct">
          {{ question.mode === 's' ? 'Exactly right.' : 'All correct answers picked.' }}
        </span>
        <span v-else>
          <template v-if="question.rightAnswers.length === 1">
            Correct answer: <b>{{ question.rightAnswers[0] }}</b>
          </template>
          <template v-else>
            Correct answers: <b>{{ question.rightAnswers.join(' · ') }}</b>
          </template>
          <span v-if="store.selected.length" class="result-you-chose">
            · You chose: <b>{{ store.selected.join(' · ') }}</b>
          </span>
        </span>
        <span v-if="missedCorrect.length" class="result-missed-hint">
          Dashed border marks correct answers you didn't select.
        </span>
      </div>
    </div>

    <div class="quiz-nav">
      <button class="btn btn-secondary" :disabled="store.currentIndex === 0" @click="store.back()">← Back</button>
      <div class="quiz-nav-actions">
        <button
          v-if="!checked"
          class="btn btn-primary"
          :disabled="!answered"
          @click="store.checkCurrent()"
        >Check answer</button>
        <button
          v-else-if="!store.isLast"
          class="btn btn-primary"
          @click="store.next()"
        >Next →</button>
        <button
          v-else
          class="btn btn-primary"
          @click="finishQuiz"
        >Finish ✓</button>
      </div>
    </div>

    <p v-if="store.isLast" class="muted center-wrap" style="margin-top: 0.75rem">
      Last question — finish to see your results
    </p>
  </section>
</template>
