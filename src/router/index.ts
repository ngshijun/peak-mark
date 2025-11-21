import { createRouter, createWebHistory } from 'vue-router'
import { authGuard } from './guards/auth.guard'
import { profileGuard } from './guards/profile.guard'
import { roleGuard } from './guards/role.guard'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      redirect: '/student', // Will be redirected by role guard
    },
    // Auth routes
    {
      path: '/login',
      name: 'login',
      component: () => import('@/views/auth/LoginForm.vue'),
    },
    {
      path: '/signup',
      name: 'signup',
      component: () => import('@/views/auth/SignupForm.vue'),
    },
    {
      path: '/setup',
      name: 'setup',
      component: () => import('@/views/auth/ProfileSetup.vue'),
    },
    // Admin routes
    {
      path: '/admin',
      redirect: '/admin/grade-levels',
      meta: { requiresAuth: true, requiredRole: 'admin' },
    },
    {
      path: '/admin/grade-levels',
      name: 'admin-grade-levels',
      component: () => import('@/views/admin/GradeLevelsPage.vue'),
      meta: { requiresAuth: true, requiredRole: 'admin' },
    },
    {
      path: '/admin/subjects',
      name: 'admin-subjects',
      component: () => import('@/views/admin/SubjectsPage.vue'),
      meta: { requiresAuth: true, requiredRole: 'admin' },
    },
    {
      path: '/admin/topics',
      name: 'admin-topics',
      component: () => import('@/views/admin/TopicsPage.vue'),
      meta: { requiresAuth: true, requiredRole: 'admin' },
    },
    {
      path: '/admin/questions',
      name: 'admin-questions',
      component: () => import('@/views/admin/QuestionsPage.vue'),
      meta: { requiresAuth: true, requiredRole: 'admin' },
    },
    {
      path: '/admin/question-statistics',
      name: 'admin-question-statistics',
      component: () => import('@/views/admin/QuestionStatisticsPage.vue'),
      meta: { requiresAuth: true, requiredRole: 'admin' },
    },
    // Parent routes
    {
      path: '/parent',
      redirect: '/parent/children',
      meta: { requiresAuth: true, requiredRole: 'parent' },
    },
    {
      path: '/parent/children',
      name: 'parent-children',
      component: () => import('@/views/parent/ChildrenPage.vue'),
      meta: { requiresAuth: true, requiredRole: 'parent' },
    },
    {
      path: '/parent/reports',
      name: 'parent-reports',
      component: () => import('@/views/parent/ReportsPage.vue'),
      meta: { requiresAuth: true, requiredRole: 'parent' },
    },
    {
      path: '/parent/progress/:studentId',
      name: 'parent-student-progress',
      component: () => import('@/views/parent/ChildrenProgressPage.vue'),
      meta: { requiresAuth: true, requiredRole: 'parent' },
    },
    // Student routes
    {
      path: '/student',
      redirect: '/student/practice',
      meta: { requiresAuth: true, requiredRole: 'student' },
    },
    {
      path: '/student/practice',
      name: 'student-practice',
      component: () => import('@/views/student/PracticePage.vue'),
      meta: { requiresAuth: true, requiredRole: 'student' },
    },
    {
      path: '/student/history',
      name: 'student-history',
      component: () => import('@/views/student/HistoryPage.vue'),
      meta: { requiresAuth: true, requiredRole: 'student' },
    },
    {
      path: '/student/invitations',
      name: 'student-invitations',
      component: () => import('@/views/student/ParentPage.vue'),
      meta: { requiresAuth: true, requiredRole: 'student' },
    },
  ],
})

// Apply guards in order
router.beforeEach(authGuard)
router.beforeEach(profileGuard)
router.beforeEach(roleGuard)

export default router
