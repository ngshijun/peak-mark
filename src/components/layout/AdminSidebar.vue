<script setup lang="ts">
import {
  GraduationCap,
  BookOpen,
  FileQuestion,
  Users,
  LayoutDashboard,
  MessageSquare,
} from 'lucide-vue-next'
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
        url: '/admin/dashboard',
      },
    ],
  },
  {
    title: 'Curriculum',
    icon: BookOpen,
    items: [
      {
        title: 'Grade Levels',
        url: '/admin/grade-levels',
      },
      {
        title: 'Subjects',
        url: '/admin/subjects',
      },
      {
        title: 'Topics',
        url: '/admin/topics',
      },
    ],
  },
  {
    title: 'Questions',
    icon: FileQuestion,
    items: [
      {
        title: 'Question Bank',
        url: '/admin/questions',
      },
      {
        title: 'Statistics',
        url: '/admin/question-statistics',
      },
      {
        title: 'Feedback',
        url: '/admin/feedback',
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
            <RouterLink to="/admin">
              <div
                class="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground"
              >
                <GraduationCap class="size-4" />
              </div>
              <div class="grid flex-1 text-left text-sm leading-tight">
                <span class="truncate font-semibold">Peak Mark</span>
                <span class="truncate text-xs">Admin Portal</span>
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
