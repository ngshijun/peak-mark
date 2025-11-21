<script setup lang="ts">
import type { ColumnDef, SortingState } from '@tanstack/vue-table'
import { ref, onMounted, computed, h } from 'vue'
import { FlexRender, getCoreRowModel, getSortedRowModel, useVueTable } from '@tanstack/vue-table'
import { ArrowUpDown } from 'lucide-vue-next'
import { supabase } from '@/lib/supabase'
import { questionService } from '@/services/question.service'
import { topicService } from '@/services/topic.service'
import { subjectService } from '@/services/subject.service'
import { gradeLevelService } from '@/services/grade-level.service'
import { valueUpdater } from '@/lib/utils'
import type { Topic, Subject, GradeLevel } from '@/types/domain.types'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'

interface QuestionStats {
  id: string
  question_text: string
  type: string
  topic_name: string
  subject_name: string
  grade_level_name: string
  total_attempts: number
  correct_attempts: number
  correct_rate: number
  avg_time_seconds: number
}

const questions = ref<any[]>([])
const questionStats = ref<QuestionStats[]>([])
const topics = ref<Topic[]>([])
const subjects = ref<Subject[]>([])
const gradeLevels = ref<GradeLevel[]>([])
const loading = ref(false)
const searchQuery = ref('')
const sorting = ref<SortingState>([])

const selectedGradeLevelFilter = ref<string | null>(null)
const selectedSubjectFilter = ref<string | null>(null)
const selectedTopicFilter = ref<string | null>(null)

const filteredSubjects = computed(() => {
  if (!selectedGradeLevelFilter.value) return subjects.value
  return subjects.value.filter((s) => s.grade_level_id === selectedGradeLevelFilter.value)
})

const filteredTopics = computed(() => {
  if (selectedSubjectFilter.value) {
    return topics.value.filter((t) => t.subject_id === selectedSubjectFilter.value)
  }
  if (selectedGradeLevelFilter.value) {
    const subjectIds = filteredSubjects.value.map((s) => s.id)
    return topics.value.filter((t) => subjectIds.includes(t.subject_id))
  }
  return topics.value
})

const filteredStats = computed(() => {
  let result = questionStats.value

  if (selectedTopicFilter.value) {
    const topic = topics.value.find((t) => t.id === selectedTopicFilter.value)
    if (topic) {
      result = result.filter((q) => q.topic_name === topic.name)
    }
  } else if (selectedSubjectFilter.value) {
    const subject = subjects.value.find((s) => s.id === selectedSubjectFilter.value)
    if (subject) {
      result = result.filter((q) => q.subject_name === subject.name)
    }
  } else if (selectedGradeLevelFilter.value) {
    const gradeLevel = gradeLevels.value.find((g) => g.id === selectedGradeLevelFilter.value)
    if (gradeLevel) {
      result = result.filter((q) => q.grade_level_name === gradeLevel.name)
    }
  }

  if (searchQuery.value.trim()) {
    const query = searchQuery.value.toLowerCase()
    result = result.filter((q) => q.question_text.toLowerCase().includes(query))
  }

  return result
})

function formatTime(seconds: number): string {
  if (seconds === 0) return '-'
  if (seconds < 60) return `${Math.round(seconds)}s`
  const mins = Math.floor(seconds / 60)
  const secs = Math.round(seconds % 60)
  return `${mins}m ${secs}s`
}

function getCorrectRateColor(rate: number): string {
  if (rate >= 70) return 'text-green-600'
  if (rate >= 40) return 'text-yellow-600'
  return 'text-red-600'
}

const columns: ColumnDef<QuestionStats>[] = [
  {
    accessorKey: 'question_text',
    header: 'Question',
    cell: ({ row }) =>
      h(
        'div',
        { class: 'max-w-md truncate', title: row.getValue('question_text') },
        row.getValue('question_text'),
      ),
  },
  {
    accessorKey: 'type',
    header: 'Type',
    cell: ({ row }) =>
      h(
        Badge,
        { variant: row.getValue('type') === 'multiple_choice' ? 'default' : 'secondary' },
        () => (row.getValue('type') === 'multiple_choice' ? 'MC' : 'Fill'),
      ),
  },
  {
    accessorKey: 'topic_name',
    header: 'Topic',
  },
  {
    accessorKey: 'subject_name',
    header: 'Subject',
  },
  {
    accessorKey: 'grade_level_name',
    header: 'Grade',
    cell: ({ row }) => h(Badge, { variant: 'outline' }, () => row.getValue('grade_level_name')),
  },
  {
    accessorKey: 'total_attempts',
    header: ({ column }) =>
      h(
        Button,
        {
          variant: 'ghost',
          class: 'p-0 hover:bg-transparent',
          onClick: () => column.toggleSorting(column.getIsSorted() === 'asc'),
        },
        () => ['Attempts', h(ArrowUpDown, { class: 'ml-2 h-4 w-4' })],
      ),
    cell: ({ row }) => h('div', { class: 'text-center' }, row.getValue('total_attempts') || '-'),
    sortUndefined: 'last',
    sortingFn: (rowA, rowB, columnId) => {
      const a = rowA.original.total_attempts
      const b = rowB.original.total_attempts
      if (a === 0 && b === 0) return 0
      const sortDir = sorting.value.find((s) => s.id === columnId)?.desc ? -1 : 1
      if (a === 0) return sortDir
      if (b === 0) return -sortDir
      return a - b
    },
  },
  {
    accessorKey: 'correct_rate',
    header: ({ column }) =>
      h(
        Button,
        {
          variant: 'ghost',
          class: 'p-0 hover:bg-transparent',
          onClick: () => column.toggleSorting(column.getIsSorted() === 'asc'),
        },
        () => ['Correct Rate', h(ArrowUpDown, { class: 'ml-2 h-4 w-4' })],
      ),
    cell: ({ row }) => {
      const rate = row.getValue('correct_rate') as number
      const attempts = row.original.total_attempts
      if (attempts === 0) return h('div', { class: 'text-center text-muted-foreground' }, '-')
      return h(
        'div',
        { class: `text-center font-medium ${getCorrectRateColor(rate)}` },
        `${rate.toFixed(0)}%`,
      )
    },
    sortUndefined: 'last',
    sortingFn: (rowA, rowB, columnId) => {
      const aAttempts = rowA.original.total_attempts
      const bAttempts = rowB.original.total_attempts
      if (aAttempts === 0 && bAttempts === 0) return 0
      const sortDir = sorting.value.find((s) => s.id === columnId)?.desc ? -1 : 1
      if (aAttempts === 0) return sortDir
      if (bAttempts === 0) return -sortDir
      return rowA.original.correct_rate - rowB.original.correct_rate
    },
  },
  {
    accessorKey: 'avg_time_seconds',
    header: ({ column }) =>
      h(
        Button,
        {
          variant: 'ghost',
          class: 'p-0 hover:bg-transparent',
          onClick: () => column.toggleSorting(column.getIsSorted() === 'asc'),
        },
        () => ['Avg Time', h(ArrowUpDown, { class: 'ml-2 h-4 w-4' })],
      ),
    cell: ({ row }) =>
      h('div', { class: 'text-right' }, formatTime(row.getValue('avg_time_seconds') as number)),
    sortUndefined: 'last',
    sortingFn: (rowA, rowB, columnId) => {
      const a = rowA.original.avg_time_seconds
      const b = rowB.original.avg_time_seconds
      if (a === 0 && b === 0) return 0
      const sortDir = sorting.value.find((s) => s.id === columnId)?.desc ? -1 : 1
      if (a === 0) return sortDir
      if (b === 0) return -sortDir
      return a - b
    },
  },
]

const table = useVueTable({
  get data() {
    return filteredStats.value
  },
  columns,
  getCoreRowModel: getCoreRowModel(),
  getSortedRowModel: getSortedRowModel(),
  onSortingChange: (updaterOrValue) => valueUpdater(updaterOrValue, sorting),
  state: {
    get sorting() {
      return sorting.value
    },
  },
})

async function loadData() {
  loading.value = true
  try {
    const [questionsData, topicsData, subjectsData, gradeLevelsData] = await Promise.all([
      questionService.getWithDetails(),
      topicService.getAll(),
      subjectService.getAll(),
      gradeLevelService.getAll(),
    ])

    questions.value = questionsData
    topics.value = topicsData
    subjects.value = subjectsData
    gradeLevels.value = gradeLevelsData

    const { data: statsData, error } = await supabase
      .from('session_answers')
      .select('question_id, is_correct, time_spent_seconds')

    if (error) throw error

    const statsMap = new Map<string, { total: number; correct: number; totalTime: number }>()

    for (const answer of statsData || []) {
      const existing = statsMap.get(answer.question_id) || {
        total: 0,
        correct: 0,
        totalTime: 0,
      }
      existing.total++
      if (answer.is_correct) existing.correct++
      existing.totalTime += answer.time_spent_seconds || 0
      statsMap.set(answer.question_id, existing)
    }

    questionStats.value = questionsData.map((q: any) => {
      const stats = statsMap.get(q.id) || { total: 0, correct: 0, totalTime: 0 }
      return {
        id: q.id,
        question_text: q.question_text,
        type: q.type,
        topic_name: q.topics?.name || 'Unknown',
        subject_name: q.topics?.subjects?.name || 'Unknown',
        grade_level_name: q.topics?.subjects?.grade_levels?.name || 'Unknown',
        total_attempts: stats.total,
        correct_attempts: stats.correct,
        correct_rate: stats.total > 0 ? (stats.correct / stats.total) * 100 : 0,
        avg_time_seconds: stats.total > 0 ? stats.totalTime / stats.total : 0,
      }
    })
  } catch (error) {
    console.error('Failed to load data:', error)
  } finally {
    loading.value = false
  }
}

function handleGradeLevelChange() {
  selectedSubjectFilter.value = null
  selectedTopicFilter.value = null
}

function handleSubjectChange() {
  selectedTopicFilter.value = null
}

onMounted(() => {
  loadData()
})
</script>

<template>
  <div class="space-y-4">
    <div>
      <div class="flex items-center justify-between">
        <div>
          <h2 class="text-lg font-semibold">Question Statistics</h2>
          <p class="text-sm text-muted-foreground">
            View correct rate and average time for each question
          </p>
        </div>
        <div class="flex gap-2 items-center">
          <Input v-model="searchQuery" placeholder="Search questions..." class="w-[200px]" />
          <Select v-model="selectedGradeLevelFilter" @update:model-value="handleGradeLevelChange">
            <SelectTrigger class="w-[130px]">
              <SelectValue placeholder="Grade" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem :value="null">All Grades</SelectItem>
              <SelectItem v-for="gl in gradeLevels" :key="gl.id" :value="gl.id">
                {{ gl.name }}
              </SelectItem>
            </SelectContent>
          </Select>
          <Select v-model="selectedSubjectFilter" @update:model-value="handleSubjectChange">
            <SelectTrigger class="w-[130px]">
              <SelectValue placeholder="Subject" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem :value="null">All Subjects</SelectItem>
              <SelectItem v-for="subject in filteredSubjects" :key="subject.id" :value="subject.id">
                {{ subject.name }}
              </SelectItem>
            </SelectContent>
          </Select>
          <Select v-model="selectedTopicFilter">
            <SelectTrigger class="w-[130px]">
              <SelectValue placeholder="Topic" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem :value="null">All Topics</SelectItem>
              <SelectItem v-for="topic in filteredTopics" :key="topic.id" :value="topic.id">
                {{ topic.name }}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
    </div>
    <div>
      <div v-if="loading" class="text-center py-8 text-gray-500">Loading...</div>
      <div v-else-if="filteredStats.length === 0" class="text-center py-8 text-gray-500">
        No questions found.
      </div>
      <div v-else class="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow v-for="headerGroup in table.getHeaderGroups()" :key="headerGroup.id">
              <TableHead v-for="header in headerGroup.headers" :key="header.id">
                <FlexRender
                  v-if="!header.isPlaceholder"
                  :render="header.column.columnDef.header"
                  :props="header.getContext()"
                />
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <template v-if="table.getRowModel().rows?.length">
              <TableRow v-for="row in table.getRowModel().rows" :key="row.id">
                <TableCell v-for="cell in row.getVisibleCells()" :key="cell.id">
                  <FlexRender :render="cell.column.columnDef.cell" :props="cell.getContext()" />
                </TableCell>
              </TableRow>
            </template>
            <template v-else>
              <TableRow>
                <TableCell :colspan="columns.length" class="h-24 text-center">
                  No results.
                </TableCell>
              </TableRow>
            </template>
          </TableBody>
        </Table>
      </div>
    </div>
  </div>
</template>
