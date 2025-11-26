<script setup lang="ts">
import { ref, reactive, watch } from 'vue'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Checkbox } from '@/components/ui/checkbox'
import { feedbackService } from '@/services/feedback.service'
import { useToast } from '@/composables/useToast'
import { AlertCircle } from 'lucide-vue-next'

const props = defineProps<{
  open: boolean
  questionId: string
}>()

const emit = defineEmits<{
  'update:open': [value: boolean]
  'feedback-submitted': []
}>()

const toast = useToast()
const submitting = ref(false)

const categories = reactive({
  questionText: false,
  questionGraphic: false,
  answerOptions: false,
  incorrectAnswer: false,
  explanationText: false,
  other: false,
})

const comments = ref('')

const categoryLabels = {
  questionText: 'Question Text',
  questionGraphic: 'Question Graphic/Image',
  answerOptions: 'Answer Options',
  incorrectAnswer: 'Incorrect Answer Marked as Correct',
  explanationText: 'Explanation Text',
  other: 'Other Issue',
}

const hasSelectedCategory = () => {
  return Object.values(categories).some((value) => value === true)
}

const resetForm = () => {
  Object.keys(categories).forEach((key) => {
    categories[key as keyof typeof categories] = false
  })
  comments.value = ''
}

watch(
  () => props.open,
  (newValue) => {
    if (!newValue) {
      resetForm()
    }
  },
)

async function handleSubmit() {
  if (!hasSelectedCategory()) {
    toast.error('Please select at least one issue category')
    return
  }

  try {
    submitting.value = true

    await feedbackService.submitFeedback({
      questionId: props.questionId,
      categories,
      comments: comments.value,
    })

    toast.success('Feedback submitted successfully. Thank you!')
    emit('update:open', false)
    emit('feedback-submitted')
  } catch (error) {
    console.error('Failed to submit feedback:', error)
    toast.error('Failed to submit feedback. Please try again.')
  } finally {
    submitting.value = false
  }
}

function handleCancel() {
  emit('update:open', false)
}
</script>

<template>
  <Dialog :open="open" @update:open="(value) => emit('update:open', value)">
    <DialogContent class="sm:max-w-[500px]">
      <DialogHeader>
        <DialogTitle>Report Question Issue</DialogTitle>
        <DialogDescription>
          Help us improve! Select what's wrong with this question and provide additional details.
        </DialogDescription>
      </DialogHeader>

      <div class="space-y-4 py-4">
        <div class="space-y-3">
          <Label class="text-sm font-medium">What's wrong with this question?</Label>
          <div class="space-y-2">
            <div
              v-for="(label, key) in categoryLabels"
              :key="key"
              class="flex items-center space-x-2"
            >
              <Checkbox
                :id="`category-${key}`"
                v-model="categories[key as keyof typeof categories]"
              />
              <Label :for="`category-${key}`" class="text-sm font-normal cursor-pointer">
                {{ label }}
              </Label>
            </div>
          </div>
        </div>

        <div class="space-y-2">
          <Label for="comments">Additional Comments (Optional)</Label>
          <Textarea
            id="comments"
            v-model="comments"
            placeholder="Please provide more details about the issue..."
            class="min-h-[100px] resize-none"
          />
        </div>

        <div
          v-if="!hasSelectedCategory()"
          class="flex items-start space-x-2 text-sm text-amber-600"
        >
          <AlertCircle class="h-4 w-4 mt-0.5 flex-shrink-0" />
          <span>Please select at least one category before submitting.</span>
        </div>
      </div>

      <DialogFooter>
        <Button variant="outline" @click="handleCancel" :disabled="submitting">Cancel</Button>
        <Button @click="handleSubmit" :disabled="submitting || !hasSelectedCategory()">
          {{ submitting ? 'Submitting...' : 'Submit Feedback' }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
