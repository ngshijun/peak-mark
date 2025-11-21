<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  studentProgressService,
  type SessionWithDetails,
} from '@/services/student-progress.service'
import MainLayout from '@/components/layout/MainLayout.vue'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { ArrowLeft, TrendingUp, BookOpen, Clock, Target } from 'lucide-vue-next'

const route = useRoute()
const router = useRouter()

const studentId = computed(() => route.params.studentId as string)
const student = ref<any>(null)
const sessions = ref<SessionWithDetails[]>([])
const stats = ref<any>(null)
const loading = ref(true)

function formatTime(seconds: number): string {
  if (seconds < 60) return `${seconds}s`
  const mins = Math.floor(seconds / 60)
  if (mins < 60) return `${mins}m`
  const hours = Math.floor(mins / 60)
  const remainingMins = mins % 60
  return `${hours}h ${remainingMins}m`
}

function formatDate(dateString: string | null): string {
  if (!dateString) return '-'
  const date = new Date(dateString)
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
  }).format(date)
}

function formatShortDate(dateString: string | null): string {
  if (!dateString) return '-'
  const date = new Date(dateString)
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
  }).format(date)
}

function getScoreColor(score: number | null): string {
  if (score === null) return 'text-gray-500'
  if (score >= 80) return 'text-green-600'
  if (score >= 60) return 'text-yellow-600'
  return 'text-red-600'
}

function getStatusVariant(status: string) {
  switch (status) {
    case 'completed':
      return 'default'
    case 'in_progress':
      return 'secondary'
    case 'abandoned':
      return 'destructive'
    default:
      return 'secondary'
  }
}

function getGradeLabel(gradeLevel: number | null): string {
  if (!gradeLevel) return 'Not set'
  return `Year ${gradeLevel}`
}

async function loadData() {
  loading.value = true
  try {
    const [studentData, sessionsData, statsData] = await Promise.all([
      studentProgressService.getLinkedStudent(studentId.value),
      studentProgressService.getStudentSessions(studentId.value),
      studentProgressService.getStudentStats(studentId.value),
    ])

    student.value = studentData
    sessions.value = sessionsData
    stats.value = statsData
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
    :breadcrumb-current="student?.full_name || 'Student Progress'"
  >
    <div class="space-y-6">
      <!-- Back Button -->
      <Button variant="ghost" size="sm" @click="router.push('/parent/reports')">
        <ArrowLeft class="h-4 w-4 mr-2" />
        Back to Reports
      </Button>

      <div v-if="loading" class="text-center py-12 text-gray-500">Loading student data...</div>

      <template v-else-if="student">
        <!-- Student Header -->
        <div class="flex items-center justify-between">
          <div>
            <h1 class="text-3xl font-bold tracking-tight">{{ student.full_name }}</h1>
            <div class="flex items-center gap-2 mt-1">
              <Badge variant="outline">{{ getGradeLabel(student.grade_level) }}</Badge>
            </div>
          </div>
        </div>

        <!-- Stats Cards -->
        <div class="grid gap-4 md:grid-cols-4">
          <Card>
            <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle class="text-sm font-medium">Average Score</CardTitle>
              <TrendingUp class="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div class="text-2xl font-bold" :class="getScoreColor(stats?.averageScore)">
                {{ stats?.averageScore !== null ? `${stats.averageScore}%` : 'N/A' }}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle class="text-sm font-medium">Total Sessions</CardTitle>
              <BookOpen class="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div class="text-2xl font-bold">{{ stats?.totalSessions || 0 }}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle class="text-sm font-medium">Study Time</CardTitle>
              <Clock class="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div class="text-2xl font-bold">{{ formatTime(stats?.totalTimeSeconds || 0) }}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle class="text-sm font-medium">Topics Practiced</CardTitle>
              <Target class="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div class="text-2xl font-bold">{{ stats?.topicBreakdown?.length || 0 }}</div>
            </CardContent>
          </Card>
        </div>

        <!-- Topic Breakdown -->
        <Card v-if="stats?.topicBreakdown?.length > 0">
          <CardHeader>
            <CardTitle>Topics Practiced</CardTitle>
            <CardDescription>Breakdown of sessions by topic</CardDescription>
          </CardHeader>
          <CardContent>
            <div class="flex flex-wrap gap-2">
              <Badge
                v-for="topic in stats.topicBreakdown"
                :key="topic.topicId"
                variant="secondary"
                class="text-sm"
              >
                {{ topic.topicName }} ({{ topic.sessionCount }})
              </Badge>
            </div>
          </CardContent>
        </Card>

        <!-- Session History -->
        <Card>
          <CardHeader>
            <CardTitle>Session History</CardTitle>
            <CardDescription
              >All practice sessions completed by {{ student.full_name }}</CardDescription
            >
          </CardHeader>
          <CardContent>
            <div v-if="sessions.length === 0" class="text-center py-8 text-gray-500">
              No practice sessions yet.
            </div>

            <Table v-else>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Topic</TableHead>
                  <TableHead>Subject</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead class="text-right">Score</TableHead>
                  <TableHead class="text-right">Time</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow v-for="session in sessions" :key="session.id">
                  <TableCell>{{ formatShortDate(session.started_at) }}</TableCell>
                  <TableCell class="font-medium">{{ session.topics?.name || 'Unknown' }}</TableCell>
                  <TableCell>{{ session.topics?.subjects?.name || '-' }}</TableCell>
                  <TableCell>
                    <Badge :variant="getStatusVariant(session.status)">
                      {{ session.status.replace('_', ' ') }}
                    </Badge>
                  </TableCell>
                  <TableCell class="text-right">
                    <span
                      v-if="session.status === 'completed'"
                      :class="getScoreColor(session.total_score)"
                      class="font-semibold"
                    >
                      {{ session.total_score }}%
                    </span>
                    <span v-else class="text-gray-400">-</span>
                  </TableCell>
                  <TableCell class="text-right">
                    {{ session.total_time_seconds ? formatTime(session.total_time_seconds) : '-' }}
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </template>
    </div>
  </MainLayout>
</template>
