<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { supabase } from '@/lib/supabase'

interface UnfinishedSession {
  id: string
  started_at: string
  topics: {
    id: string
    name: string
    subjects: {
      id: string
      name: string
    }
  }
  session_answers?: { id: string }[]
}

const router = useRouter()
const loading = ref(true)
const sessions = ref<UnfinishedSession[]>([])

const hasUnfinishedSessions = computed(() => sessions.value.length > 0)

const fetchUnfinishedSessions = async () => {
  try {
    loading.value = true
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) return

    const { data, error } = await supabase
      .from('practice_sessions')
      .select(
        `
        id,
        started_at,
        topics:topic_id (
          id,
          name,
          subjects:subject_id (
            id,
            name
          )
        ),
        session_answers (
          id
        )
      `,
      )
      .eq('student_id', user.id)
      .eq('status', 'in_progress')
      .order('started_at', { ascending: false })
      .limit(5)

    if (error) {
      console.error('Error fetching unfinished sessions:', error)
      return
    }

    sessions.value = (data as UnfinishedSession[]) || []
  } catch (error) {
    console.error('Error:', error)
  } finally {
    loading.value = false
  }
}

const formatDate = (dateString: string) => {
  const date = new Date(dateString)
  const now = new Date()
  const diff = now.getTime() - date.getTime()
  const days = Math.floor(diff / (1000 * 60 * 60 * 24))

  if (days === 0) {
    const hours = Math.floor(diff / (1000 * 60 * 60))
    if (hours === 0) {
      const minutes = Math.floor(diff / (1000 * 60))
      return `${minutes}m ago`
    }
    return `${hours}h ago`
  } else if (days === 1) {
    return 'Yesterday'
  } else if (days < 7) {
    return `${days}d ago`
  } else {
    return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })
  }
}

const getProgress = (session: UnfinishedSession) => {
  const answeredCount = session.session_answers?.length || 0
  return `${answeredCount}/10`
}

const handleContinueSession = (sessionId: string) => {
  router.push({
    name: 'student-practice',
    query: { resumeSessionId: sessionId },
  })
}

const goToPractice = () => {
  router.push({ name: 'student-practice' })
}

onMounted(() => {
  fetchUnfinishedSessions()
})
</script>

<template>
  <Card>
    <CardHeader>
      <CardTitle>Unfinished Practice Sessions</CardTitle>
      <CardDescription>Continue where you left off</CardDescription>
    </CardHeader>
    <CardContent>
      <div v-if="loading" class="flex justify-center py-8">
        <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>

      <div v-else-if="!hasUnfinishedSessions" class="text-center py-8">
        <p class="text-muted-foreground mb-4">No unfinished sessions</p>
        <Button @click="goToPractice" size="sm"> Start New Practice </Button>
      </div>

      <div v-else class="space-y-2">
        <div
          v-for="session in sessions"
          :key="session.id"
          class="flex items-center justify-between p-3 rounded-lg border hover:bg-accent hover:border-primary transition-all cursor-pointer group"
          @click="handleContinueSession(session.id)"
        >
          <div class="flex-1 min-w-0">
            <p class="font-medium text-sm truncate">
              {{ session.topics.name }}
            </p>
            <div class="flex items-center gap-2 mt-1">
              <span class="text-xs text-muted-foreground">
                {{ session.topics.subjects.name }}
              </span>
              <span class="text-xs text-muted-foreground">•</span>
              <span class="text-xs text-muted-foreground">
                {{ formatDate(session.started_at) }}
              </span>
            </div>
          </div>
          <div class="flex items-center gap-3 ml-4">
            <div class="text-right">
              <p class="text-xs font-medium text-muted-foreground">Progress</p>
              <p class="text-sm font-semibold">{{ getProgress(session) }}</p>
            </div>
            <Button
              size="sm"
              variant="ghost"
              class="opacity-0 group-hover:opacity-100 transition-opacity"
              @click.stop="handleContinueSession(session.id)"
            >
              Continue
            </Button>
          </div>
        </div>

        <div v-if="sessions.length >= 5" class="pt-2">
          <Button variant="link" size="sm" @click="goToPractice" class="w-full">
            View all sessions
          </Button>
        </div>
      </div>
    </CardContent>
  </Card>
</template>
