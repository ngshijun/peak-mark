import type { NavigationGuardNext, RouteLocationNormalized } from 'vue-router'
import { useAuthStore } from '@/stores/auth.store'

/**
 * Role-based access guard
 * Redirects users to their role-appropriate dashboard
 */
export function roleGuard(
  to: RouteLocationNormalized,
  from: RouteLocationNormalized,
  next: NavigationGuardNext,
) {
  const authStore = useAuthStore()

  // Skip for non-protected routes
  if (to.path.startsWith('/login') || to.path.startsWith('/signup') || to.path === '/setup') {
    return next()
  }

  const role = authStore.userRole

  // If role is null (no profile), redirect to setup
  if (!role) {
    return next('/setup')
  }

  // Admin routes
  if (to.path.startsWith('/admin')) {
    if (role !== 'admin') {
      return next(getRoleDashboard(role))
    }
  }

  // Parent routes
  if (to.path.startsWith('/parent')) {
    if (role !== 'parent') {
      return next(getRoleDashboard(role))
    }
  }

  // Student routes
  if (to.path.startsWith('/student')) {
    if (role !== 'student') {
      return next(getRoleDashboard(role))
    }
  }

  // Root path - redirect to role dashboard
  if (to.path === '/') {
    return next(getRoleDashboard(role))
  }

  next()
}

function getRoleDashboard(role: string | null): string {
  switch (role) {
    case 'admin':
      return '/admin/dashboard'
    case 'parent':
      return '/parent/dashboard'
    case 'student':
      return '/student/dashboard'
    default:
      return '/login'
  }
}
