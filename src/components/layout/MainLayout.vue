<script setup lang="ts">
import { computed } from 'vue'
import { useAuth } from '@/composables/useAuth'
import AdminSidebar from './AdminSidebar.vue'
import ParentSidebar from './ParentSidebar.vue'
import StudentSidebar from './StudentSidebar.vue'
import ThemeToggle from './ThemeToggle.vue'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'
import { Separator } from '@/components/ui/separator'
import { SidebarInset, SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar'

interface Props {
  breadcrumbHome?: string
  breadcrumbHomeLabel?: string
  breadcrumbCurrent?: string
}

const props = withDefaults(defineProps<Props>(), {
  breadcrumbHome: '/',
  breadcrumbHomeLabel: 'Dashboard',
  breadcrumbCurrent: '',
})

const { profile } = useAuth()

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
              <BreadcrumbItem v-if="breadcrumbHome" class="hidden md:block">
                <BreadcrumbLink as-child>
                  <RouterLink :to="breadcrumbHome">
                    {{ breadcrumbHomeLabel }}
                  </RouterLink>
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator
                v-if="breadcrumbHome && breadcrumbCurrent"
                class="hidden md:block"
              />
              <BreadcrumbItem v-if="breadcrumbCurrent">
                <BreadcrumbPage>{{ breadcrumbCurrent }}</BreadcrumbPage>
              </BreadcrumbItem>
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
