import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { GradeLevel, Subject, Topic } from '@/types/domain.types'
import { gradeLevelService } from '@/services/grade-level.service'
import { subjectService } from '@/services/subject.service'
import { topicService } from '@/services/topic.service'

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
    loading.value = true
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
    } finally {
      loading.value = false
    }
  }

  async function refreshGradeLevels() {
    gradeLevels.value = await gradeLevelService.getAll()
  }

  async function refreshSubjects() {
    subjects.value = await subjectService.getAll()
  }

  async function refreshTopics() {
    topics.value = await topicService.getAll()
  }

  function getSubjectsByGradeLevel(gradeLevelId: string | null | undefined) {
    if (!gradeLevelId) return subjects.value
    return subjectsByGrade.value.get(gradeLevelId) || []
  }

  function getTopicsBySubject(subjectId: string | null | undefined) {
    if (!subjectId) return []
    return topicsBySubject.value.get(subjectId) || []
  }

  return {
    // state
    gradeLevels,
    subjects,
    topics,
    loading,
    initialized,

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
  }
})
