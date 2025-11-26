import { supabase } from '../lib/supabase.ts'
import type { UserRole } from '@/types/enums'
import { ApiError } from '@/utils/api-error'

export interface SignUpData {
  email: string
  password: string
  fullName: string
  dateOfBirth: Date
  role: 'parent' | 'student' // Only parent or student can sign up
}

export interface SignInData {
  email: string
  password: string
}

export const authService = {
  /**
   * Sign up a new user (parent or student only)
   * Profile is NOT created here - it's created on first login
   */
  async signUp({ email, password, fullName, dateOfBirth, role }: SignUpData) {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          date_of_birth: dateOfBirth.toISOString().split('T')[0], // YYYY-MM-DD format
          role: role,
        },
      },
    })

    if (error) {
      throw ApiError.fromSupabaseError(error)
    }

    return data
  },

  /**
   * Sign in an existing user
   */
  async signIn({ email, password }: SignInData) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (error) {
      throw ApiError.fromSupabaseError(error)
    }

    return data
  },

  /**
   * Sign out the current user
   */
  async signOut() {
    const { error } = await supabase.auth.signOut()

    if (error) {
      throw ApiError.fromSupabaseError(error)
    }
  },

  /**
   * Get the current session
   */
  async getSession() {
    const { data, error } = await supabase.auth.getSession()

    if (error) {
      throw ApiError.fromSupabaseError(error)
    }

    return data.session
  },

  /**
   * Get the current user
   */
  async getUser() {
    const { data, error } = await supabase.auth.getUser()

    if (error) {
      throw ApiError.fromSupabaseError(error)
    }

    return data.user
  },

  /**
   * Listen to auth state changes
   */
  onAuthStateChange(callback: (event: string, session: any) => void) {
    return supabase.auth.onAuthStateChange(callback)
  },
}
