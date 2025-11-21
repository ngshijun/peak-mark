<script setup lang="ts">
import type { ColumnDef, SortingState } from '@tanstack/vue-table'
import { ref, onMounted, computed, h } from 'vue'
import { FlexRender, getCoreRowModel, getSortedRowModel, useVueTable } from '@tanstack/vue-table'
import { subjectService } from '@/services/subject.service'
import { gradeLevelService } from '@/services/grade-level.service'
import { useConfirmDialog } from '@/composables/useConfirmDialog'
import { valueUpdater } from '@/lib/utils'
import type { Subject, GradeLevel } from '@/types/domain.types'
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

interface SubjectRow {
  id: string
  name: string
  grade_level_id: string
  grade_level_name: string
  icon: string | null
  original: Subject
}

const { confirm } = useConfirmDialog()
const subjects = ref<Subject[]>([])
const gradeLevels = ref<GradeLevel[]>([])
const loading = ref(false)
const dialogOpen = ref(false)
const editingId = ref<string | null>(null)
const selectedGradeLevelFilter = ref<string | null>(null)
const sorting = ref<SortingState>([])

const formData = ref({
  name: '',
  grade_level_id: '',
  icon: null as string | null,
})

const filteredSubjects = computed(() => {
  if (!selectedGradeLevelFilter.value) {
    return subjects.value
  }
  return subjects.value.filter((s) => s.grade_level_id === selectedGradeLevelFilter.value)
})

const tableData = computed<SubjectRow[]>(() =>
  filteredSubjects.value.map((s) => ({
    id: s.id,
    name: s.name,
    grade_level_id: s.grade_level_id,
    grade_level_name: getGradeLevelName(s.grade_level_id),
    icon: s.icon,
    original: s,
  })),
)

function getGradeLevelName(gradeLevelId: string): string {
  return gradeLevels.value.find((gl) => gl.id === gradeLevelId)?.name || 'Unknown'
}

const columns: ColumnDef<SubjectRow>[] = [
  {
    accessorKey: 'name',
    header: 'Subject Name',
    cell: ({ row }) => h('span', { class: 'font-medium' }, row.getValue('name')),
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

async function loadSubjects() {
  loading.value = true
  try {
    subjects.value = await subjectService.getAll()
  } catch (error) {
    console.error('Failed to load subjects:', error)
  } finally {
    loading.value = false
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
    grade_level_id: gradeLevels.value[0]?.id || '',
    icon: null,
  }
  dialogOpen.value = true
}

function openEditDialog(subject: Subject) {
  editingId.value = subject.id
  formData.value = {
    name: subject.name,
    grade_level_id: subject.grade_level_id,
    icon: subject.icon,
  }
  dialogOpen.value = true
}

async function handleSubmit() {
  try {
    if (editingId.value) {
      await subjectService.update(editingId.value, formData.value)
    } else {
      await subjectService.create(formData.value)
    }
    dialogOpen.value = false
    await loadSubjects()
  } catch (error) {
    console.error('Failed to save subject:', error)
  }
}

async function handleDelete(id: string) {
  const confirmed = await confirm({
    title: 'Delete Subject',
    description:
      'Are you sure you want to delete this subject? This will also delete all associated topics.',
  })
  if (!confirmed) return

  try {
    await subjectService.delete(id)
    await loadSubjects()
  } catch (error) {
    console.error('Failed to delete subject:', error)
  }
}

onMounted(() => {
  loadGradeLevels()
  loadSubjects()
})
</script>

<template>
  <div class="space-y-4">
    <div>
      <div class="flex items-center justify-between">
        <div>
          <h2 class="text-lg font-semibold">Subjects</h2>
          <p class="text-sm text-muted-foreground">Manage subjects within grade levels</p>
        </div>
        <div class="flex gap-2">
          <Select v-model="selectedGradeLevelFilter">
            <SelectTrigger class="w-[200px]">
              <SelectValue placeholder="Filter by grade level" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem :value="null">All Grade Levels</SelectItem>
              <SelectItem v-for="gl in gradeLevels" :key="gl.id" :value="gl.id">
                {{ gl.name }}
              </SelectItem>
            </SelectContent>
          </Select>
          <Dialog v-model:open="dialogOpen">
            <DialogTrigger as-child>
              <Button @click="openCreateDialog">Add Subject</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{{ editingId ? 'Edit' : 'Create' }} Subject</DialogTitle>
                <DialogDescription>
                  {{ editingId ? 'Update' : 'Add a new' }} subject for a grade level
                </DialogDescription>
              </DialogHeader>
              <form @submit.prevent="handleSubmit">
                <div class="space-y-4">
                  <div class="space-y-2">
                    <Label for="name">Subject Name</Label>
                    <Input
                      id="name"
                      v-model="formData.name"
                      placeholder="e.g., Mathematics"
                      required
                    />
                  </div>
                  <div class="space-y-2">
                    <Label for="grade_level">Grade Level</Label>
                    <Select v-model="formData.grade_level_id" required>
                      <SelectTrigger id="grade_level">
                        <SelectValue placeholder="Select grade level" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem v-for="gl in gradeLevels" :key="gl.id" :value="gl.id">
                          {{ gl.name }}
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
      <div v-else-if="filteredSubjects.length === 0" class="text-center py-8 text-gray-500">
        {{
          selectedGradeLevelFilter
            ? 'No subjects for this grade level.'
            : 'No subjects yet. Click "Add Subject" to create one.'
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
