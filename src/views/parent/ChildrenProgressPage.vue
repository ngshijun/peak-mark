<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  studentProgressService,
  type SessionWithDetails,
} from '@/services/student-progress.service'
import MainLayout from '@/components/layout/MainLayout.vue'
import { Button } from '@/components/ui/button'
import { ArrowLeft } from 'lucide-vue-next'
import ChildProgressHeader from '@/components/parent/ChildProgressHeader.vue'
import ChildStatsCards from '@/components/parent/ChildStatsCards.vue'
import ChildTopicBreakdown from '@/components/parent/ChildTopicBreakdown.vue'
import ChildSessionHistory from '@/components/parent/ChildSessionHistory.vue'
import ChildSessionReview from '@/components/parent/ChildSessionReview.vue'
import SessionFilter from '@/components/shared/SessionFilter.vue'

const route = useRoute()
const router = useRouter()

const studentId = computed(() => route.params.studentId as string)
const student = ref<any>(null)
const sessions = ref<SessionWithDetails[]>([])
const loading = ref(true)

// Filter state
const filterGradeLevelId = ref<string | null>(null)
const filterSubjectId = ref<string | null>(null)
const filterTopicId = ref<string | null>(null)

// Session review state
const selectedSession = ref<SessionWithDetails | null>(null)

// Filtered sessions
const filteredSessions = computed(() => {
  return sessions.value.filter((session) => {
    if (
      filterGradeLevelId.value &&
      session.topics?.subjects?.grade_levels?.id !== filterGradeLevelId.value
    ) {
      return false
    }
    if (filterSubjectId.value && session.topics?.subjects?.id !== filterSubjectId.value) {
      return false
    }
    if (filterTopicId.value && session.topics?.id !== filterTopicId.value) {
      return false
    }
    return true
  })
})

// Compute stats from filtered sessions
const filteredStats = computed(() => {
  const completedSessions = filteredSessions.value.filter((s) => s.status === 'completed')

  if (completedSessions.length === 0) {
    return {
      totalSessions: 0,
      averageScore: null,
      totalTimeSeconds: 0,
      topicBreakdown: [],
    }
  }

  const totalScore = completedSessions.reduce((sum, s) => sum + (s.total_score || 0), 0)
  const totalTime = completedSessions.reduce((sum, s) => sum + (s.total_time_seconds || 0), 0)
  const avgScore = Math.round(totalScore / completedSessions.length)

  // Topic breakdown
  const topicCounts: Record<string, { name: string; count: number }> = {}
  completedSessions.forEach((s) => {
    const topicId = s.topics?.id
    if (topicId) {
      if (!topicCounts[topicId]) {
        topicCounts[topicId] = { name: s.topics!.name, count: 0 }
      }
      topicCounts[topicId].count++
    }
  })

  const topicBreakdown = Object.entries(topicCounts).map(([id, data]) => ({
    topicId: id,
    topicName: data.name,
    sessionCount: data.count,
  }))

  return {
    totalSessions: completedSessions.length,
    averageScore: avgScore,
    totalTimeSeconds: totalTime,
    topicBreakdown,
  }
})

function handleViewSession(session: SessionWithDetails) {
  selectedSession.value = session
}

function handleBack() {
  selectedSession.value = null
}

async function loadData() {
  loading.value = true
  try {
    const [studentData, sessionsData] = await Promise.all([
      studentProgressService.getLinkedStudent(studentId.value),
      studentProgressService.getStudentSessions(studentId.value),
    ])

    student.value = studentData
    sessions.value = sessionsData
  } catch (error) {
    console.error('Failed to load student data:', error)
    alert('Failed to load student data. They may not be linked to your account.')
    router.push('/parent/reports')
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  loadData()
})
</script>

<template>
  <MainLayout
    breadcrumb-home="/parent"
    breadcrumb-home-label="Parent Dashboard"
    :breadcrumb-current="
      selectedSession ? 'Session Review' : student?.full_name || 'Student Progress'
    "
  >
    <!-- Session Review View -->
    <ChildSessionReview
      v-if="selectedSession"
      :session="selectedSession"
      :student-id="studentId"
      @back="handleBack"
    />

    <!-- Main Progress View -->
    <div v-else class="space-y-6">
      <!-- Back Button -->
      <Button variant="ghost" size="sm" @click="router.push('/parent/reports')">
        <ArrowLeft class="h-4 w-4 mr-2" />
        Back to Reports
      </Button>

      <div v-if="loading" class="text-center py-12 text-gray-500">Loading student data...</div>

      <template v-else-if="student">
        <ChildProgressHeader :full-name="student.full_name" :grade-level="student.grade_level" />

        <!-- Filter -->
        <SessionFilter
          v-model:model-grade-level-id="filterGradeLevelId"
          v-model:model-subject-id="filterSubjectId"
          v-model:model-topic-id="filterTopicId"
          show-grade-level
        />

        <ChildStatsCards :stats="filteredStats" />

        <ChildTopicBreakdown :topics="filteredStats.topicBreakdown" />

        <ChildSessionHistory
          :sessions="filteredSessions"
          :student-name="student.full_name"
          @view-session="handleViewSession"
        />
      </template>
    </div>
  </MainLayout>
</template>
