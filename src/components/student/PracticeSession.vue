<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useSession } from '@/composables/useSession'
import { useToast } from '@/composables/useToast'
import { QuestionType } from '@/types/enums'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { ArrowRight, Flag } from 'lucide-vue-next'
import QuestionRenderer from './QuestionRenderer.vue'
import AnswerInput from './AnswerInput.vue'
import ImmediateFeedback from './ImmediateFeedback.vue'
import QuestionFeedbackDialog from './QuestionFeedbackDialog.vue'

const props = defineProps<{
  topicId?: string
  sessionId?: string
}>()

const emit = defineEmits<{
  complete: []
  cancel: []
}>()

const toast = useToast()

const {
  session,
  questions,
  currentQuestionIndex,
  currentQuestion,
  progress,
  isLastQuestion,
  totalAnswered,
  loading,
  startSession,
  submitAnswer,
  nextQuestion,
  completeSession,
} = useSession()

const showFeedback = ref(false)
const isCorrect = ref(false)
const userAnswer = ref<string | null>(null)
const showFeedbackDialog = ref(false)

const canSubmitAnswer = computed(() => {
  if (!currentQuestion.value) return false
  if (currentQuestion.value.type === QuestionType.MULTIPLE_CHOICE) {
    return userAnswer.value !== null
  }
  return userAnswer.value?.trim() !== ''
})

async function initialize() {
  try {
    await startSession({
      topicId: props.topicId,
      sessionId: props.sessionId,
    })
  } catch (error) {
    console.error('Failed to start session:', error)
    toast.error('Failed to start practice session. Please try again.')
    emit('cancel')
  }
}

function checkAnswer() {
  const question = currentQuestion.value
  const answer =
    question.type === QuestionType.MULTIPLE_CHOICE
      ? userAnswer.value
      : userAnswer.value?.trim() || ''

  const correct = answer === question.correct_answer
  isCorrect.value = correct
  showFeedback.value = true

  // Store answer via composable
  submitAnswer(answer || '', correct)
}

async function handleNextQuestion() {
  try {
    const wasLastQuestion = isLastQuestion.value

    await nextQuestion()

    if (wasLastQuestion) {
      await handleCompleteSession()
    } else {
      resetQuestion()
    }
  } catch (error) {
    console.error('Failed to submit answer:', error)
    toast.error('Failed to submit answer. Please try again.')
  }
}

async function handleCompleteSession() {
  try {
    await completeSession()
    emit('complete')
  } catch (error) {
    console.error('Failed to complete session:', error)
    toast.error('Failed to complete session. Please try again.')
  }
}

function resetQuestion() {
  showFeedback.value = false
  isCorrect.value = false
  userAnswer.value = null
}

function openFeedbackDialog() {
  showFeedbackDialog.value = true
}

function handleFeedbackSubmitted() {
  toast.success('Thank you for helping us improve!')
}

onMounted(() => {
  initialize()
})
</script>

<template>
  <div class="space-y-4">
    <Card v-if="loading">
      <CardContent class="py-12">
        <div class="text-center text-gray-500">Loading practice session...</div>
      </CardContent>
    </Card>

    <template v-else-if="session && currentQuestion">
      <!-- Progress Header -->
      <Card>
        <CardHeader>
          <div class="flex items-center justify-between">
            <div>
              <CardTitle
                >Question {{ currentQuestionIndex + 1 }} of {{ questions.length }}</CardTitle
              >
              <CardDescription> {{ totalAnswered }} answered </CardDescription>
            </div>
            <Button variant="outline" size="sm" @click="emit('cancel')"> Exit Session </Button>
          </div>
          <Progress :model-value="progress" class="mt-4" />
        </CardHeader>
      </Card>

      <!-- Question Card -->
      <Card>
        <QuestionRenderer :question="currentQuestion" />

        <CardContent class="space-y-4">
          <AnswerInput
            v-model="userAnswer"
            :question="currentQuestion"
            :show-feedback="showFeedback"
            :is-correct="isCorrect"
            @submit="checkAnswer"
          />

          <ImmediateFeedback
            v-if="showFeedback"
            :is-correct="isCorrect"
            :correct-answer="currentQuestion.correct_answer"
          />

          <!-- Action Buttons -->
          <div class="flex justify-between items-center mt-6">
            <Button variant="ghost" size="sm" @click="openFeedbackDialog" class="gap-2">
              <Flag class="h-4 w-4" />
              Report Issue
            </Button>

            <div class="flex gap-2">
              <Button v-if="!showFeedback" :disabled="!canSubmitAnswer" @click="checkAnswer">
                Submit Answer
              </Button>
              <Button v-else @click="handleNextQuestion">
                {{ isLastQuestion ? 'Complete Session' : 'Next Question' }}
                <ArrowRight class="h-4 w-4 ml-2" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <!-- Feedback Dialog -->
      <QuestionFeedbackDialog
        v-if="currentQuestion"
        v-model:open="showFeedbackDialog"
        :question-id="currentQuestion.id"
        @feedback-submitted="handleFeedbackSubmitted"
      />
    </template>
  </div>
</template>
