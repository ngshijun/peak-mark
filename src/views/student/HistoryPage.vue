<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import SessionHistory from '@/components/student/SessionHistory.vue'
import SessionFilter from '@/components/shared/SessionFilter.vue'

const router = useRouter()

// Filter state
const filterSubjectId = ref<string | null>(null)
const filterTopicId = ref<string | null>(null)

function handleViewSession(sessionId: string) {
  router.push(`/student/history/${sessionId}`)
}

function handleResumeSession(sessionId: string) {
  router.push({ path: '/student/practice', query: { resumeSessionId: sessionId } })
}
</script>

<template>
  <div class="space-y-6">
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
</template>
