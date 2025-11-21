import { supabase } from '../lib/supabase.ts'
import type { Subject } from '@/types/domain.types'

export const subjectService = {
  async getAll(): Promise<Subject[]> {
    const { data, error } = await supabase.from('subjects').select('*').order('name')

    if (error) throw error
    return data || []
  },

  async getByGradeLevel(gradeLevelId: string): Promise<Subject[]> {
    const { data, error } = await supabase
      .from('subjects')
      .select('*')
      .eq('grade_level_id', gradeLevelId)
      .order('name')

    if (error) throw error
    return data || []
  },

  async getById(id: string): Promise<Subject | null> {
    const { data, error } = await supabase.from('subjects').select('*').eq('id', id).single()

    if (error) throw error
    return data
  },

  async create(subject: Omit<Subject, 'id' | 'created_at'>): Promise<Subject> {
    const { data, error } = await supabase.from('subjects').insert(subject).select().single()

    if (error) throw error
    return data
  },

  async update(id: string, updates: Partial<Omit<Subject, 'id' | 'created_at'>>): Promise<Subject> {
    const { data, error } = await supabase
      .from('subjects')
      .update(updates)
      .eq('id', id)
      .select()
      .single()

    if (error) throw error
    return data
  },

  async delete(id: string): Promise<void> {
    const { error } = await supabase.from('subjects').delete().eq('id', id)

    if (error) throw error
  },
}
