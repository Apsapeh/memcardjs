<script setup lang="ts">
import { RouterLink, RouterView } from 'vue-router'
</script>

<template>
  <div class="app-shell">
    <header class="app-header">
      <RouterLink to="/" class="brand">
        <span class="brand-mark">M</span>
        MemCard
      </RouterLink>
      <nav class="nav">
        <RouterLink to="/" class="nav-link" exact-active-class="router-link-active">Home</RouterLink>
        <RouterLink to="/topics" class="nav-link">Topics</RouterLink>
        <RouterLink to="/exam" class="nav-link">Exam</RouterLink>
        <RouterLink to="/stats" class="nav-link">Stats</RouterLink>
      </nav>
    </header>
    <main>
      <RouterView />
    </main>
  </div>
</template>
