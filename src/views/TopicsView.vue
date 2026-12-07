<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import type { ExamSection, ExamTopicMeta } from '@/types'
import { exams, examTopics, buildTopicQuestions } from '@/lib/exam'

const exam = exams[0]

interface TopicRow {
  topic: ExamTopicMeta
  questions: number
}

interface SectionGroup {
  section: ExamSection
  topics: TopicRow[]
}

const groups = computed<SectionGroup[]>(() => {
  if (!exam) return []
  return exam.sections.map((section) => ({
    section,
    topics: section.topics
      .map((topic) => examTopics.find((meta) => meta.id === topic.id))
      .filter((meta): meta is ExamTopicMeta => Boolean(meta))
      .map((topic) => ({ topic, questions: buildTopicQuestions(topic).length })),
  }))
})

function subtitle(topic: ExamTopicMeta): string {
  return [topic.author, topic.year].filter(Boolean).join(' · ')
}
</script>

<template>
  <section>
    <h2 class="section-title">Exam topics</h2>
    <p class="muted" style="margin-top: 0">
      <template v-if="exam">
        {{ exam.name }}. Pick a topic to practise its questions together with the related exam questions.
      </template>
      <template v-else>No exam data found. Add a JSON file to <code>data/exam/</code>.</template>
    </p>

    <div class="results-actions" style="justify-content: flex-start; padding-bottom: 1.25rem">
      <RouterLink to="/exam" class="btn btn-primary">🎲 Exam simulation</RouterLink>
      <RouterLink to="/mistakes" class="btn btn-secondary">Work on mistakes</RouterLink>
    </div>

    <div v-for="group in groups" :key="group.section.id" class="topic-section">
      <h3 class="section-title" style="font-size: 1.1rem">{{ group.section.title }}</h3>
      <div class="topic-grid">
        <article v-for="row in group.topics" :key="row.topic.id" class="card topic-card">
          <img
            v-if="row.topic.imageUrl"
            class="topic-thumb"
            :src="row.topic.imageUrl"
            :alt="row.topic.title"
            loading="lazy"
            decoding="async"
          />
          <div class="topic-card-main">
            <h4>{{ row.topic.title }}</h4>
            <div class="quiz-card-meta">
              <span v-if="subtitle(row.topic)">{{ subtitle(row.topic) }} · </span>
              {{ row.questions }} questions
            </div>
          </div>
          <details v-if="row.topic.theory?.length" class="topic-theory">
            <summary>Theory ({{ row.topic.theory.length }})</summary>
            <ul>
              <li v-for="(point, i) in row.topic.theory" :key="i">{{ point }}</li>
            </ul>
          </details>
          <RouterLink :to="`/topic/${row.topic.id}`" class="btn btn-primary btn-sm topic-start">
            Practise →
          </RouterLink>
        </article>
      </div>
    </div>

    <p v-if="groups.length === 0" class="empty-state">
      No topics found. Add exam data to <code>data/exam/</code>.
    </p>
  </section>
</template>
