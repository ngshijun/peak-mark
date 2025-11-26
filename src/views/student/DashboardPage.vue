<script setup lang="ts">
import { ref, onMounted } from 'vue'
import MainLayout from '@/components/layout/MainLayout.vue'
import DailyStatusDialog from '@/components/student/DailyStatusDialog.vue'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { supabase } from '@/lib/supabase'

const showStatusDialog = ref(false)
const todayStatus = ref<'bad' | 'neutral' | 'good' | null>(null)

const SKIP_KEY = 'daily-status-skip-date'

const getStatusEmoji = (status: string) => {
  const emojiMap: Record<string, string> = {
    bad: '😢',
    neutral: '😐',
    good: '😊'
  }
  return emojiMap[status] || '😐'
}

const getStatusLabel = (status: string) => {
  const labelMap: Record<string, string> = {
    bad: 'Bad',
    neutral: 'Neutral',
    good: 'Good'
  }
  return labelMap[status] || status
}

const checkAndShowDialog = async () => {
  const today = new Date().toISOString().split('T')[0]!
  const skipDate = localStorage.getItem(SKIP_KEY)

  // Check if user chose to skip today
  if (skipDate === today) {
    return
  }

  // Check if user already recorded status today
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return

  const { data, error } = await supabase
    .from('daily_status')
    .select('status')
    .eq('student_id', user.id)
    .gte('created_at', `${today}T00:00:00`)
    .lt('created_at', `${today}T23:59:59`)
    .maybeSingle()

  if (error) {
    console.error('Error checking daily status:', error)
    return
  }

  if (data) {
    todayStatus.value = data.status as 'bad' | 'neutral' | 'good'
  } else {
    // No status recorded today and user didn't skip - show dialog
    showStatusDialog.value = true
  }
}

const handleStatusRecorded = async () => {
  // Refresh today's status
  const today = new Date().toISOString().split('T')[0]!
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return

  const { data } = await supabase
    .from('daily_status')
    .select('status')
    .eq('student_id', user.id)
    .gte('created_at', `${today}T00:00:00`)
    .lt('created_at', `${today}T23:59:59`)
    .maybeSingle()

  if (data) {
    todayStatus.value = data.status as 'bad' | 'neutral' | 'good'
  }
}

const handleSkipToday = () => {
  const today = new Date().toISOString().split('T')[0]!
  localStorage.setItem(SKIP_KEY, today)
}

const openStatusDialog = () => {
  showStatusDialog.value = true
}

onMounted(() => {
  checkAndShowDialog()
})
</script>

<template>
  <MainLayout>
    <div class="p-6 space-y-6">
      <div>
        <h1 class="text-3xl font-bold">Dashboard</h1>
        <p class="text-muted-foreground">Welcome back! Here's your overview.</p>
      </div>

      <div class="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Daily Status</CardTitle>
            <CardDescription>How are you feeling today?</CardDescription>
          </CardHeader>
          <CardContent>
            <div v-if="todayStatus" class="flex flex-col items-center gap-3">
              <span class="text-6xl">{{ getStatusEmoji(todayStatus) }}</span>
              <p class="text-lg font-medium">{{ getStatusLabel(todayStatus) }}</p>
              <Button variant="outline" size="sm" @click="openStatusDialog">
                Update Status
              </Button>
            </div>
            <div v-else class="flex flex-col items-center gap-3">
              <span class="text-6xl text-muted-foreground">😊</span>
              <p class="text-muted-foreground">No status recorded today</p>
              <Button @click="openStatusDialog">
                Record Status
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Practice Sessions</CardTitle>
            <CardDescription>Your recent activity</CardDescription>
          </CardHeader>
          <CardContent>
            <p class="text-muted-foreground text-center py-4">Coming soon</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Progress</CardTitle>
            <CardDescription>Track your improvement</CardDescription>
          </CardHeader>
          <CardContent>
            <p class="text-muted-foreground text-center py-4">Coming soon</p>
          </CardContent>
        </Card>
      </div>
    </div>

    <DailyStatusDialog
      v-model:open="showStatusDialog"
      @status-recorded="handleStatusRecorded"
      @skip-today="handleSkipToday"
    />
  </MainLayout>
</template>
