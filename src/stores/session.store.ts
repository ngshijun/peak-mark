import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { PracticeSession } from '@/types/domain.types'
import { sessionService } from '@/services/session.service'

/**
 * Shared cache for practice sessions, keyed by student id.
 * Helps avoid refetching the same history across student views.
 */
export const useSessionStore = defineStore('session', () => {
  const sessionsByStudent = ref<Record<string, PracticeSession[]>>({})
  const loadingByStudent = ref<Record<string, boolean>>({})

  async function loadSessions(studentId: string, force = false) {
    if (!force && sessionsByStudent.value[studentId]) {
      return sessionsByStudent.value[studentId]
    }

    loadingByStudent.value[studentId] = true
    try {
      const sessions = await sessionService.getStudentSessions(studentId)
      sessionsByStudent.value[studentId] = sessions
      return sessions
    } finally {
      loadingByStudent.value[studentId] = false
    }
  }

  function getSessions(studentId: string) {
    return sessionsByStudent.value[studentId] || []
  }

  function isLoading(studentId: string) {
    return !!loadingByStudent.value[studentId]
  }

  return {
    sessionsByStudent,
    loadingByStudent,
    loadSessions,
    getSessions,
    isLoading,
  }
})
