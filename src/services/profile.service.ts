import { supabase } from '../lib/supabase.ts'
import type { Profile, ProfileInsert, ProfileUpdate } from '@/types/domain.types'
import { ApiError } from '@/utils/api-error'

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
      throw ApiError.fromSupabaseError(fetchError)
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
      throw new ApiError(
        userError?.message || 'User not found',
        'USER_NOT_FOUND'
      )
    }

    // Validate and extract user metadata
    const fullName = user.user_metadata.full_name
    if (typeof fullName !== 'string' || !fullName.trim()) {
      throw new ApiError(
        'Missing or invalid full_name in user metadata',
        'INVALID_METADATA'
      )
    }

    const dateOfBirth = user.user_metadata.date_of_birth
    if (typeof dateOfBirth !== 'string' || !dateOfBirth) {
      throw new ApiError(
        'Missing or invalid date_of_birth in user metadata',
        'INVALID_METADATA'
      )
    }

    const role = user.user_metadata.role
    const validRoles = ['admin', 'parent', 'student'] as const
    const userRole = validRoles.includes(role) ? role : 'student'

    // Create profile from auth metadata
    const profileData: ProfileInsert = {
      id: user.id,
      email: user.email?.toLowerCase() || '',
      full_name: fullName,
      date_of_birth: dateOfBirth,
      role: userRole,
    }

    const { data: newProfile, error: insertError } = await supabase
      .from('profiles')
      .insert(profileData)
      .select()
      .single()

    if (insertError) {
      throw ApiError.fromSupabaseError(insertError)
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
      throw ApiError.fromSupabaseError(error)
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
      throw ApiError.fromSupabaseError(error)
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
      throw ApiError.fromSupabaseError(error)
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
      throw ApiError.fromSupabaseError(error)
    }

    return data?.parent || null
  },
}
