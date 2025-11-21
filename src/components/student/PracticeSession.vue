<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { sessionService } from '@/services/session.service'
import { QuestionType } from '@/types/enums'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { CheckCircle2, XCircle, ArrowRight } from 'lucide-vue-next'

const props = defineProps<{
  topicId?: string
  sessionId?: string
}>()

const emit = defineEmits<{
  complete: []
  cancel: []
}>()

const session = ref<any>(null)
const questions = ref<any[]>([])
const currentQuestionIndex = ref(0)
const answers = ref<Map<string, any>>(new Map())
const showFeedback = ref(false)
const isCorrect = ref(false)
const userAnswer = ref('')
const selectedOption = ref<string | null>(null)
const questionStartTime = ref<number>(Date.now())
const loading = ref(true)

const currentQuestion = computed(() => questions.value[currentQuestionIndex.value])
const progress = computed(() => ((currentQuestionIndex.value + 1) / questions.value.length) * 100)
const isLastQuestion = computed(() => currentQuestionIndex.value === questions.value.length - 1)
const totalAnswered = computed(() => answers.value.size)
const canSubmitAnswer = computed(() => {
  if (!currentQuestion.value) return false
  if (currentQuestion.value.type === QuestionType.MULTIPLE_CHOICE) {
    return selectedOption.value !== null
  }
  return userAnswer.value.trim() !== ''
})

async function startSession() {
  try {
    if (props.sessionId) {
      // Resume existing session
      const resumeData = await sessionService.resumeSession(props.sessionId)
      session.value = resumeData.session

      // Get the full question objects from session_questions
      questions.value = resumeData.questions.map((sq: any) => sq.questions)

      // Restore previous answers
      resumeData.answers.forEach((answer: any) => {
        answers.value.set(answer.question_id, {
          question_id: answer.question_id,
          user_answer: answer.student_answer,
          is_correct: answer.is_correct,
          time_spent_seconds: answer.time_spent_seconds,
        })
      })

      // Find the first unanswered question
      const answeredQuestionIds = new Set(resumeData.answers.map((a: any) => a.question_id))
      const firstUnansweredIndex = questions.value.findIndex((q) => !answeredQuestionIds.has(q.id))
      currentQuestionIndex.value = firstUnansweredIndex >= 0 ? firstUnansweredIndex : 0
    } else if (props.topicId) {
      // Create new session
      const { session: newSession, questions: sessionQuestions } =
        await sessionService.createSession(props.topicId)
      session.value = newSession
      questions.value = sessionQuestions
    } else {
      throw new Error('Either topicId or sessionId must be provided')
    }

    questionStartTime.value = Date.now()
  } catch (error) {
    console.error('Failed to start session:', error)
    alert('Failed to start practice session. Please try again.')
    emit('cancel')
  } finally {
    loading.value = false
  }
}

function checkAnswer() {
  const question = currentQuestion.value
  const answer =
    question.type === QuestionType.MULTIPLE_CHOICE ? selectedOption.value : userAnswer.value.trim()

  const correct = answer === question.correct_answer
  isCorrect.value = correct
  showFeedback.value = true

  // Calculate time spent
  const timeSpent = Math.floor((Date.now() - questionStartTime.value) / 1000)

  // Store answer
  answers.value.set(question.id, {
    question_id: question.id,
    user_answer: answer,
    is_correct: correct,
    time_spent_seconds: timeSpent,
  })
}

async function nextQuestion() {
  // Submit answer to database
  const answerData = answers.value.get(currentQuestion.value.id)
  if (answerData && session.value) {
    try {
      await sessionService.submitAnswer({
        session_id: session.value.id,
        question_id: answerData.question_id,
        question_order: currentQuestionIndex.value + 1,
        student_answer: answerData.user_answer || '',
        is_correct: answerData.is_correct,
        time_spent_seconds: answerData.time_spent_seconds,
      })
    } catch (error) {
      console.error('Failed to submit answer:', error)
    }
  }

  if (isLastQuestion.value) {
    await completeSession()
  } else {
    currentQuestionIndex.value++
    resetQuestion()
  }
}

function resetQuestion() {
  showFeedback.value = false
  isCorrect.value = false
  userAnswer.value = ''
  selectedOption.value = null
  questionStartTime.value = Date.now()
}

async function completeSession() {
  const correctAnswers = Array.from(answers.value.values()).filter((a) => a.is_correct).length
  const score = Math.round((correctAnswers / questions.value.length) * 100)
  const totalTime = Array.from(answers.value.values()).reduce(
    (sum, a) => sum + a.time_spent_seconds,
    0,
  )

  try {
    await sessionService.completeSession(session.value.id, score, totalTime)
    emit('complete')
  } catch (error) {
    console.error('Failed to complete session:', error)
  }
}

onMounted(() => {
  startSession()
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
        <CardHeader>
          <div class="flex items-center gap-2">
            <Badge>{{
              currentQuestion.type === QuestionType.MULTIPLE_CHOICE
                ? 'Multiple Choice'
                : 'Fill in the Blank'
            }}</Badge>
          </div>
          <CardTitle class="text-xl mt-4">{{ currentQuestion.question_text }}</CardTitle>
        </CardHeader>
        <CardContent class="space-y-4">
          <!-- Question Image -->
          <div v-if="currentQuestion.image_url" class="mb-4">
            <img
              :src="currentQuestion.image_url"
              :alt="currentQuestion.question_text"
              class="max-w-full h-auto rounded-lg border border-gray-200"
              loading="lazy"
            />
          </div>

          <!-- Multiple Choice Options -->
          <div v-if="currentQuestion.type === QuestionType.MULTIPLE_CHOICE" class="space-y-2">
            <button
              v-for="(option, index) in currentQuestion.options"
              :key="index"
              :disabled="showFeedback"
              :class="[
                'w-full text-left p-4 rounded-lg border-2 transition-all',
                selectedOption === option && !showFeedback
                  ? 'border-blue-500 bg-blue-50'
                  : 'border-gray-200',
                showFeedback && option === currentQuestion.correct_answer
                  ? 'border-green-500 bg-green-50'
                  : '',
                showFeedback && selectedOption === option && !isCorrect
                  ? 'border-red-500 bg-red-50'
                  : '',
                !showFeedback ? 'hover:border-gray-300 cursor-pointer' : 'cursor-not-allowed',
              ]"
              @click="selectedOption = option"
            >
              <div class="flex items-center justify-between">
                <span>{{ option }}</span>
                <CheckCircle2
                  v-if="showFeedback && option === currentQuestion.correct_answer"
                  class="h-5 w-5 text-green-600"
                />
                <XCircle
                  v-if="showFeedback && selectedOption === option && !isCorrect"
                  class="h-5 w-5 text-red-600"
                />
              </div>
            </button>
          </div>

          <!-- Fill in the Blank -->
          <div v-else class="space-y-2">
            <Input
              v-model="userAnswer"
              :disabled="showFeedback"
              placeholder="Enter your answer..."
              @keyup.enter="canSubmitAnswer && !showFeedback && checkAnswer()"
            />
          </div>

          <!-- Feedback -->
          <div
            v-if="showFeedback"
            class="mt-4 p-4 rounded-lg"
            :class="
              isCorrect ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'
            "
          >
            <div class="flex items-center gap-2">
              <CheckCircle2 v-if="isCorrect" class="h-5 w-5 text-green-600" />
              <XCircle v-else class="h-5 w-5 text-red-600" />
              <p class="font-medium" :class="isCorrect ? 'text-green-800' : 'text-red-800'">
                {{ isCorrect ? 'Correct!' : 'Incorrect' }}
              </p>
            </div>
            <p
              v-if="!isCorrect"
              class="mt-2 text-sm"
              :class="isCorrect ? 'text-green-700' : 'text-red-700'"
            >
              The correct answer is: <strong>{{ currentQuestion.correct_answer }}</strong>
            </p>
          </div>

          <!-- Action Buttons -->
          <div class="flex justify-end gap-2 mt-6">
            <Button v-if="!showFeedback" :disabled="!canSubmitAnswer" @click="checkAnswer">
              Submit Answer
            </Button>
            <Button v-else @click="nextQuestion">
              {{ isLastQuestion ? 'Complete Session' : 'Next Question' }}
              <ArrowRight class="h-4 w-4 ml-2" />
            </Button>
          </div>
        </CardContent>
      </Card>
    </template>
  </div>
</template>
