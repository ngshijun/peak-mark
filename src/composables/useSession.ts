import { ref, computed } from 'vue'
import { sessionService } from '@/services/session.service'

export interface SessionAnswer {
  question_id: string
  user_answer: string
  is_correct: boolean
  time_spent_seconds: number
}

export function useSession() {
  const session = ref<any>(null)
  const questions = ref<any[]>([])
  const currentQuestionIndex = ref(0)
  const answers = ref<Map<string, SessionAnswer>>(new Map())
  const questionStartTime = ref<number>(Date.now())
  const loading = ref(true)

  const currentQuestion = computed(() => questions.value[currentQuestionIndex.value])
  const progress = computed(() => ((currentQuestionIndex.value + 1) / questions.value.length) * 100)
  const isLastQuestion = computed(() => currentQuestionIndex.value === questions.value.length - 1)
  const totalAnswered = computed(() => answers.value.size)

  /**
   * Start a new session or resume an existing one
   */
  async function startSession(params: { topicId?: string; sessionId?: string }) {
    try {
      if (params.sessionId) {
        await resumeExistingSession(params.sessionId)
      } else if (params.topicId) {
        await createNewSession(params.topicId)
      } else {
        throw new Error('Either topicId or sessionId must be provided')
      }

      questionStartTime.value = Date.now()
    } finally {
      loading.value = false
    }
  }

  /**
   * Resume an existing session
   */
  async function resumeExistingSession(sessionId: string) {
    const resumeData = await sessionService.resumeSession(sessionId)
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
  }

  /**
   * Create a new session
   */
  async function createNewSession(topicId: string) {
    const { session: newSession, questions: sessionQuestions } =
      await sessionService.createSession(topicId)
    session.value = newSession
    questions.value = sessionQuestions
  }

  /**
   * Submit an answer for the current question
   */
  function submitAnswer(answer: string, isCorrect: boolean) {
    const question = currentQuestion.value
    const timeSpent = Math.floor((Date.now() - questionStartTime.value) / 1000)

    const answerData: SessionAnswer = {
      question_id: question.id,
      user_answer: answer,
      is_correct: isCorrect,
      time_spent_seconds: timeSpent,
    }

    answers.value.set(question.id, answerData)
    return answerData
  }

  /**
   * Move to the next question
   */
  async function nextQuestion() {
    // Submit answer to database
    const answerData = answers.value.get(currentQuestion.value.id)
    if (answerData && session.value) {
      await sessionService.submitAnswer({
        session_id: session.value.id,
        question_id: answerData.question_id,
        question_order: currentQuestionIndex.value + 1,
        student_answer: answerData.user_answer || '',
        is_correct: answerData.is_correct,
        time_spent_seconds: answerData.time_spent_seconds,
      })
    }

    if (!isLastQuestion.value) {
      currentQuestionIndex.value++
      resetQuestionState()
    }
  }

  /**
   * Complete the current session
   */
  async function completeSession() {
    const correctAnswers = Array.from(answers.value.values()).filter((a) => a.is_correct).length
    const score = Math.round((correctAnswers / questions.value.length) * 100)
    const totalTime = Array.from(answers.value.values()).reduce(
      (sum, a) => sum + a.time_spent_seconds,
      0,
    )

    await sessionService.completeSession(session.value.id, score, totalTime)
  }

  /**
   * Reset question state for next question
   */
  function resetQuestionState() {
    questionStartTime.value = Date.now()
  }

  /**
   * Get answer for a specific question
   */
  function getAnswer(questionId: string) {
    return answers.value.get(questionId)
  }

  /**
   * Check if a question has been answered
   */
  function isQuestionAnswered(questionId: string) {
    return answers.value.has(questionId)
  }

  return {
    // State
    session,
    questions,
    currentQuestionIndex,
    answers,
    loading,
    questionStartTime,

    // Computed
    currentQuestion,
    progress,
    isLastQuestion,
    totalAnswered,

    // Actions
    startSession,
    submitAnswer,
    nextQuestion,
    completeSession,
    resetQuestionState,
    getAnswer,
    isQuestionAnswered,
  }
}
