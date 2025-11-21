<script setup lang="ts">
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'

interface TopicBreakdown {
  topicId: string
  topicName: string
  sessionCount: number
}

interface Props {
  topics: TopicBreakdown[]
}

defineProps<Props>()
</script>

<template>
  <Card v-if="topics.length > 0">
    <CardHeader>
      <CardTitle>Topics Practiced</CardTitle>
      <CardDescription>Breakdown of sessions by topic</CardDescription>
    </CardHeader>
    <CardContent>
      <div class="flex flex-wrap gap-2">
        <Badge v-for="topic in topics" :key="topic.topicId" variant="secondary" class="text-sm">
          {{ topic.topicName }} ({{ topic.sessionCount }})
        </Badge>
      </div>
    </CardContent>
  </Card>
</template>
