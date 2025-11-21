<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { subjectService } from '@/services/subject.service'
import { topicService } from '@/services/topic.service'
import { gradeLevelService } from '@/services/grade-level.service'
import { useAuth } from '@/composables/useAuth'
import type { Subject, Topic, GradeLevel } from '@/types/domain.types'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { ChevronRight, PlayCircle } from 'lucide-vue-next'

const emit = defineEmits<{
  startSession: [topicId: string]
}>()

const { profile } = useAuth()
const subjects = ref<Subject[]>([])
const topics = ref<Topic[]>([])
const gradeLevels = ref<GradeLevel[]>([])
const loading = ref(false)
const expandedSubjects = ref<Set<string>>(new Set())

const studentGradeLevel = computed(() => profile.value?.grade_level || 1)

const filteredSubjects = computed(() => {
  const gradeLevel = gradeLevels.value.find((gl) => gl.display_order === studentGradeLevel.value)
  if (!gradeLevel) return []
  return subjects.value.filter((s) => s.grade_level_id === gradeLevel.id)
})

function getTopicsForSubject(subjectId: string): Topic[] {
  return topics.value.filter((t) => t.subject_id === subjectId)
}

function toggleSubject(subjectId: string) {
  if (expandedSubjects.value.has(subjectId)) {
    expandedSubjects.value.delete(subjectId)
  } else {
    expandedSubjects.value.add(subjectId)
  }
}

function isExpanded(subjectId: string): boolean {
  return expandedSubjects.value.has(subjectId)
}

async function loadData() {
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
  } catch (error) {
    console.error('Failed to load data:', error)
  } finally {
    loading.value = false
  }
}

function handleStartSession(topicId: string) {
  emit('startSession', topicId)
}

onMounted(() => {
  loadData()
})
</script>

<template>
  <div class="space-y-4">
    <Card>
      <CardHeader>
        <CardTitle>Browse Practice Topics</CardTitle>
        <CardDescription>
          Select a topic to start a practice session (Year {{ studentGradeLevel }})
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div v-if="loading" class="text-center py-8 text-gray-500">Loading topics...</div>
        <div v-else-if="filteredSubjects.length === 0" class="text-center py-8 text-gray-500">
          No subjects available for your grade level yet.
        </div>
        <div v-else class="space-y-3">
          <div v-for="subject in filteredSubjects" :key="subject.id">
            <Collapsible
              :open="isExpanded(subject.id)"
              @update:open="() => toggleSubject(subject.id)"
            >
              <Card>
                <CollapsibleTrigger as-child>
                  <CardHeader class="cursor-pointer hover:bg-gray-50 transition-colors">
                    <div class="flex items-center justify-between">
                      <div class="flex items-center gap-3">
                        <ChevronRight
                          class="h-5 w-5 transition-transform"
                          :class="{ 'rotate-90': isExpanded(subject.id) }"
                        />
                        <CardTitle class="text-lg">{{ subject.name }}</CardTitle>
                      </div>
                      <Badge variant="secondary">
                        {{ getTopicsForSubject(subject.id).length }} topics
                      </Badge>
                    </div>
                  </CardHeader>
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <CardContent>
                    <div
                      v-if="getTopicsForSubject(subject.id).length === 0"
                      class="text-sm text-gray-500 py-4"
                    >
                      No topics available yet.
                    </div>
                    <div v-else class="grid gap-2">
                      <div
                        v-for="topic in getTopicsForSubject(subject.id)"
                        :key="topic.id"
                        class="flex items-center justify-between p-3 rounded-lg border hover:bg-gray-50 transition-colors"
                      >
                        <div>
                          <p class="font-medium">{{ topic.name }}</p>
                        </div>
                        <Button size="sm" @click="handleStartSession(topic.id)">
                          <PlayCircle class="h-4 w-4 mr-2" />
                          Start Practice
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </CollapsibleContent>
              </Card>
            </Collapsible>
          </div>
        </div>
      </CardContent>
    </Card>
  </div>
</template>
