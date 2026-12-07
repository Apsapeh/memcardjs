import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { StatsData } from '@/types'
import {
  loadStats,
  saveStats,
  recordAttempt,
  clearStats,
} from '@/lib/stats'

export const useStatsStore = defineStore('stats', () => {
  const data = ref<StatsData>(loadStats())

  function reload() {
    data.value = loadStats()
  }

  function record(slug: string, correct: number, total: number) {
    const next = recordAttempt(data.value, slug, correct, total)
    saveStats(next)
    data.value = next
  }

  function clear(slug?: string) {
    const next = clearStats(slug)
    saveStats(next)
    data.value = next
  }

  return { data, reload, record, clear }
})
