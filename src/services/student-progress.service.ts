import { supabase } from '@/lib/supabase'
import type { Database } from '@/types/database.types'

type Profile = Database['public']['Tables']['profiles']['Row']
type PracticeSession = Database['public']['Tables']['practice_sessions']['Row']

export interface StudentWithStats extends Profile {
  link_id: string
  linked_at: string
  total_sessions: number
  completed_sessions: number
  average_score: number | null
  total_time_seconds: number
  last_session_at: string | null
}

export interface SessionWithDetails extends PracticeSession {
  topics: {
    id: string
    name: string
    subjects: {
      id: string
      name: string
      grade_levels: {
        id: string
        name: string
      } | null
    } | null
  } | null
}

export const studentProgressService = {
  /**
   * Get all linked students with their progress stats
   */
  async getLinkedStudentsWithStats(): Promise<StudentWithStats[]> {
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) throw new Error('User not authenticated')

    // Get linked students
    const { data: links, error: linksError } = await supabase
      .from('parent_student_links')
      .select(
        `
        id,
        created_at,
        student:student_id (
          id,
          full_name,
          date_of_birth,
          grade_level,
          avatar_url,
          role,
          created_at,
          updated_at
        )
      `,
      )
      .eq('parent_id', user.id)

    if (linksError) throw linksError
    if (!links || links.length === 0) return []

    // Get session stats for each student
    const studentsWithStats: StudentWithStats[] = await Promise.all(
      links.map(async (link: any) => {
        const studentId = link.student.id

        // Get all sessions for this student
        const { data: sessions, error: sessionsError } = await supabase
          .from('practice_sessions')
          .select('id, status, total_score, total_time_seconds, completed_at')
          .eq('student_id', studentId)

        if (sessionsError) throw sessionsError

        const completedSessions = sessions?.filter((s) => s.status === 'completed') || []
        const totalScore = completedSessions.reduce((sum, s) => sum + (s.total_score || 0), 0)
        const totalTime = completedSessions.reduce((sum, s) => sum + (s.total_time_seconds || 0), 0)
        const avgScore =
          completedSessions.length > 0 ? Math.round(totalScore / completedSessions.length) : null

        // Get last session date
        const lastSession = completedSessions.sort(
          (a, b) =>
            new Date(b.completed_at || 0).getTime() - new Date(a.completed_at || 0).getTime(),
        )[0]

        return {
          ...link.student,
          link_id: link.id,
          linked_at: link.created_at,
          total_sessions: sessions?.length || 0,
          completed_sessions: completedSessions.length,
          average_score: avgScore,
          total_time_seconds: totalTime,
          last_session_at: lastSession?.completed_at || null,
        }
      }),
    )

    return studentsWithStats
  },

  /**
   * Get a specific student's profile (must be linked)
   */
  async getLinkedStudent(studentId: string): Promise<Profile | null> {
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) throw new Error('User not authenticated')

    // Verify the student is linked to this parent
    const { data: link, error: linkError } = await supabase
      .from('parent_student_links')
      .select('student:student_id (*)')
      .eq('parent_id', user.id)
      .eq('student_id', studentId)
      .single()

    if (linkError || !link) return null

    return (link as any).student
  },

  /**
   * Get all sessions for a linked student
   */
  async getStudentSessions(studentId: string): Promise<SessionWithDetails[]> {
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) throw new Error('User not authenticated')

    // Verify the student is linked to this parent
    const { data: link, error: linkError } = await supabase
      .from('parent_student_links')
      .select('id')
      .eq('parent_id', user.id)
      .eq('student_id', studentId)
      .single()

    if (linkError || !link) {
      throw new Error('Student not linked to your account')
    }

    // Get all sessions with topic details
    const { data: sessions, error: sessionsError } = await supabase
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

    if (sessionsError) throw sessionsError

    return (sessions as SessionWithDetails[]) || []
  },

  /**
   * Get session details with answers for review
   */
  async getSessionDetails(sessionId: string, studentId: string) {
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) throw new Error('User not authenticated')

    // Verify the student is linked to this parent
    const { data: link, error: linkError } = await supabase
      .from('parent_student_links')
      .select('id')
      .eq('parent_id', user.id)
      .eq('student_id', studentId)
      .single()

    if (linkError || !link) {
      throw new Error('Student not linked to your account')
    }

    // Get session with answers
    const { data: answers, error: answersError } = await supabase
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

    if (answersError) throw answersError

    return answers || []
  },

  /**
   * Get summary statistics for a student
   */
  async getStudentStats(studentId: string) {
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) throw new Error('User not authenticated')

    // Verify the student is linked
    const { data: link, error: linkError } = await supabase
      .from('parent_student_links')
      .select('id')
      .eq('parent_id', user.id)
      .eq('student_id', studentId)
      .single()

    if (linkError || !link) {
      throw new Error('Student not linked to your account')
    }

    // Get all completed sessions
    const { data: sessions, error: sessionsError } = await supabase
      .from('practice_sessions')
      .select('total_score, total_time_seconds, completed_at, topic_id')
      .eq('student_id', studentId)
      .eq('status', 'completed')

    if (sessionsError) throw sessionsError

    if (!sessions || sessions.length === 0) {
      return {
        totalSessions: 0,
        averageScore: null,
        totalTimeSeconds: 0,
        topicBreakdown: [],
      }
    }

    // Calculate stats
    const totalScore = sessions.reduce((sum, s) => sum + (s.total_score || 0), 0)
    const totalTime = sessions.reduce((sum, s) => sum + (s.total_time_seconds || 0), 0)
    const avgScore = Math.round(totalScore / sessions.length)

    // Get topic breakdown
    const topicCounts = sessions.reduce(
      (acc, s) => {
        acc[s.topic_id] = (acc[s.topic_id] || 0) + 1
        return acc
      },
      {} as Record<string, number>,
    )

    // Get topic names
    const topicIds = Object.keys(topicCounts)
    const { data: topics } = await supabase.from('topics').select('id, name').in('id', topicIds)

    const topicBreakdown =
      topics?.map((t) => ({
        topicId: t.id,
        topicName: t.name,
        sessionCount: topicCounts[t.id],
      })) || []

    return {
      totalSessions: sessions.length,
      averageScore: avgScore,
      totalTimeSeconds: totalTime,
      topicBreakdown,
    }
  },
}
