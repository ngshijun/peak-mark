<script setup lang="ts">
import { Skeleton } from '@/components/ui/skeleton'
import { Card, CardContent, CardHeader } from '@/components/ui/card'

interface Props {
  lines?: number
  showHeader?: boolean
}

withDefaults(defineProps<Props>(), {
  lines: 3,
  showHeader: true,
})
</script>

<template>
  <Card>
    <CardHeader v-if="showHeader">
      <Skeleton class="h-6 w-3/4" />
      <Skeleton class="h-4 w-1/2 mt-2" />
    </CardHeader>
    <CardContent>
      <div class="space-y-2">
        <Skeleton
          v-for="i in lines"
          :key="i"
          class="h-4"
          :class="i === lines ? 'w-2/3' : 'w-full'"
        />
      </div>
    </CardContent>
  </Card>
</template>
