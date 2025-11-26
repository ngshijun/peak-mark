<script setup lang="ts">
import { QuestionType } from '@/types/enums'
import { Input } from '@/components/ui/input'
import { CheckCircle2, XCircle } from 'lucide-vue-next'

const props = defineProps<{
  question: any
  modelValue: string | null
  showFeedback: boolean
  isCorrect: boolean
}>()

const emit = defineEmits<{
  'update:modelValue': [value: string | null]
  submit: []
}>()

function handleOptionClick(option: string) {
  if (!props.showFeedback) {
    emit('update:modelValue', option)
  }
}

function handleInputSubmit() {
  if (props.modelValue?.trim() && !props.showFeedback) {
    emit('submit')
  }
}
</script>

<template>
  <!-- Multiple Choice Options -->
  <div
    v-if="question.type === QuestionType.MULTIPLE_CHOICE"
    class="space-y-2"
  >
    <button
      v-for="(option, index) in question.options"
      :key="index"
      :disabled="showFeedback"
      :class="[
        'w-full text-left p-4 rounded-lg border-2 transition-all',
        modelValue === option && !showFeedback ? 'border-blue-500 bg-blue-50' : 'border-gray-200',
        showFeedback && option === question.correct_answer ? 'border-green-500 bg-green-50' : '',
        showFeedback && modelValue === option && !isCorrect ? 'border-red-500 bg-red-50' : '',
        !showFeedback ? 'hover:border-gray-300 cursor-pointer' : 'cursor-not-allowed',
      ]"
      @click="handleOptionClick(option)"
    >
      <div class="flex items-center justify-between">
        <span>{{ option }}</span>
        <CheckCircle2
          v-if="showFeedback && option === question.correct_answer"
          class="h-5 w-5 text-green-600"
        />
        <XCircle
          v-if="showFeedback && modelValue === option && !isCorrect"
          class="h-5 w-5 text-red-600"
        />
      </div>
    </button>
  </div>

  <!-- Fill in the Blank -->
  <div v-else class="space-y-2">
    <Input
      :model-value="modelValue || ''"
      :disabled="showFeedback"
      placeholder="Enter your answer..."
      @update:model-value="(value) => emit('update:modelValue', String(value))"
      @keyup.enter="handleInputSubmit"
    />
  </div>
</template>
