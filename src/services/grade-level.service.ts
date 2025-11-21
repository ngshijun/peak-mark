import { supabase } from '../lib/supabase.ts'
import type { GradeLevel } from '@/types/domain.types'

export const gradeLevelService = {
  async getAll(): Promise<GradeLevel[]> {
    const { data, error } = await supabase.from('grade_levels').select('*').order('display_order')

    if (error) throw error
    return data || []
  },

  async getById(id: string): Promise<GradeLevel | null> {
    const { data, error } = await supabase.from('grade_levels').select('*').eq('id', id).single()

    if (error) throw error
    return data
  },

  async create(gradeLevel: Omit<GradeLevel, 'id' | 'created_at'>): Promise<GradeLevel> {
    const { data, error } = await supabase.from('grade_levels').insert(gradeLevel).select().single()

    if (error) throw error
    return data
  },

  async update(
    id: string,
    updates: Partial<Omit<GradeLevel, 'id' | 'created_at'>>,
  ): Promise<GradeLevel> {
    const { data, error } = await supabase
      .from('grade_levels')
      .update(updates)
      .eq('id', id)
      .select()
      .single()

    if (error) throw error
    return data
  },

  async delete(id: string): Promise<void> {
    const { error } = await supabase.from('grade_levels').delete().eq('id', id)

    if (error) throw error
  },
}
