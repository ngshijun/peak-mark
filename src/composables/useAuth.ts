import { storeToRefs } from 'pinia'
import { useAuthStore } from '@/stores/auth.store'

export function useAuth() {
  const authStore = useAuthStore()

  const { user, profile, loading, isAuthenticated, userRole, isAdmin, isParent, isStudent } =
    storeToRefs(authStore)

  const { initialize, signUp, signIn, signOut, updateProfile, loadProfile, setupAuthListener } =
    authStore

  return {
    // State
    user,
    profile,
    loading,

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
    setupAuthListener,
  }
}
