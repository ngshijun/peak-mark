import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { User } from '@supabase/supabase-js'
import type { Profile } from '@/types/domain.types'
import { authService } from '@/services/auth.service'
import { profileService } from '@/services/profile.service'
import router from '@/router'

export const useAuthStore = defineStore('auth', () => {
  // State
  const user = ref<User | null>(null)
  const profile = ref<Profile | null>(null)
  const loading = ref(false)
  const initialized = ref(false)

  // Getters
  const isAuthenticated = computed(() => !!user.value)
  const userRole = computed(() => profile.value?.role || null)
  const isAdmin = computed(() => userRole.value === 'admin')
  const isParent = computed(() => userRole.value === 'parent')
  const isStudent = computed(() => userRole.value === 'student')

  // Actions
  async function initialize() {
    if (initialized.value) return

    loading.value = true

    try {
      const session = await authService.getSession()

      if (session?.user) {
        user.value = session.user

        // Ensure profile exists (creates if first login)
        const userProfile = await profileService.ensureProfileExists(session.user.id)
        profile.value = userProfile
      }
    } catch (error) {
      console.error('Failed to initialize auth:', error)
    } finally {
      loading.value = false
      initialized.value = true
    }
  }

  async function signUp(data: {
    email: string
    password: string
    fullName: string
    dateOfBirth: Date
    role: 'parent' | 'student'
  }) {
    loading.value = true

    try {
      await authService.signUp(data)
      // Note: Profile is NOT created here
      // User needs to verify email and sign in
      // Profile will be created on first successful sign in
    } catch (error) {
      throw error
    } finally {
      loading.value = false
    }
  }

  async function signIn(email: string, password: string) {
    loading.value = true

    try {
      const { user: authUser } = await authService.signIn({ email, password })

      if (authUser) {
        user.value = authUser

        // Ensure profile exists (creates if first login)
        const userProfile = await profileService.ensureProfileExists(authUser.id)
        profile.value = userProfile
      }
    } catch (error) {
      throw error
    } finally {
      loading.value = false
    }
  }

  async function signOut() {
    loading.value = true

    try {
      await authService.signOut()
      user.value = null
      profile.value = null
      // Redirect to login page after successful sign out
      router.push('/login')
    } catch (error) {
      throw error
    } finally {
      loading.value = false
    }
  }

  async function updateProfile(updates: Partial<Profile>) {
    if (!user.value) throw new Error('User not authenticated')

    loading.value = true

    try {
      const updated = await profileService.updateProfile(user.value.id, updates)
      profile.value = updated
    } catch (error) {
      throw error
    } finally {
      loading.value = false
    }
  }

  async function loadProfile() {
    if (!user.value) return

    try {
      const userProfile = await profileService.getProfile(user.value.id)
      profile.value = userProfile
    } catch (error) {
      console.error('Failed to load profile:', error)
    }
  }

  return {
    // State
    user,
    profile,
    loading,
    initialized,

    // Getters
    isAuthenticated,
    userRole,
    isAdmin,
    isParent,
    isStudent,

    // Actions
    initialize,
    signUp,
    signIn,
    signOut,
    updateProfile,
    loadProfile,
  }
})
