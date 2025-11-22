/// <reference types="vite/client" />

import 'vue-router'

declare module 'vue-router' {
  interface RouteMeta {
    requiresAuth?: boolean
    requiredRole?: 'admin' | 'parent' | 'student'
    breadcrumb?: string | ((route: RouteLocationNormalizedLoaded) => string)
  }
}
