import { createRouter, createWebHashHistory } from 'vue-router'
import type { RouteRecordRaw } from 'vue-router'

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    name: 'home',
    component: () => import('@/views/HomeView.vue'),
  },
  {
    path: '/quiz/:slug',
    name: 'quiz',
    component: () => import('@/views/QuizView.vue'),
  },
  {
    path: '/topics',
    name: 'topics',
    component: () => import('@/views/TopicsView.vue'),
  },
  {
    path: '/topic/:topicId',
    name: 'topic',
    component: () => import('@/views/QuizView.vue'),
  },
  {
    path: '/exam',
    name: 'exam',
    component: () => import('@/views/QuizView.vue'),
  },
  {
    path: '/mistakes',
    name: 'mistakes',
    component: () => import('@/views/QuizView.vue'),
  },
  {
    path: '/result-mistakes',
    name: 'result-mistakes',
    component: () => import('@/views/QuizView.vue'),
  },
  {
    path: '/results',
    name: 'results',
    component: () => import('@/views/ResultsView.vue'),
  },
  {
    path: '/stats',
    name: 'stats',
    component: () => import('@/views/StatsView.vue'),
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: '/',
  },
]

export const router = createRouter({
  // Hash history: works on GitHub Pages without server-side rewrites.
  history: createWebHashHistory(),
  routes,
})
