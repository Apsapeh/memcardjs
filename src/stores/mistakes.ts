import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { MistakeData, QuizQuestion } from '@/types'
import {
  loadMistakes,
  saveMistakes,
  recordMistakeResults,
  mistakeQuestions,
  clearMistakeData,
  type AnswerOutcome,
} from '@/lib/mistakes'

export const useMistakesStore = defineStore('mistakes', () => {
  const data = ref<MistakeData>(loadMistakes())

  const count = computed(() => Object.keys(data.value.entries).length)

  function reload() {
    data.value = loadMistakes()
  }

  function questions(): QuizQuestion[] {
    return mistakeQuestions(data.value)
  }

  function record(results: AnswerOutcome[], source: string) {
    const next = recordMistakeResults(data.value, results, source)
    saveMistakes(next)
    data.value = next
  }

  function clear() {
    const next = clearMistakeData()
    saveMistakes(next)
    data.value = next
  }

  return { data, count, reload, questions, record, clear }
})
