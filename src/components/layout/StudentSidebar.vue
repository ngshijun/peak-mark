<script setup lang="ts">
import { GraduationCap, BookOpen, History, Users, LayoutDashboard } from 'lucide-vue-next'
import { useAuth } from '@/composables/useAuth'
import NavMain from './NavMain.vue'
import NavUser from './NavUser.vue'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from '@/components/ui/sidebar'

const { profile } = useAuth()

const navMain = [
  {
    title: 'Dashboard',
    icon: LayoutDashboard,
    isActive: true,
    items: [
      {
        title: 'Overview',
        url: '/student/dashboard',
      },
    ],
  },
  {
    title: 'Practice',
    icon: BookOpen,
    items: [
      {
        title: 'Browse Topics',
        url: '/student/practice',
      },
    ],
  },
  {
    title: 'History',
    icon: History,
    items: [
      {
        title: 'Past Sessions',
        url: '/student/history',
      },
    ],
  },
  {
    title: 'Parent',
    icon: Users,
    items: [
      {
        title: 'My Parent',
        url: '/student/invitations',
      },
    ],
  },
]
</script>

<template>
  <Sidebar collapsible="icon">
    <SidebarHeader>
      <SidebarMenu>
        <SidebarMenuItem>
          <SidebarMenuButton size="lg" as-child>
            <RouterLink to="/student">
              <div
                class="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground"
              >
                <GraduationCap class="size-4" />
              </div>
              <div class="grid flex-1 text-left text-sm leading-tight">
                <span class="truncate font-semibold">Peak Mark</span>
                <span class="truncate text-xs">Student Portal</span>
              </div>
            </RouterLink>
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>
    </SidebarHeader>
    <SidebarContent>
      <NavMain :items="navMain" />
    </SidebarContent>
    <SidebarFooter>
      <NavUser
        :user="{ name: profile?.full_name || '', email: '', avatar: profile?.avatar_url || '' }"
      />
    </SidebarFooter>
    <SidebarRail />
  </Sidebar>
</template>
