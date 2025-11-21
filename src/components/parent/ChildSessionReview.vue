<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import {
  studentProgressService,
  type SessionWithDetails,
} from '@/services/student-progress.service'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'
import { CheckCircle2, XCircle, ArrowLeft, Clock } from 'lucide-vue-next'

interface Props {
  session: SessionWithDetails
  studentId: string
}

const props = defineProps<Props>()
const emit = defineEmits<{
  back: []
}>()

const answers = ref<any[]>([])
const loading = ref(true)

const totalQuestions = computed(() => answers.value.length)
const correctAnswers = computed(() => answers.value.filter((a) => a.is_correct).length)
const score = computed(() =>
  totalQuestions.value > 0 ? Math.round((correctAnswers.value / totalQuestions.value) * 100) : 0,
)
const totalTime = computed(() =>
  answers.value.reduce((sum, a) => sum + (a.time_spent_seconds || 0), 0),
)

function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${mins}m ${secs}s`
}

function formatShortDate(dateString: string | null): string {
  if (!dateString) return '-'
  const date = new Date(dateString)
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
  }).format(date)
}

function getScoreColor(score: number): string {
  if (score >= 80) return 'text-green-600'
  if (score >= 60) return 'text-yellow-600'
  return 'text-red-600'
}

async function loadSessionReview() {
  try {
    answers.value = await studentProgressService.getSessionDetails(
      props.session.id,
      props.studentId,
    )
  } catch (error) {
    console.error('Failed to load session review:', error)
    answers.value = []
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  loadSessionReview()
})
</script>

<template>
  <div class="space-y-4">
    <div class="flex items-center gap-4">
      <Button variant="ghost" size="sm" @click="emit('back')">
        <ArrowLeft class="h-4 w-4 mr-2" />
        Back to History
      </Button>
    </div>

    <div v-if="loading" class="text-center py-8 text-gray-500">Loading session review...</div>

    <template v-else>
      <!-- Session Summary -->
      <Card>
        <CardHeader>
          <div class="flex items-start justify-between">
            <div>
              <CardTitle>{{ session.topics?.name || 'Session Review' }}</CardTitle>
              <CardDescription>
                {{ session.topics?.subjects?.name || '' }}
                • {{ formatShortDate(session.completed_at || session.started_at) }}
              </CardDescription>
            </div>
            <Badge variant="outline" class="text-lg px-4 py-2">
              <span :class="getScoreColor(score)">{{ score }}%</span>
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div class="grid gap-4 md:grid-cols-3">
            <div class="flex items-center gap-3">
              <CheckCircle2 class="h-5 w-5 text-green-600" />
              <div>
                <div class="text-sm text-gray-500">Correct</div>
                <div class="font-semibold">{{ correctAnswers }} / {{ totalQuestions }}</div>
              </div>
            </div>
            <div class="flex items-center gap-3">
              <XCircle class="h-5 w-5 text-red-600" />
              <div>
                <div class="text-sm text-gray-500">Incorrect</div>
                <div class="font-semibold">{{ totalQuestions - correctAnswers }}</div>
              </div>
            </div>
            <div class="flex items-center gap-3">
              <Clock class="h-5 w-5 text-gray-400" />
              <div>
                <div class="text-sm text-gray-500">Total Time</div>
                <div class="font-semibold">{{ formatTime(totalTime) }}</div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <!-- Questions Review -->
      <div class="space-y-4">
        <h3 class="text-lg font-semibold">Question Review</h3>

        <ScrollArea class="max-h-[60vh]">
          <div class="space-y-4 pr-4">
            <Card v-for="(answer, index) in answers" :key="answer.id">
              <CardHeader>
                <div class="flex items-start justify-between">
                  <div class="flex items-start gap-3 flex-1">
                    <Badge :variant="answer.is_correct ? 'default' : 'destructive'" class="mt-1">
                      Question {{ index + 1 }}
                    </Badge>
                    <div class="flex-1">
                      <div class="font-medium mb-2">{{ answer.questions?.question_text }}</div>
                      <div class="text-sm text-gray-500">
                        Time: {{ formatTime(answer.time_spent_seconds) }}
                      </div>
                    </div>
                  </div>
                  <div class="flex items-center gap-2">
                    <CheckCircle2 v-if="answer.is_correct" class="h-6 w-6 text-green-600" />
                    <XCircle v-else class="h-6 w-6 text-red-600" />
                  </div>
                </div>
              </CardHeader>
              <CardContent class="space-y-4">
                <!-- Question Image -->
                <div v-if="answer.questions?.image_url" class="mb-4">
                  <img
                    :src="answer.questions.image_url"
                    :alt="answer.questions.question_text"
                    class="max-w-full h-auto rounded-lg border border-gray-200"
                    loading="lazy"
                  />
                </div>

                <!-- Options for MCQ -->
                <div v-if="answer.questions?.type === 'multiple_choice'" class="space-y-2">
                  <div class="text-sm font-medium text-gray-700">Options:</div>
                  <div class="space-y-2">
                    <div
                      v-for="option in answer.questions?.options"
                      :key="option"
                      class="flex items-center gap-2 p-2 rounded border"
                      :class="{
                        'border-green-500 bg-green-50': option === answer.questions?.correct_answer,
                        'border-red-500 bg-red-50':
                          option === answer.student_answer && !answer.is_correct,
                        'border-gray-200':
                          option !== answer.questions?.correct_answer &&
                          option !== answer.student_answer,
                      }"
                    >
                      <CheckCircle2
                        v-if="option === answer.questions?.correct_answer"
                        class="h-4 w-4 text-green-600 flex-shrink-0"
                      />
                      <XCircle
                        v-else-if="option === answer.student_answer && !answer.is_correct"
                        class="h-4 w-4 text-red-600 flex-shrink-0"
                      />
                      <span
                        class="flex-1"
                        :class="{
                          'font-semibold text-green-700':
                            option === answer.questions?.correct_answer,
                          'font-semibold text-red-700':
                            option === answer.student_answer && !answer.is_correct,
                        }"
                      >
                        {{ option }}
                      </span>
                    </div>
                  </div>
                </div>

                <!-- Fill in Blank -->
                <div v-else-if="answer.questions?.type === 'fill_in_blank'" class="space-y-2">
                  <div>
                    <div class="text-sm font-medium text-gray-700 mb-1">Student's Answer:</div>
                    <div
                      class="p-3 rounded border"
                      :class="{
                        'border-green-500 bg-green-50': answer.is_correct,
                        'border-red-500 bg-red-50': !answer.is_correct,
                      }"
                    >
                      {{ answer.student_answer }}
                    </div>
                  </div>
                  <div v-if="!answer.is_correct">
                    <div class="text-sm font-medium text-gray-700 mb-1">Correct Answer:</div>
                    <div class="p-3 rounded border border-green-500 bg-green-50">
                      {{ answer.questions?.correct_answer }}
                    </div>
                  </div>
                </div>

                <!-- Explanation -->
                <div v-if="answer.questions?.explanation" class="pt-2">
                  <Separator class="mb-3" />
                  <div class="text-sm">
                    <div class="font-medium text-gray-700 mb-1">Explanation:</div>
                    <div class="text-gray-600">{{ answer.questions.explanation }}</div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <div v-if="answers.length === 0" class="py-8 text-center text-muted-foreground">
              No answers found for this session.
            </div>
          </div>
        </ScrollArea>
      </div>
    </template>
  </div>
</template>
