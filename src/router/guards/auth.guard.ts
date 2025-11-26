import type { NavigationGuardNext, RouteLocationNormalized } from 'vue-router'
import { useAuthStore } from '@/stores/auth.store'

/**
 * Authentication guard
 * Redirects to /login if user is not authenticated
 */
export async function authGuard(
  to: RouteLocationNormalized,
  from: RouteLocationNormalized,
  next: NavigationGuardNext,
) {
  const authStore = useAuthStore()

  // Initialize auth if not already done
  if (!authStore.initialized) {
    await authStore.initialize()
  }

  // Allow access to auth routes
  if (to.path.startsWith('/login') || to.path.startsWith('/signup')) {
    // Redirect to dashboard if already authenticated
    if (authStore.isAuthenticated) {
      if (authStore.isAdmin) return next('/admin/dashboard')
      if (authStore.isParent) return next('/parent/dashboard')
      if (authStore.isStudent) return next('/student/dashboard')
    }
    return next()
  }

  // Require authentication for all other routes
  if (!authStore.isAuthenticated) {
    return next(`/login?redirect=${to.fullPath}`)
  }

  next()
}
