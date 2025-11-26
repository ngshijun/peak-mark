<script setup lang="ts">
import { CheckCircle2, XCircle } from 'lucide-vue-next'

defineProps<{
  isCorrect: boolean
  correctAnswer: string
}>()
</script>

<template>
  <div
    class="mt-4 p-4 rounded-lg"
    :class="isCorrect ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'"
  >
    <div class="flex items-center gap-2">
      <CheckCircle2 v-if="isCorrect" class="h-5 w-5 text-green-600" />
      <XCircle v-else class="h-5 w-5 text-red-600" />
      <p class="font-medium" :class="isCorrect ? 'text-green-800' : 'text-red-800'">
        {{ isCorrect ? 'Correct!' : 'Incorrect' }}
      </p>
    </div>
    <p v-if="!isCorrect" class="mt-2 text-sm text-red-700">
      The correct answer is: <strong>{{ correctAnswer }}</strong>
    </p>
  </div>
</template>
