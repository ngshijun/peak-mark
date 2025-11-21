import type { NavigationGuardNext, RouteLocationNormalized } from 'vue-router'
import { useAuthStore } from '@/stores/auth.store'

/**
 * Profile guard
 * Ensures profile exists and is complete before allowing access
 * Redirects to /setup if profile is missing or incomplete
 */
export async function profileGuard(
  to: RouteLocationNormalized,
  from: RouteLocationNormalized,
  next: NavigationGuardNext,
) {
  const authStore = useAuthStore()

  // Skip check for auth routes and setup route
  if (to.path.startsWith('/login') || to.path.startsWith('/signup') || to.path === '/setup') {
    return next()
  }

  // Check if profile exists
  if (!authStore.profile && authStore.user) {
    // Try to load/create profile
    await authStore.loadProfile()
  }

  // If still no profile, redirect to setup
  if (!authStore.profile && to.path !== '/setup') {
    return next('/setup')
  }

  // Students must have grade_level before using app
  if (
    authStore.profile?.role === 'student' &&
    !authStore.profile.grade_level &&
    to.path !== '/setup'
  ) {
    return next('/setup')
  }

  next()
}
