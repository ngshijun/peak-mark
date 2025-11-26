<script setup lang="ts">
import { QuestionType } from '@/types/enums'
import { Badge } from '@/components/ui/badge'
import { CardHeader, CardTitle } from '@/components/ui/card'

defineProps<{
  question: any
}>()
</script>

<template>
  <CardHeader>
    <div class="flex items-center gap-2">
      <Badge>{{
        question.type === QuestionType.MULTIPLE_CHOICE ? 'Multiple Choice' : 'Fill in the Blank'
      }}</Badge>
    </div>
    <CardTitle class="text-xl mt-4">{{ question.question_text }}</CardTitle>
  </CardHeader>

  <!-- Question Image -->
  <div v-if="question.image_url" class="px-6 mb-4">
    <img
      :src="question.image_url"
      :alt="question.question_text"
      class="max-w-full h-auto rounded-lg border border-gray-200"
      loading="lazy"
    />
  </div>
</template>
