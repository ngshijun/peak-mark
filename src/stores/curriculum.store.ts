import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { GradeLevel, Subject, Topic } from '@/types/domain.types'
import { gradeLevelService } from '@/services/grade-level.service'
import { subjectService } from '@/services/subject.service'
import { topicService } from '@/services/topic.service'
import { logger } from '@/utils/logger'
import { toast } from 'vue-sonner'

/**
 * Shared cache for curriculum entities to avoid repeated fetches across views.
 * Exposes fetch-once semantics with manual refresh controls.
 */
export const useCurriculumStore = defineStore('curriculum', () => {
  const gradeLevels = ref<GradeLevel[]>([])
  const subjects = ref<Subject[]>([])
  const topics = ref<Topic[]>([])

  const loading = ref(false)
  const initialized = ref(false)
  const error = ref<string | null>(null)

  // Request deduplication
  let loadPromise: Promise<void> | null = null

  const subjectsByGrade = computed(() => {
    const map = new Map<string, Subject[]>()
    subjects.value.forEach((subject) => {
      const list = map.get(subject.grade_level_id) || []
      list.push(subject)
      map.set(subject.grade_level_id, list)
    })
    return map
  })

  const topicsBySubject = computed(() => {
    const map = new Map<string, Topic[]>()
    topics.value.forEach((topic) => {
      const list = map.get(topic.subject_id) || []
      list.push(topic)
      map.set(topic.subject_id, list)
    })
    return map
  })

  async function loadAll(force = false) {
    if (initialized.value && !force) return

    // Request deduplication: return existing promise if already loading
    if (loadPromise) return loadPromise

    loading.value = true
    error.value = null

    loadPromise = (async () => {
      try {
        const [loadedGradeLevels, loadedSubjects, loadedTopics] = await Promise.all([
          gradeLevelService.getAll(),
          subjectService.getAll(),
          topicService.getAll(),
        ])

        gradeLevels.value = loadedGradeLevels
        subjects.value = loadedSubjects
        topics.value = loadedTopics
        initialized.value = true
      } catch (err) {
        const message = 'Failed to load curriculum data'
        error.value = message
        logger.error(message, err)
        toast.error(message)
        throw err
      } finally {
        loading.value = false
        loadPromise = null
      }
    })()

    return loadPromise
  }

  async function refreshGradeLevels() {
    error.value = null
    try {
      gradeLevels.value = await gradeLevelService.getAll()
    } catch (err) {
      const message = 'Failed to refresh grade levels'
      error.value = message
      logger.error(message, err)
      toast.error(message)
      throw err
    }
  }

  async function refreshSubjects() {
    error.value = null
    try {
      subjects.value = await subjectService.getAll()
    } catch (err) {
      const message = 'Failed to refresh subjects'
      error.value = message
      logger.error(message, err)
      toast.error(message)
      throw err
    }
  }

  async function refreshTopics() {
    error.value = null
    try {
      topics.value = await topicService.getAll()
    } catch (err) {
      const message = 'Failed to refresh topics'
      error.value = message
      logger.error(message, err)
      toast.error(message)
      throw err
    }
  }

  function getSubjectsByGradeLevel(gradeLevelId: string | null | undefined) {
    if (!gradeLevelId) return subjects.value
    return subjectsByGrade.value.get(gradeLevelId) || []
  }

  function getTopicsBySubject(subjectId: string | null | undefined) {
    if (!subjectId) return []
    return topicsBySubject.value.get(subjectId) || []
  }

  // Reset store to initial state
  function $reset() {
    gradeLevels.value = []
    subjects.value = []
    topics.value = []
    loading.value = false
    initialized.value = false
    error.value = null
    loadPromise = null
  }

  return {
    // state
    gradeLevels,
    subjects,
    topics,
    loading,
    initialized,
    error,

    // computed maps
    subjectsByGrade,
    topicsBySubject,

    // actions
    loadAll,
    refreshGradeLevels,
    refreshSubjects,
    refreshTopics,

    // helpers
    getSubjectsByGradeLevel,
    getTopicsBySubject,
    $reset,
  }
})
