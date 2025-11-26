import { supabase } from '../lib/supabase.ts'
import type { Database } from '@/types/database.types'
import { ApiError } from '@/utils/api-error'

type Session = Database['public']['Tables']['practice_sessions']['Row']
type SessionInsert = Database['public']['Tables']['practice_sessions']['Insert']
type SessionUpdate = Database['public']['Tables']['practice_sessions']['Update']
type SessionQuestion = Database['public']['Tables']['session_questions']['Row']
type SessionAnswer = Database['public']['Tables']['session_answers']['Row']
type SessionAnswerInsert = Database['public']['Tables']['session_answers']['Insert']

export const sessionService = {
  async createSession(topicId: string): Promise<{ session: Session; questions: any[] }> {
    // Get current user
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) throw new ApiError('User not authenticated', 'UNAUTHENTICATED')

    // Start a session
    const { data: session, error: sessionError } = await supabase
      .from('practice_sessions')
      .insert({
        student_id: user.id,
        topic_id: topicId,
        status: 'in_progress',
      })
      .select()
      .single()

    if (sessionError) throw ApiError.fromSupabaseError(sessionError)

    // Get 10 random questions for this topic
    const { data: questions, error: questionsError } = await supabase
      .from('questions')
      .select('*')
      .eq('topic_id', topicId)
      .limit(10)

    if (questionsError) throw ApiError.fromSupabaseError(questionsError)

    if (!questions || questions.length === 0) {
      throw new ApiError('No questions available for this topic', 'NO_QUESTIONS')
    }

    // Shuffle and pick up to 10 questions
    const shuffled = questions.sort(() => Math.random() - 0.5)
    const selectedQuestions = shuffled.slice(0, Math.min(10, shuffled.length))

    // Store the selected questions in session_questions
    const sessionQuestions = selectedQuestions.map((q, index) => ({
      session_id: session.id,
      question_id: q.id,
      question_order: index + 1,
    }))

    const { error: sqError } = await supabase.from('session_questions').insert(sessionQuestions)

    if (sqError) throw ApiError.fromSupabaseError(sqError)

    return { session, questions: selectedQuestions }
  },

  async getSession(sessionId: string) {
    const { data, error } = await supabase
      .from('practice_sessions')
      .select(
        `
        *,
        topics:topic_id (
          id,
          name,
          subjects:subject_id (
            id,
            name,
            grade_levels:grade_level_id (
              id,
              name
            )
          )
        )
      `,
      )
      .eq('id', sessionId)
      .single()

    if (error) throw ApiError.fromSupabaseError(error)
    return data
  },

  async getSessionQuestions(sessionId: string) {
    const { data, error } = await supabase
      .from('session_questions')
      .select(
        `
        *,
        questions:question_id (*)
      `,
      )
      .eq('session_id', sessionId)
      .order('question_order')

    if (error) throw ApiError.fromSupabaseError(error)
    return data
  },

  async getSessionAnswers(sessionId: string): Promise<SessionAnswer[]> {
    const { data, error } = await supabase
      .from('session_answers')
      .select('*')
      .eq('session_id', sessionId)

    if (error) throw ApiError.fromSupabaseError(error)
    return data || []
  },

  async submitAnswer(answer: SessionAnswerInsert) {
    // Record start time if not provided
    const answerData = {
      ...answer,
      time_spent_seconds: answer.time_spent_seconds || 0,
    }

    const { data, error } = await supabase
      .from('session_answers')
      .insert(answerData)
      .select()
      .single()

    if (error) throw ApiError.fromSupabaseError(error)
    return data
  },

  async completeSession(sessionId: string, score: number, totalTimeSeconds: number) {
    const { data, error } = await supabase
      .from('practice_sessions')
      .update({
        status: 'completed',
        total_score: score,
        total_time_seconds: totalTimeSeconds,
        completed_at: new Date().toISOString(),
      })
      .eq('id', sessionId)
      .select()
      .single()

    if (error) throw ApiError.fromSupabaseError(error)
    return data
  },

  async getStudentSessions(studentId: string) {
    const { data, error } = await supabase
      .from('practice_sessions')
      .select(
        `
        *,
        topics:topic_id (
          id,
          name,
          subjects:subject_id (
            id,
            name,
            grade_levels:grade_level_id (
              id,
              name
            )
          )
        )
      `,
      )
      .eq('student_id', studentId)
      .order('started_at', { ascending: false })

    if (error) throw ApiError.fromSupabaseError(error)
    return data || []
  },

  async resumeSession(sessionId: string) {
    const session = await this.getSession(sessionId)
    const questions = await this.getSessionQuestions(sessionId)
    const answers = await this.getSessionAnswers(sessionId)

    return {
      session,
      questions,
      answers,
    }
  },

  async getSessionReview(sessionId: string) {
    const { data, error } = await supabase
      .from('session_answers')
      .select(
        `
        *,
        questions:question_id (
          id,
          question_text,
          type,
          correct_answer,
          options,
          explanation,
          image_url
        )
      `,
      )
      .eq('session_id', sessionId)
      .order('question_order')

    if (error) throw ApiError.fromSupabaseError(error)
    return data || []
  },
}
