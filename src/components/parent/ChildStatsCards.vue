<script setup lang="ts">
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { TrendingUp, BookOpen, Clock, Target } from 'lucide-vue-next'

interface Stats {
  averageScore: number | null
  totalSessions: number
  totalTimeSeconds: number
  topicBreakdown: { topicId: string; topicName: string; sessionCount: number }[]
}

interface Props {
  stats: Stats | null
}

defineProps<Props>()

function formatTime(seconds: number): string {
  if (seconds < 60) return `${seconds}s`
  const mins = Math.floor(seconds / 60)
  if (mins < 60) return `${mins}m`
  const hours = Math.floor(mins / 60)
  const remainingMins = mins % 60
  return `${hours}h ${remainingMins}m`
}

function getScoreColor(score: number | null): string {
  if (score === null) return 'text-gray-500'
  if (score >= 80) return 'text-green-600'
  if (score >= 60) return 'text-yellow-600'
  return 'text-red-600'
}
</script>

<template>
  <div class="grid gap-4 md:grid-cols-4">
    <Card>
      <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle class="text-sm font-medium">Average Score</CardTitle>
        <TrendingUp class="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <div class="text-2xl font-bold" :class="getScoreColor(stats?.averageScore ?? null)">
          {{
            stats?.averageScore !== null && stats?.averageScore !== undefined
              ? `${stats.averageScore}%`
              : 'N/A'
          }}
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
</template>
