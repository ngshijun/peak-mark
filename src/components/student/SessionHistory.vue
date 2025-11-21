<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { sessionService } from '@/services/session.service'
import { useAuth } from '@/composables/useAuth'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { CheckCircle2, Clock, Calendar } from 'lucide-vue-next'

const emit = defineEmits<{
  viewSession: [sessionId: string]
  resumeSession: [sessionId: string]
}>()

const { user } = useAuth()
const sessions = ref<any[]>([])
const loading = ref(true)

function formatDate(dateString: string): string {
  const date = new Date(dateString)
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function getStatusBadge(status: string) {
  switch (status) {
    case 'completed':
      return 'default'
    case 'in_progress':
      return 'secondary'
    default:
      return 'outline'
  }
}

function getScoreColor(score: number): string {
  if (score >= 80) return 'text-green-600'
  if (score >= 60) return 'text-yellow-600'
  return 'text-red-600'
}

async function loadSessions() {
  if (!user.value) return

  try {
    sessions.value = await sessionService.getStudentSessions(user.value.id)
  } catch (error) {
    console.error('Failed to load sessions:', error)
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  loadSessions()
})
</script>

<template>
  <div class="space-y-4">
    <Card>
      <CardHeader>
        <CardTitle>Practice Session History</CardTitle>
        <CardDescription>View your past practice sessions and scores</CardDescription>
      </CardHeader>
      <CardContent>
        <div v-if="loading" class="text-center py-8 text-gray-500">Loading sessions...</div>
        <div v-else-if="sessions.length === 0" class="text-center py-8 text-gray-500">
          No practice sessions yet. Start practicing to see your history here!
        </div>
        <Table v-else>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Topic</TableHead>
              <TableHead>Subject</TableHead>
              <TableHead>Status</TableHead>
              <TableHead class="text-right">Score</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow
              v-for="session in sessions"
              :key="session.id"
              class="cursor-pointer hover:bg-gray-50 transition-colors"
              @click="
                session.status === 'completed'
                  ? emit('viewSession', session.id)
                  : emit('resumeSession', session.id)
              "
            >
              <TableCell>
                <div class="flex items-center gap-2">
                  <Calendar class="h-4 w-4 text-gray-400" />
                  <span class="text-sm">{{ formatDate(session.started_at) }}</span>
                </div>
              </TableCell>
              <TableCell class="font-medium">
                {{ session.topics?.name || 'Unknown Topic' }}
              </TableCell>
              <TableCell>
                <Badge variant="outline">
                  {{ session.topics?.subjects?.name || 'Unknown' }}
                </Badge>
              </TableCell>
              <TableCell>
                <Badge :variant="getStatusBadge(session.status)">
                  {{ session.status === 'completed' ? 'Completed' : 'In Progress' }}
                </Badge>
              </TableCell>
              <TableCell class="text-right">
                <div
                  v-if="session.status === 'completed'"
                  class="flex items-center justify-end gap-2"
                >
                  <CheckCircle2 v-if="session.total_score >= 80" class="h-4 w-4 text-green-600" />
                  <span class="font-semibold" :class="getScoreColor(session.total_score)">
                    {{ session.total_score }}%
                  </span>
                </div>
                <span v-else class="text-gray-400 text-sm">-</span>
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>

        <!-- Summary Stats -->
        <div v-if="sessions.length > 0" class="mt-6 grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader class="pb-2">
              <CardDescription>Total Sessions</CardDescription>
              <CardTitle class="text-2xl">{{ sessions.length }}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader class="pb-2">
              <CardDescription>Completed</CardDescription>
              <CardTitle class="text-2xl">
                {{ sessions.filter((s) => s.status === 'completed').length }}
              </CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader class="pb-2">
              <CardDescription>Average Score</CardDescription>
              <CardTitle class="text-2xl">
                {{
                  sessions.filter((s) => s.status === 'completed').length > 0
                    ? Math.round(
                        sessions
                          .filter((s) => s.status === 'completed')
                          .reduce((sum, s) => sum + (s.total_score || 0), 0) /
                          sessions.filter((s) => s.status === 'completed').length,
                      )
                    : 0
                }}%
              </CardTitle>
            </CardHeader>
          </Card>
        </div>
      </CardContent>
    </Card>
  </div>
</template>
