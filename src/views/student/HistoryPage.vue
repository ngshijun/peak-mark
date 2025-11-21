<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import MainLayout from '@/components/layout/MainLayout.vue'
import SessionHistory from '@/components/student/SessionHistory.vue'
import SessionReview from '@/components/student/SessionReview.vue'

const router = useRouter()
const selectedSessionId = ref<string | null>(null)

function handleViewSession(sessionId: string) {
  selectedSessionId.value = sessionId
}

function handleResumeSession(sessionId: string) {
  // Navigate to practice page with the session ID as a query parameter
  router.push({ path: '/student/practice', query: { resumeSessionId: sessionId } })
}

function handleBack() {
  selectedSessionId.value = null
}
</script>

<template>
  <MainLayout
    breadcrumb-home="/student"
    breadcrumb-home-label="Student Dashboard"
    :breadcrumb-current="selectedSessionId ? 'Session Review' : 'Past Sessions'"
  >
    <SessionReview v-if="selectedSessionId" :session-id="selectedSessionId" @back="handleBack" />
    <SessionHistory
      v-else
      @view-session="handleViewSession"
      @resume-session="handleResumeSession"
    />
  </MainLayout>
</template>
