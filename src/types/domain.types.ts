import type { Database } from './database.types'
import type { UserRole, QuestionType, SessionStatus, InvitationStatus } from './enums'

// Profile types
export type Profile = Database['public']['Tables']['profiles']['Row']
export type ProfileInsert = Database['public']['Tables']['profiles']['Insert']
export type ProfileUpdate = Database['public']['Tables']['profiles']['Update']

// Parent-Student Link types
export type ParentStudentLink = Database['public']['Tables']['parent_student_links']['Row']

// Invitation types
export type Invitation = Database['public']['Tables']['invitations']['Row']

// Grade Level types
export type GradeLevel = Database['public']['Tables']['grade_levels']['Row']

// Subject types
export type Subject = Database['public']['Tables']['subjects']['Row']

// Topic types
export type Topic = Database['public']['Tables']['topics']['Row']

// Question types
export type Question = Database['public']['Tables']['questions']['Row']
export type QuestionInsert = Database['public']['Tables']['questions']['Insert']

// Practice Session types
export type PracticeSession = Database['public']['Tables']['practice_sessions']['Row']
export type PracticeSessionInsert = Database['public']['Tables']['practice_sessions']['Insert']
export type PracticeSessionUpdate = Database['public']['Tables']['practice_sessions']['Update']

// Session Question types
export type SessionQuestion = Database['public']['Tables']['session_questions']['Row']
export type SessionQuestionInsert = Database['public']['Tables']['session_questions']['Insert']

// Session Answer types
export type SessionAnswer = Database['public']['Tables']['session_answers']['Row']
export type SessionAnswerInsert = Database['public']['Tables']['session_answers']['Insert']

// Question Feedback types
export type QuestionFeedback = Database['public']['Tables']['question_feedback']['Row']
export type QuestionFeedbackInsert = Database['public']['Tables']['question_feedback']['Insert']
export type QuestionFeedbackUpdate = Database['public']['Tables']['question_feedback']['Update']

// Extended types for application use
export interface QuestionWithDetails extends Question {
  topic?: Topic
}

export interface SessionWithQuestions extends PracticeSession {
  session_questions?: SessionQuestion[]
  session_answers?: SessionAnswer[]
}

export interface SessionAnswerWithQuestion extends SessionAnswer {
  question?: Question
}
