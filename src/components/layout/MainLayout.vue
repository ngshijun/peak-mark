<script setup lang="ts">
import { computed } from 'vue'
import { useAuth } from '@/composables/useAuth'
import { useBreadcrumbs, type BreadcrumbItem } from '@/composables/useBreadcrumbs'
import AdminSidebar from './AdminSidebar.vue'
import ParentSidebar from './ParentSidebar.vue'
import StudentSidebar from './StudentSidebar.vue'
import ThemeToggle from './ThemeToggle.vue'
import {
  Breadcrumb,
  BreadcrumbItem as BreadcrumbItemComponent,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'
import { Separator } from '@/components/ui/separator'
import { SidebarInset, SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar'

interface Props {
  /**
   * Optional breadcrumb items to override auto-generation from route metadata.
   * If not provided, breadcrumbs will be automatically generated from router configuration.
   */
  breadcrumbs?: BreadcrumbItem[]
}

const props = defineProps<Props>()

const { profile } = useAuth()
const { breadcrumbs } = useBreadcrumbs(props.breadcrumbs)

const SidebarComponent = computed(() => {
  switch (profile.value?.role) {
    case 'admin':
      return AdminSidebar
    case 'parent':
      return ParentSidebar
    case 'student':
      return StudentSidebar
    default:
      return null
  }
})
</script>

<template>
  <SidebarProvider>
    <component :is="SidebarComponent" v-if="SidebarComponent" />
    <SidebarInset>
      <header
        class="flex h-16 shrink-0 items-center gap-2 transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12"
      >
        <div class="flex flex-1 items-center gap-2 px-4">
          <SidebarTrigger class="-ml-1" />
          <Separator orientation="vertical" class="mr-2 h-4" />
          <Breadcrumb>
            <BreadcrumbList>
              <template v-for="(item, index) in breadcrumbs" :key="item.path">
                <BreadcrumbItemComponent class="hidden md:block">
                  <BreadcrumbLink v-if="index < breadcrumbs.length - 1" as-child>
                    <RouterLink :to="item.path">{{ item.label }}</RouterLink>
                  </BreadcrumbLink>
                  <BreadcrumbPage v-else>{{ item.label }}</BreadcrumbPage>
                </BreadcrumbItemComponent>
                <BreadcrumbSeparator
                  v-if="index < breadcrumbs.length - 1"
                  class="hidden md:block"
                />
              </template>
            </BreadcrumbList>
          </Breadcrumb>
        </div>
        <div class="px-4">
          <ThemeToggle />
        </div>
      </header>
      <div class="flex flex-1 flex-col gap-4 p-4 pt-0">
        <slot />
      </div>
    </SidebarInset>
  </SidebarProvider>
</template>
