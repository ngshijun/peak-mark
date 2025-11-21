import { supabase } from '../lib/supabase.ts'
import type { Question } from '@/types/domain.types'
import type { Database } from '@/types/database.types'

type QuestionInsert = Database['public']['Tables']['questions']['Insert']
type QuestionUpdate = Database['public']['Tables']['questions']['Update']

export const questionService = {
  async getAll(): Promise<Question[]> {
    const { data, error } = await supabase
      .from('questions')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) throw error
    return data || []
  },

  async getByTopic(topicId: string): Promise<Question[]> {
    const { data, error } = await supabase
      .from('questions')
      .select('*')
      .eq('topic_id', topicId)
      .order('created_at', { ascending: false })

    if (error) throw error
    return data || []
  },

  async getById(id: string): Promise<Question | null> {
    const { data, error } = await supabase.from('questions').select('*').eq('id', id).single()

    if (error) throw error
    return data
  },

  async create(question: QuestionInsert): Promise<Question> {
    const { data, error } = await supabase.from('questions').insert(question).select().single()

    if (error) throw error
    return data
  },

  async update(id: string, updates: QuestionUpdate): Promise<Question> {
    const { data, error } = await supabase
      .from('questions')
      .update(updates)
      .eq('id', id)
      .select()
      .single()

    if (error) throw error
    return data
  },

  async delete(id: string): Promise<void> {
    const { error } = await supabase.from('questions').delete().eq('id', id)

    if (error) throw error
  },

  async getWithDetails(topicId?: string) {
    let query = supabase
      .from('questions')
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
              name,
              display_order
            )
          )
        )
      `,
      )
      .order('created_at', { ascending: false })

    if (topicId) {
      query = query.eq('topic_id', topicId)
    }

    const { data, error } = await query

    if (error) throw error
    return data || []
  },
}
