<script setup lang="ts">
import { Badge } from '@/components/ui/badge'

interface Props {
  fullName: string
  gradeLevel: number | null
}

defineProps<Props>()

function getGradeLabel(gradeLevel: number | null): string {
  if (!gradeLevel) return 'Not set'
  return `Year ${gradeLevel}`
}
</script>

<template>
  <div class="flex items-center justify-between">
    <div>
      <h1 class="text-3xl font-bold tracking-tight">{{ fullName }}</h1>
      <div class="flex items-center gap-2 mt-1">
        <Badge variant="outline">{{ getGradeLabel(gradeLevel) }}</Badge>
      </div>
    </div>
  </div>
</template>
