import { computed } from 'vue'
import { useRoute } from 'vue-router'
import type { RouteLocationNormalizedLoaded } from 'vue-router'

export interface BreadcrumbItem {
  label: string
  path: string
}

type BreadcrumbMetaFunction = (route: RouteLocationNormalizedLoaded) => string

/**
 * Composable for managing breadcrumbs in the application.
 *
 * By default, breadcrumbs are auto-generated from route metadata.
 * You can override by passing explicit breadcrumb items.
 *
 * Usage in router:
 * ```ts
 * {
 *   path: '/subjects',
 *   meta: { breadcrumb: 'Subjects' }
 * }
 * ```
 *
 * Or with dynamic labels:
 * ```ts
 * {
 *   path: '/subjects/:id',
 *   meta: { breadcrumb: (route) => route.params.name || 'Subject Details' }
 * }
 * ```
 *
 * Override in component:
 * ```vue
 * <MainLayout :breadcrumbs="[{ label: 'Custom', path: '/custom' }]" />
 * ```
 */
export function useBreadcrumbs(overrides?: BreadcrumbItem[]) {
  const route = useRoute()

  const breadcrumbs = computed<BreadcrumbItem[]>(() => {
    // If explicit breadcrumbs provided, use them
    if (overrides && overrides.length > 0) {
      return overrides
    }

    // Otherwise, auto-generate from route metadata
    const items: BreadcrumbItem[] = []

    route.matched.forEach((record) => {
      const breadcrumbMeta = record.meta.breadcrumb

      if (breadcrumbMeta) {
        let label: string

        // Support function-based breadcrumb labels for dynamic content
        if (typeof breadcrumbMeta === 'function') {
          label = (breadcrumbMeta as BreadcrumbMetaFunction)(route)
        } else {
          label = String(breadcrumbMeta)
        }

        // Build the full path by replacing params
        let path = record.path

        // Replace dynamic segments with actual param values
        Object.entries(route.params).forEach(([key, value]) => {
          path = path.replace(`:${key}`, String(value))
        })

        items.push({ label, path })
      }
    })

    return items
  })

  return { breadcrumbs }
}
