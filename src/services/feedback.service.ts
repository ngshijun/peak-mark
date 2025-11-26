import { supabase } from '../lib/supabase.ts'
import type { QuestionFeedbackInsert } from '@/types/domain.types'
import { ApiError } from '@/utils/api-error'

export interface FeedbackData {
  questionId: string
  categories: {
    questionText: boolean
    questionGraphic: boolean
    answerOptions: boolean
    incorrectAnswer: boolean
    explanationText: boolean
    other: boolean
  }
  comments: string
}

export const feedbackService = {
  async submitFeedback(data: FeedbackData) {
    const feedbackData: QuestionFeedbackInsert = {
      question_id: data.questionId,
      issue_question_text: data.categories.questionText,
      issue_question_graphic: data.categories.questionGraphic,
      issue_answer_options: data.categories.answerOptions,
      issue_incorrect_answer: data.categories.incorrectAnswer,
      issue_explanation_text: data.categories.explanationText,
      issue_other: data.categories.other,
      comments: data.comments || null,
    }

    const { data: feedback, error } = await supabase
      .from('question_feedback')
      .insert(feedbackData)
      .select()
      .single()

    if (error) throw ApiError.fromSupabaseError(error)
    return feedback
  },

  async getFeedbackForQuestion(questionId: string) {
    const { data, error } = await supabase
      .from('question_feedback')
      .select('*')
      .eq('question_id', questionId)
      .order('created_at', { ascending: false })

    if (error) throw ApiError.fromSupabaseError(error)
    return data || []
  },

  async getStudentFeedback(studentId: string) {
    const { data, error } = await supabase
      .from('question_feedback')
      .select(
        `
        *,
        questions:question_id (
          id,
          question_text,
          topic_id
        )
      `,
      )
      .eq('created_by', studentId)
      .order('created_at', { ascending: false })

    if (error) throw ApiError.fromSupabaseError(error)
    return data || []
  },

  async getAllFeedback() {
    const { data, error } = await supabase
      .from('question_feedback')
      .select(
        `
        *,
        questions:question_id (
          id,
          question_text,
          type,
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
        ),
        profiles:created_by (
          id,
          full_name,
          email
        )
      `,
      )
      .order('created_at', { ascending: false })

    if (error) throw ApiError.fromSupabaseError(error)
    return data || []
  },
}
