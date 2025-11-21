import { supabase } from '../lib/supabase.ts'
import type { Profile, ProfileInsert, ProfileUpdate } from '@/types/domain.types'

export const profileService = {
  /**
   * Ensure profile exists for the current user
   * Creates profile from auth metadata if it doesn't exist
   * This is called on first login
   */
  async ensureProfileExists(userId: string): Promise<Profile | null> {
    // Check if profile exists
    const { data: existing, error: fetchError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle()

    if (fetchError) {
      throw new Error(fetchError.message)
    }

    if (existing) {
      return existing
    }

    // Get user metadata from auth
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser()

    if (userError || !user) {
      throw new Error(userError?.message || 'User not found')
    }

    // Create profile from auth metadata
    const profileData: ProfileInsert = {
      id: user.id,
      email: user.email?.toLowerCase() || '',
      full_name: user.user_metadata.full_name as string,
      date_of_birth: user.user_metadata.date_of_birth as string,
      role: (user.user_metadata.role || 'student') as 'admin' | 'parent' | 'student',
    }

    const { data: newProfile, error: insertError } = await supabase
      .from('profiles')
      .insert(profileData)
      .select()
      .single()

    if (insertError) {
      throw new Error(insertError.message)
    }

    return newProfile
  },

  /**
   * Get profile by user ID
   */
  async getProfile(userId: string): Promise<Profile | null> {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle()

    if (error) {
      throw new Error(error.message)
    }

    return data
  },

  /**
   * Update profile
   */
  async updateProfile(userId: string, updates: ProfileUpdate): Promise<Profile> {
    const { data, error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', userId)
      .select()
      .single()

    if (error) {
      throw new Error(error.message)
    }

    return data
  },

  /**
   * Get linked students for a parent
   */
  async getLinkedStudents(parentId: string): Promise<Profile[]> {
    const { data, error } = await supabase
      .from('parent_student_links')
      .select(
        `
        student:profiles!parent_student_links_student_id_fkey(*)
      `,
      )
      .eq('parent_id', parentId)

    if (error) {
      throw new Error(error.message)
    }

    return (data || []).map((link: any) => link.student).filter(Boolean)
  },

  /**
   * Get parent for a student
   */
  async getParent(studentId: string): Promise<Profile | null> {
    const { data, error } = await supabase
      .from('parent_student_links')
      .select(
        `
        parent:profiles!parent_student_links_parent_id_fkey(*)
      `,
      )
      .eq('student_id', studentId)
      .maybeSingle()

    if (error) {
      throw new Error(error.message)
    }

    return data?.parent || null
  },
}
