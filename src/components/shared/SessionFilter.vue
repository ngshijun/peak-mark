<script setup lang="ts">
import { ref, watch, onMounted, computed } from 'vue'
import type { GradeLevel, Subject, Topic } from '@/types/domain.types'
import { useCurriculumStore } from '@/stores/curriculum.store'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Label } from '@/components/ui/label'

const props = withDefaults(
  defineProps<{
    modelSubjectId: string | null
    modelTopicId: string | null
    modelGradeLevelId?: string | null
    showGradeLevel?: boolean
  }>(),
  {
    modelGradeLevelId: null,
    showGradeLevel: false,
  },
)

const emit = defineEmits<{
  'update:modelSubjectId': [value: string | null]
  'update:modelTopicId': [value: string | null]
  'update:modelGradeLevelId': [value: string | null]
}>()

const curriculumStore = useCurriculumStore()
const gradeLevels = computed<GradeLevel[]>(() => curriculumStore.gradeLevels)
const allSubjects = computed<Subject[]>(() => curriculumStore.subjects)
const topics = ref<Topic[]>([])
const loadingGradeLevels = computed(() => curriculumStore.loading && !curriculumStore.initialized)
const loadingSubjects = computed(() => curriculumStore.loading && !curriculumStore.initialized)
const loadingTopics = ref(false)

const selectedGradeLevel = ref<string>(props.modelGradeLevelId || 'all')
const selectedSubject = ref<string>(props.modelSubjectId || 'all')
const selectedTopic = ref<string>(props.modelTopicId || 'all')

// Filter subjects by grade level if grade level is selected
const subjects = computed(() => {
  if (!props.showGradeLevel || selectedGradeLevel.value === 'all') {
    return allSubjects.value
  }
  return allSubjects.value.filter((s) => s.grade_level_id === selectedGradeLevel.value)
})

async function loadTopics(subjectId: string | null) {
  if (!subjectId || subjectId === 'all') {
    topics.value = []
    return
  }

  loadingTopics.value = true
  try {
    topics.value = curriculumStore.getTopicsBySubject(subjectId)
    // If the store didn't have topics yet (rare), refresh once
    if (topics.value.length === 0 && !curriculumStore.loading) {
      await curriculumStore.refreshTopics()
      topics.value = curriculumStore.getTopicsBySubject(subjectId)
    }
  } catch (error) {
    console.error('Failed to load topics:', error)
  } finally {
    loadingTopics.value = false
  }
}

watch(selectedGradeLevel, (newValue) => {
  emit('update:modelGradeLevelId', newValue === 'all' ? null : newValue)
  // Reset subject and topic when grade level changes
  selectedSubject.value = 'all'
  emit('update:modelSubjectId', null)
  selectedTopic.value = 'all'
  emit('update:modelTopicId', null)
  topics.value = []
})

watch(selectedSubject, (newValue) => {
  const subjectId = newValue === 'all' ? null : newValue
  emit('update:modelSubjectId', subjectId)
  selectedTopic.value = 'all'
  emit('update:modelTopicId', null)
  loadTopics(subjectId)
})

watch(selectedTopic, (newValue) => {
  emit('update:modelTopicId', newValue === 'all' ? null : newValue)
})

onMounted(() => {
  curriculumStore.loadAll()
  if (props.modelSubjectId) {
    loadTopics(props.modelSubjectId)
  }
})
</script>

<template>
  <div class="flex flex-wrap gap-4">
    <!-- Grade Level Filter (optional) -->
    <div v-if="showGradeLevel" class="flex flex-col gap-1.5">
      <Label class="text-sm text-muted-foreground">Grade Level</Label>
      <Select v-model="selectedGradeLevel">
        <SelectTrigger class="w-[180px]">
          <SelectValue placeholder="All Grade Levels" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All Grade Levels</SelectItem>
          <SelectItem v-for="level in gradeLevels" :key="level.id" :value="level.id">
            {{ level.name }}
          </SelectItem>
        </SelectContent>
      </Select>
    </div>

    <div class="flex flex-col gap-1.5">
      <Label class="text-sm text-muted-foreground">Subject</Label>
      <Select v-model="selectedSubject" :disabled="showGradeLevel && selectedGradeLevel === 'all'">
        <SelectTrigger class="w-[180px]">
          <SelectValue placeholder="All Subjects" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All Subjects</SelectItem>
          <SelectItem v-for="subject in subjects" :key="subject.id" :value="subject.id">
            {{ subject.name }}
          </SelectItem>
        </SelectContent>
      </Select>
    </div>

    <div class="flex flex-col gap-1.5">
      <Label class="text-sm text-muted-foreground">Topic</Label>
      <Select v-model="selectedTopic" :disabled="!selectedSubject || selectedSubject === 'all'">
        <SelectTrigger class="w-[180px]">
          <SelectValue placeholder="All Topics" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All Topics</SelectItem>
          <SelectItem v-for="topic in topics" :key="topic.id" :value="topic.id">
            {{ topic.name }}
          </SelectItem>
        </SelectContent>
      </Select>
    </div>
  </div>
</template>
