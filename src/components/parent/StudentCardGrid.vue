<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import { studentProgressService, type StudentWithStats } from '@/services/student-progress.service'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { CardSkeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { BookOpen, Clock, TrendingUp, ChevronRight } from 'lucide-vue-next'

const router = useRouter()
const students = ref<StudentWithStats[]>([])
const loading = ref(false)

function formatTime(seconds: number): string {
  if (seconds < 60) return `${seconds}s`
  const mins = Math.floor(seconds / 60)
  if (mins < 60) return `${mins}m`
  const hours = Math.floor(mins / 60)
  const remainingMins = mins % 60
  return `${hours}h ${remainingMins}m`
}

function formatDate(dateString: string | null): string {
  if (!dateString) return 'Never'
  const date = new Date(dateString)
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date)
}

function getGradeLabel(gradeLevel: number | null): string {
  if (!gradeLevel) return 'Not set'
  return `Year ${gradeLevel}`
}

function getScoreColor(score: number | null): string {
  if (score === null) return 'text-gray-500'
  if (score >= 80) return 'text-green-600'
  if (score >= 60) return 'text-yellow-600'
  return 'text-red-600'
}

function viewStudentProgress(studentId: string) {
  router.push(`/parent/progress/${studentId}`)
}

async function loadStudents() {
  loading.value = true
  try {
    students.value = await studentProgressService.getLinkedStudentsWithStats()
  } catch (error) {
    console.error('Failed to load students:', error)
  } finally {
    loading.value = false
  }
}

const hasStudents = computed(() => students.value.length > 0)

onMounted(() => {
  loadStudents()
})
</script>

<template>
  <div>
    <div v-if="loading" class="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      <CardSkeleton v-for="i in 3" :key="i" :lines="4" />
    </div>

    <div v-else-if="!hasStudents" class="text-center py-12 text-gray-500">
      <p class="text-lg mb-2">No students linked yet</p>
      <p class="text-sm">
        Go to
        <RouterLink to="/parent/students" class="text-blue-600 hover:underline"
          >My Students</RouterLink
        >
        to invite and link a student.
      </p>
    </div>

    <div v-else class="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      <Card
        v-for="student in students"
        :key="student.id"
        class="hover:shadow-lg transition-shadow cursor-pointer"
        @click="viewStudentProgress(student.id)"
      >
        <CardHeader class="pb-3">
          <div class="flex items-start justify-between">
            <div>
              <CardTitle class="text-xl">{{ student.full_name }}</CardTitle>
              <CardDescription>
                <Badge variant="outline" class="mt-1">{{
                  getGradeLabel(student.grade_level)
                }}</Badge>
              </CardDescription>
            </div>
            <ChevronRight class="h-5 w-5 text-gray-400" />
          </div>
        </CardHeader>
        <CardContent>
          <div class="grid grid-cols-2 gap-4">
            <div class="flex items-center gap-2">
              <TrendingUp class="h-4 w-4 text-gray-400" />
              <div>
                <p class="text-xs text-gray-500">Avg Score</p>
                <p class="font-semibold" :class="getScoreColor(student.average_score)">
                  {{ student.average_score !== null ? `${student.average_score}%` : 'N/A' }}
                </p>
              </div>
            </div>
            <div class="flex items-center gap-2">
              <BookOpen class="h-4 w-4 text-gray-400" />
              <div>
                <p class="text-xs text-gray-500">Sessions</p>
                <p class="font-semibold">{{ student.completed_sessions }}</p>
              </div>
            </div>
            <div class="flex items-center gap-2">
              <Clock class="h-4 w-4 text-gray-400" />
              <div>
                <p class="text-xs text-gray-500">Study Time</p>
                <p class="font-semibold">{{ formatTime(student.total_time_seconds) }}</p>
              </div>
            </div>
            <div>
              <p class="text-xs text-gray-500">Last Active</p>
              <p class="text-sm">{{ formatDate(student.last_session_at) }}</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  </div>
</template>
