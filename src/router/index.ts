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
      redirect: '/admin/dashboard',
      meta: { requiresAuth: true, requiredRole: 'admin', breadcrumb: 'Dashboard' },
    },
    {
      path: '/admin/dashboard',
      name: 'admin-dashboard',
      component: () => import('@/views/admin/DashboardPage.vue'),
      meta: { requiresAuth: true, requiredRole: 'admin', breadcrumb: 'Dashboard' },
    },
    {
      path: '/admin/grade-levels',
      name: 'admin-grade-levels',
      component: () => import('@/views/admin/GradeLevelsPage.vue'),
      meta: { requiresAuth: true, requiredRole: 'admin', breadcrumb: 'Grade Levels' },
    },
    {
      path: '/admin/subjects',
      name: 'admin-subjects',
      component: () => import('@/views/admin/SubjectsPage.vue'),
      meta: { requiresAuth: true, requiredRole: 'admin', breadcrumb: 'Subjects' },
    },
    {
      path: '/admin/topics',
      name: 'admin-topics',
      component: () => import('@/views/admin/TopicsPage.vue'),
      meta: { requiresAuth: true, requiredRole: 'admin', breadcrumb: 'Topics' },
    },
    {
      path: '/admin/questions',
      name: 'admin-questions',
      component: () => import('@/views/admin/QuestionsPage.vue'),
      meta: { requiresAuth: true, requiredRole: 'admin', breadcrumb: 'Questions' },
    },
    {
      path: '/admin/question-statistics',
      name: 'admin-question-statistics',
      component: () => import('@/views/admin/QuestionStatisticsPage.vue'),
      meta: { requiresAuth: true, requiredRole: 'admin', breadcrumb: 'Question Statistics' },
    },
    {
      path: '/admin/feedback',
      name: 'admin-feedback',
      component: () => import('@/views/admin/FeedbackPage.vue'),
      meta: { requiresAuth: true, requiredRole: 'admin', breadcrumb: 'Feedback' },
    },
    {
      path: '/admin/profile',
      name: 'admin-profile',
      component: () => import('@/views/admin/ProfilePage.vue'),
      meta: { requiresAuth: true, requiredRole: 'admin', breadcrumb: 'Profile' },
    },
    // Parent routes
    {
      path: '/parent',
      redirect: '/parent/dashboard',
      meta: { requiresAuth: true, requiredRole: 'parent', breadcrumb: 'Dashboard' },
    },
    {
      path: '/parent/dashboard',
      name: 'parent-dashboard',
      component: () => import('@/views/parent/DashboardPage.vue'),
      meta: { requiresAuth: true, requiredRole: 'parent', breadcrumb: 'Dashboard' },
    },
    {
      path: '/parent/children',
      name: 'parent-children',
      component: () => import('@/views/parent/ChildrenPage.vue'),
      meta: { requiresAuth: true, requiredRole: 'parent', breadcrumb: 'Children' },
    },
    {
      path: '/parent/reports',
      component: () => import('@/views/parent/ReportsLayout.vue'),
      meta: { requiresAuth: true, requiredRole: 'parent', breadcrumb: 'Reports' },
      children: [
        {
          path: '',
          name: 'parent-reports',
          component: () => import('@/views/parent/ReportsPage.vue'),
        },
        {
          path: ':studentId',
          name: 'parent-student-progress',
          component: () => import('@/views/parent/ChildrenProgressPage.vue'),
          meta: { breadcrumb: 'Child Progress' },
        },
      ],
    },
    {
      path: '/parent/profile',
      name: 'parent-profile',
      component: () => import('@/views/parent/ProfilePage.vue'),
      meta: { requiresAuth: true, requiredRole: 'parent', breadcrumb: 'Profile' },
    },
    // Student routes
    {
      path: '/student',
      redirect: '/student/dashboard',
      meta: { requiresAuth: true, requiredRole: 'student', breadcrumb: 'Dashboard' },
    },
    {
      path: '/student/dashboard',
      name: 'student-dashboard',
      component: () => import('@/views/student/DashboardPage.vue'),
      meta: { requiresAuth: true, requiredRole: 'student', breadcrumb: 'Dashboard' },
    },
    {
      path: '/student/practice',
      name: 'student-practice',
      component: () => import('@/views/student/PracticePage.vue'),
      meta: { requiresAuth: true, requiredRole: 'student', breadcrumb: 'Practice' },
    },
    {
      path: '/student/history',
      component: () => import('@/views/student/HistoryLayout.vue'),
      meta: { requiresAuth: true, requiredRole: 'student', breadcrumb: 'History' },
      children: [
        {
          path: '',
          name: 'student-history',
          component: () => import('@/views/student/HistoryPage.vue'),
        },
        {
          path: ':sessionId',
          name: 'student-session-review',
          component: () => import('@/views/student/SessionReviewPage.vue'),
          meta: { breadcrumb: 'Session Review' },
        },
      ],
    },
    {
      path: '/student/invitations',
      name: 'student-invitations',
      component: () => import('@/views/student/ParentPage.vue'),
      meta: { requiresAuth: true, requiredRole: 'student', breadcrumb: 'Parent Invitations' },
    },
    {
      path: '/student/profile',
      name: 'student-profile',
      component: () => import('@/views/student/ProfilePage.vue'),
      meta: { requiresAuth: true, requiredRole: 'student', breadcrumb: 'Profile' },
    },
  ],
})

// Apply guards in order
router.beforeEach(authGuard)
router.beforeEach(profileGuard)
router.beforeEach(roleGuard)

export default router
