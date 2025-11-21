<script setup lang="ts">
import type { ColumnDef, SortingState } from '@tanstack/vue-table'
import { ref, onMounted, h } from 'vue'
import { FlexRender, getCoreRowModel, getSortedRowModel, useVueTable } from '@tanstack/vue-table'
import { ArrowUpDown } from 'lucide-vue-next'
import { gradeLevelService } from '@/services/grade-level.service'
import { useConfirmDialog } from '@/composables/useConfirmDialog'
import { valueUpdater } from '@/lib/utils'
import type { GradeLevel } from '@/types/domain.types'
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

const { confirm } = useConfirmDialog()
const gradeLevels = ref<GradeLevel[]>([])
const loading = ref(false)
const dialogOpen = ref(false)
const editingId = ref<string | null>(null)
const sorting = ref<SortingState>([])

const formData = ref({
  name: '',
  display_order: 1,
})

const columns: ColumnDef<GradeLevel>[] = [
  {
    accessorKey: 'name',
    header: 'Name',
    cell: ({ row }) => h('span', { class: 'font-medium' }, row.getValue('name')),
  },
  {
    accessorKey: 'display_order',
    header: ({ column }) =>
      h(
        Button,
        {
          variant: 'ghost',
          class: 'p-0 hover:bg-transparent',
          onClick: () => column.toggleSorting(column.getIsSorted() === 'asc'),
        },
        () => ['Display Order', h(ArrowUpDown, { class: 'ml-2 h-4 w-4' })],
      ),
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
            onClick: () => openEditDialog(row.original),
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
    return gradeLevels.value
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

async function loadGradeLevels() {
  loading.value = true
  try {
    gradeLevels.value = await gradeLevelService.getAll()
  } catch (error) {
    console.error('Failed to load grade levels:', error)
  } finally {
    loading.value = false
  }
}

function openCreateDialog() {
  editingId.value = null
  formData.value = {
    name: '',
    display_order: (gradeLevels.value.length || 0) + 1,
  }
  dialogOpen.value = true
}

function openEditDialog(gradeLevel: GradeLevel) {
  editingId.value = gradeLevel.id
  formData.value = {
    name: gradeLevel.name,
    display_order: gradeLevel.display_order,
  }
  dialogOpen.value = true
}

async function handleSubmit() {
  try {
    if (editingId.value) {
      await gradeLevelService.update(editingId.value, formData.value)
    } else {
      await gradeLevelService.create(formData.value)
    }
    dialogOpen.value = false
    await loadGradeLevels()
  } catch (error) {
    console.error('Failed to save grade level:', error)
  }
}

async function handleDelete(id: string) {
  const confirmed = await confirm({
    title: 'Delete Grade Level',
    description:
      'Are you sure you want to delete this grade level? This will also delete all associated subjects and topics.',
  })
  if (!confirmed) return

  try {
    await gradeLevelService.delete(id)
    await loadGradeLevels()
  } catch (error) {
    console.error('Failed to delete grade level:', error)
  }
}

onMounted(() => {
  loadGradeLevels()
})
</script>

<template>
  <div class="space-y-4">
    <div>
      <div class="flex items-center justify-between">
        <div>
          <h2 class="text-lg font-semibold">Grade Levels</h2>
          <p class="text-sm text-muted-foreground">Manage grade/year levels (e.g., Year 1-6)</p>
        </div>
        <Dialog v-model:open="dialogOpen">
          <DialogTrigger as-child>
            <Button @click="openCreateDialog">Add Grade Level</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{{ editingId ? 'Edit' : 'Create' }} Grade Level</DialogTitle>
              <DialogDescription>
                {{ editingId ? 'Update' : 'Add a new' }} grade level for the curriculum
              </DialogDescription>
            </DialogHeader>
            <form @submit.prevent="handleSubmit">
              <div class="space-y-4">
                <div class="space-y-2">
                  <Label for="name">Name</Label>
                  <Input id="name" v-model="formData.name" placeholder="e.g., Year 1" required />
                </div>
                <div class="space-y-2">
                  <Label for="display_order">Display Order</Label>
                  <Input
                    id="display_order"
                    v-model.number="formData.display_order"
                    type="number"
                    min="1"
                    required
                  />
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
    <div>
      <div v-if="loading" class="text-center py-8 text-gray-500">Loading...</div>
      <div v-else-if="gradeLevels.length === 0" class="text-center py-8 text-gray-500">
        No grade levels yet. Click "Add Grade Level" to create one.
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
