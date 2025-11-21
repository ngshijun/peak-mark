<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import MainLayout from '@/components/layout/MainLayout.vue'
import SessionHistory from '@/components/student/SessionHistory.vue'
import SessionReview from '@/components/student/SessionReview.vue'
import SessionFilter from '@/components/shared/SessionFilter.vue'

const router = useRouter()
const selectedSessionId = ref<string | null>(null)

// Filter state
const filterSubjectId = ref<string | null>(null)
const filterTopicId = ref<string | null>(null)

function handleViewSession(sessionId: string) {
  selectedSessionId.value = sessionId
}

function handleResumeSession(sessionId: string) {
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
    <div v-else class="space-y-6">
      <SessionFilter
        v-model:model-subject-id="filterSubjectId"
        v-model:model-topic-id="filterTopicId"
      />
      <SessionHistory
        :filter-subject-id="filterSubjectId"
        :filter-topic-id="filterTopicId"
        @view-session="handleViewSession"
        @resume-session="handleResumeSession"
      />
    </div>
  </MainLayout>
</template>
