import { supabase } from '../lib/supabase.ts'
import type { Topic } from '@/types/domain.types'

export const topicService = {
  async getAll(): Promise<Topic[]> {
    const { data, error } = await supabase.from('topics').select('*').order('name')

    if (error) throw error
    return data || []
  },

  async getBySubject(subjectId: string): Promise<Topic[]> {
    const { data, error } = await supabase
      .from('topics')
      .select('*')
      .eq('subject_id', subjectId)
      .order('name')

    if (error) throw error
    return data || []
  },

  async getById(id: string): Promise<Topic | null> {
    const { data, error } = await supabase.from('topics').select('*').eq('id', id).single()

    if (error) throw error
    return data
  },

  async create(topic: Omit<Topic, 'id' | 'created_at'>): Promise<Topic> {
    const { data, error } = await supabase.from('topics').insert(topic).select().single()

    if (error) throw error
    return data
  },

  async update(id: string, updates: Partial<Omit<Topic, 'id' | 'created_at'>>): Promise<Topic> {
    const { data, error } = await supabase
      .from('topics')
      .update(updates)
      .eq('id', id)
      .select()
      .single()

    if (error) throw error
    return data
  },

  async delete(id: string): Promise<void> {
    const { error } = await supabase.from('topics').delete().eq('id', id)

    if (error) throw error
  },
}
