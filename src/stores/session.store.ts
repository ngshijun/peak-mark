import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { PracticeSession } from '@/types/domain.types'
import { sessionService } from '@/services/session.service'
import { logger } from '@/utils/logger'
import { toast } from 'vue-sonner'

/**
 * Shared cache for practice sessions, keyed by student id.
 * Helps avoid refetching the same history across student views.
 */
export const useSessionStore = defineStore('session', () => {
  const sessionsByStudent = ref<Record<string, PracticeSession[]>>({})
  const loadingByStudent = ref<Record<string, boolean>>({})
  const errorByStudent = ref<Record<string, string | null>>({})
  const loadPromisesByStudent: Record<string, Promise<PracticeSession[]> | null> = {}

  async function loadSessions(studentId: string, force = false) {
    if (!force && sessionsByStudent.value[studentId]) {
      return sessionsByStudent.value[studentId]
    }

    // Request deduplication: return existing promise if already loading
    if (loadPromisesByStudent[studentId]) {
      return loadPromisesByStudent[studentId]!
    }

    loadingByStudent.value[studentId] = true
    errorByStudent.value[studentId] = null

    loadPromisesByStudent[studentId] = (async () => {
      try {
        const sessions = await sessionService.getStudentSessions(studentId)
        sessionsByStudent.value[studentId] = sessions
        return sessions
      } catch (err) {
        const message = 'Failed to load practice sessions'
        errorByStudent.value[studentId] = message
        logger.error(message, err)
        toast.error(message)
        throw err
      } finally {
        loadingByStudent.value[studentId] = false
      }
    })()

    try {
      return await loadPromisesByStudent[studentId]!
    } finally {
      loadPromisesByStudent[studentId] = null
    }
  }

  function getSessions(studentId: string) {
    return sessionsByStudent.value[studentId] || []
  }

  function isLoading(studentId: string) {
    return !!loadingByStudent.value[studentId]
  }

  function getError(studentId: string) {
    return errorByStudent.value[studentId] || null
  }

  // Reset store to initial state
  function $reset() {
    sessionsByStudent.value = {}
    loadingByStudent.value = {}
    errorByStudent.value = {}
    Object.keys(loadPromisesByStudent).forEach((key) => {
      loadPromisesByStudent[key] = null
    })
  }

  return {
    sessionsByStudent,
    loadingByStudent,
    errorByStudent,
    loadSessions,
    getSessions,
    isLoading,
    getError,
    $reset,
  }
})
