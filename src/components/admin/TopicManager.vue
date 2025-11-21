<script setup lang="ts">
import type { ColumnDef, SortingState } from '@tanstack/vue-table'
import { ref, onMounted, computed, h } from 'vue'
import { FlexRender, getCoreRowModel, getSortedRowModel, useVueTable } from '@tanstack/vue-table'
import { topicService } from '@/services/topic.service'
import { subjectService } from '@/services/subject.service'
import { gradeLevelService } from '@/services/grade-level.service'
import { useConfirmDialog } from '@/composables/useConfirmDialog'
import { valueUpdater } from '@/lib/utils'
import type { Topic, Subject, GradeLevel } from '@/types/domain.types'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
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

interface TopicRow {
  id: string
  name: string
  subject_id: string
  subject_name: string
  grade_level_name: string
  description: string | null
  original: Topic
}

const { confirm } = useConfirmDialog()
const topics = ref<Topic[]>([])
const subjects = ref<Subject[]>([])
const gradeLevels = ref<GradeLevel[]>([])
const loading = ref(false)
const dialogOpen = ref(false)
const editingId = ref<string | null>(null)
const selectedGradeLevelFilter = ref<string | null>(null)
const selectedSubjectFilter = ref<string | null>(null)
const sorting = ref<SortingState>([])

const formData = ref({
  name: '',
  subject_id: '',
  description: null as string | null,
})

const filteredSubjects = computed(() => {
  if (!selectedGradeLevelFilter.value) {
    return subjects.value
  }
  return subjects.value.filter((s) => s.grade_level_id === selectedGradeLevelFilter.value)
})

const filteredTopics = computed(() => {
  let result = topics.value

  if (selectedSubjectFilter.value) {
    result = result.filter((t) => t.subject_id === selectedSubjectFilter.value)
  } else if (selectedGradeLevelFilter.value) {
    const subjectIds = filteredSubjects.value.map((s) => s.id)
    result = result.filter((t) => subjectIds.includes(t.subject_id))
  }

  return result
})

const tableData = computed<TopicRow[]>(() =>
  filteredTopics.value.map((t) => ({
    id: t.id,
    name: t.name,
    subject_id: t.subject_id,
    subject_name: getSubjectName(t.subject_id),
    grade_level_name: getGradeLevelName(t.subject_id),
    description: t.description,
    original: t,
  })),
)

function getSubjectName(subjectId: string): string {
  return subjects.value.find((s) => s.id === subjectId)?.name || 'Unknown'
}

function getGradeLevelName(subjectId: string): string {
  const subject = subjects.value.find((s) => s.id === subjectId)
  if (!subject) return 'Unknown'
  return gradeLevels.value.find((gl) => gl.id === subject.grade_level_id)?.name || 'Unknown'
}

const columns: ColumnDef<TopicRow>[] = [
  {
    accessorKey: 'name',
    header: 'Topic Name',
    cell: ({ row }) => h('span', { class: 'font-medium' }, row.getValue('name')),
  },
  {
    accessorKey: 'subject_name',
    header: 'Subject',
    cell: ({ row }) => h(Badge, { variant: 'secondary' }, () => row.getValue('subject_name')),
  },
  {
    accessorKey: 'grade_level_name',
    header: 'Grade Level',
    cell: ({ row }) => h(Badge, { variant: 'outline' }, () => row.getValue('grade_level_name')),
  },
  {
    id: 'actions',
    header: () => h('div', { class: 'text-right' }, 'Actions'),
    cell: ({ row }) =>
      h('div', { class: 'text-right space-x-2' }, [
        h(
          Button,
          {
            size: 'sm',
            variant: 'outline',
            onClick: () => openEditDialog(row.original.original),
          },
          () => 'Edit',
        ),
        h(
          Button,
          {
            size: 'sm',
            variant: 'destructive',
            onClick: () => handleDelete(row.original.id),
          },
          () => 'Delete',
        ),
      ]),
  },
]

const table = useVueTable({
  get data() {
    return tableData.value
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

async function loadTopics() {
  loading.value = true
  try {
    topics.value = await topicService.getAll()
  } catch (error) {
    console.error('Failed to load topics:', error)
  } finally {
    loading.value = false
  }
}

async function loadSubjects() {
  try {
    subjects.value = await subjectService.getAll()
  } catch (error) {
    console.error('Failed to load subjects:', error)
  }
}

async function loadGradeLevels() {
  try {
    gradeLevels.value = await gradeLevelService.getAll()
  } catch (error) {
    console.error('Failed to load grade levels:', error)
  }
}

function openCreateDialog() {
  editingId.value = null
  formData.value = {
    name: '',
    subject_id: subjects.value[0]?.id || '',
    description: null,
  }
  dialogOpen.value = true
}

function openEditDialog(topic: Topic) {
  editingId.value = topic.id
  formData.value = {
    name: topic.name,
    subject_id: topic.subject_id,
    description: topic.description,
  }
  dialogOpen.value = true
}

async function handleSubmit() {
  try {
    if (editingId.value) {
      await topicService.update(editingId.value, formData.value)
    } else {
      await topicService.create(formData.value)
    }
    dialogOpen.value = false
    await loadTopics()
  } catch (error) {
    console.error('Failed to save topic:', error)
  }
}

async function handleDelete(id: string) {
  const confirmed = await confirm({
    title: 'Delete Topic',
    description: 'Are you sure you want to delete this topic?',
  })
  if (!confirmed) return

  try {
    await topicService.delete(id)
    await loadTopics()
  } catch (error) {
    console.error('Failed to delete topic:', error)
  }
}

function handleGradeLevelChange() {
  selectedSubjectFilter.value = null
}

onMounted(() => {
  loadGradeLevels()
  loadSubjects()
  loadTopics()
})
</script>

<template>
  <div class="space-y-4">
    <div>
      <div class="flex items-center justify-between">
        <div>
          <h2 class="text-lg font-semibold">Topics</h2>
          <p class="text-sm text-muted-foreground">Manage topics within subjects</p>
        </div>
        <div class="flex gap-2">
          <Select v-model="selectedGradeLevelFilter" @update:model-value="handleGradeLevelChange">
            <SelectTrigger class="w-[150px]">
              <SelectValue placeholder="Grade level" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem :value="null">All Grades</SelectItem>
              <SelectItem v-for="gl in gradeLevels" :key="gl.id" :value="gl.id">
                {{ gl.name }}
              </SelectItem>
            </SelectContent>
          </Select>
          <Select v-model="selectedSubjectFilter">
            <SelectTrigger class="w-[150px]">
              <SelectValue placeholder="Subject" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem :value="null">All Subjects</SelectItem>
              <SelectItem v-for="subject in filteredSubjects" :key="subject.id" :value="subject.id">
                {{ subject.name }}
              </SelectItem>
            </SelectContent>
          </Select>
          <Dialog v-model:open="dialogOpen">
            <DialogTrigger as-child>
              <Button @click="openCreateDialog">Add Topic</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{{ editingId ? 'Edit' : 'Create' }} Topic</DialogTitle>
                <DialogDescription>
                  {{ editingId ? 'Update' : 'Add a new' }} topic for a subject
                </DialogDescription>
              </DialogHeader>
              <form @submit.prevent="handleSubmit">
                <div class="space-y-4">
                  <div class="space-y-2">
                    <Label for="name">Topic Name</Label>
                    <Input
                      id="name"
                      v-model="formData.name"
                      placeholder="e.g., Fractions"
                      required
                    />
                  </div>
                  <div class="space-y-2">
                    <Label for="subject">Subject</Label>
                    <Select v-model="formData.subject_id" required>
                      <SelectTrigger id="subject">
                        <SelectValue placeholder="Select subject" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem
                          v-for="subject in subjects"
                          :key="subject.id"
                          :value="subject.id"
                        >
                          {{ subject.name }} ({{ getGradeLevelName(subject.id) }})
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <DialogFooter class="mt-6">
                  <Button type="button" variant="outline" @click="dialogOpen = false">
                    Cancel
                  </Button>
                  <Button type="submit">
                    {{ editingId ? 'Update' : 'Create' }}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>
    </div>
    <div>
      <div v-if="loading" class="text-center py-8 text-gray-500">Loading...</div>
      <div v-else-if="filteredTopics.length === 0" class="text-center py-8 text-gray-500">
        {{
          selectedSubjectFilter || selectedGradeLevelFilter
            ? 'No topics for this filter.'
            : 'No topics yet. Click "Add Topic" to create one.'
        }}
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
