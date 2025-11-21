<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import MainLayout from '@/components/layout/MainLayout.vue'
import TopicBrowser from '@/components/student/TopicBrowser.vue'
import PracticeSession from '@/components/student/PracticeSession.vue'

const route = useRoute()
const activeSessionTopicId = ref<string | null>(null)
const activeSessionId = ref<string | null>(null)

function handleStartSession(topicId: string) {
  activeSessionTopicId.value = topicId
  activeSessionId.value = null
}

function handleResumeSession(sessionId: string) {
  activeSessionId.value = sessionId
  activeSessionTopicId.value = null
}

function handleSessionComplete() {
  activeSessionTopicId.value = null
  activeSessionId.value = null
}

function handleSessionCancel() {
  activeSessionTopicId.value = null
  activeSessionId.value = null
}

onMounted(() => {
  // Check if there's a resumeSessionId in the query parameters
  const resumeSessionId = route.query.resumeSessionId as string | undefined
  if (resumeSessionId) {
    handleResumeSession(resumeSessionId)
  }
})
</script>

<template>
  <MainLayout
    breadcrumb-home="/student"
    breadcrumb-home-label="Student Dashboard"
    :breadcrumb-current="
      activeSessionTopicId || activeSessionId ? 'Practice Session' : 'Browse Topics'
    "
  >
    <!-- Practice Session Active -->
    <PracticeSession
      v-if="activeSessionTopicId || activeSessionId"
      :topic-id="activeSessionTopicId || undefined"
      :session-id="activeSessionId || undefined"
      @complete="handleSessionComplete"
      @cancel="handleSessionCancel"
    />

    <!-- Topic Browser -->
    <TopicBrowser
      v-else
      @start-session="handleStartSession"
      @resume-session="handleResumeSession"
    />
  </MainLayout>
</template>
