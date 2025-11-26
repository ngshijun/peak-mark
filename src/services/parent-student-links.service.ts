import { supabase } from '@/lib/supabase'
import type { Database } from '@/types/database.types'

type Profile = Database['public']['Tables']['profiles']['Row']

export interface LinkedStudent extends Profile {
  link_id: string
  linked_at: string
}

export interface LinkedParent extends Profile {
  link_id: string
  linked_at: string
}

export const parentStudentLinksService = {
  /**
   * Get all students linked to the current parent
   */
  async getLinkedStudents(): Promise<LinkedStudent[]> {
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) throw new Error('User not authenticated')

    const { data, error } = await supabase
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
      .order('created_at', { ascending: false })

    if (error) throw error

    // Transform the data to flatten the structure
    return (
      data?.map((link: any) => ({
        ...link.student,
        link_id: link.id,
        linked_at: link.created_at,
      })) || []
    )
  },

  /**
   * Get the parent linked to the current student
   */
  async getLinkedParent(): Promise<LinkedParent | null> {
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) throw new Error('User not authenticated')

    const { data, error } = await supabase
      .from('parent_student_links')
      .select(
        `
        id,
        created_at,
        parent_id
      `,
      )
      .eq('student_id', user.id)
      .maybeSingle()

    if (error) throw error
    if (!data) return null

    // Fetch parent profile separately
    const { data: parentProfile, error: profileError } = await supabase
      .from('profiles')
      .select('id, email, full_name, date_of_birth, grade_level, avatar_url, role, created_at, updated_at')
      .eq('id', data.parent_id)
      .single()

    if (profileError) throw profileError
    if (!parentProfile) return null

    // Transform the data to flatten the structure
    return {
      ...parentProfile,
      link_id: data.id,
      linked_at: data.created_at,
    }
  },

  /**
   * Check if a student is already linked to a parent
   */
  async isStudentLinked(studentId: string): Promise<boolean> {
    const { data, error } = await supabase
      .from('parent_student_links')
      .select('id')
      .eq('student_id', studentId)
      .limit(1)

    if (error) throw error
    return (data?.length || 0) > 0
  },

  /**
   * Check if the current user (student) has a parent
   */
  async hasParent(): Promise<boolean> {
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) throw new Error('User not authenticated')

    return await this.isStudentLinked(user.id)
  },

  /**
   * Remove a parent-student link
   */
  async removeLink(linkId: string): Promise<void> {
    const { error } = await supabase.from('parent_student_links').delete().eq('id', linkId)

    if (error) throw error
  },

  /**
   * Get student count for a parent
   */
  async getStudentCount(): Promise<number> {
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) throw new Error('User not authenticated')

    const { count, error } = await supabase
      .from('parent_student_links')
      .select('*', { count: 'exact', head: true })
      .eq('parent_id', user.id)

    if (error) throw error
    return count || 0
  },
}
