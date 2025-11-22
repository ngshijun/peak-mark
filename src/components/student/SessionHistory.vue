<script setup lang="ts">
import type { ColumnDef, SortingState } from '@tanstack/vue-table'
import { ref, onMounted, computed, h } from 'vue'
import { FlexRender, getCoreRowModel, getSortedRowModel, useVueTable } from '@tanstack/vue-table'
import { ArrowUpDown, Calendar, CheckCircle2 } from 'lucide-vue-next'
import { useAuth } from '@/composables/useAuth'
import { useSessionStore } from '@/stores/session.store'
import { valueUpdater } from '@/lib/utils'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

interface Props {
  filterSubjectId?: string | null
  filterTopicId?: string | null
}

const props = withDefaults(defineProps<Props>(), {
  filterSubjectId: null,
  filterTopicId: null,
})

const emit = defineEmits<{
  viewSession: [sessionId: string]
  resumeSession: [sessionId: string]
}>()

interface SessionRow {
  id: string
  started_at: string
  topic_name: string
  subject_name: string
  status: string
  total_score: number | null
  topics?: any
}

const { user } = useAuth()
const sessionStore = useSessionStore()
const sessions = ref<any[]>([])
const loading = ref(true)
const sorting = ref<SortingState>([])

const filteredSessions = computed(() => {
  return sessions.value.filter((session) => {
    if (props.filterSubjectId && session.topics?.subjects?.id !== props.filterSubjectId) {
      return false
    }
    if (props.filterTopicId && session.topics?.id !== props.filterTopicId) {
      return false
    }
    return true
  })
})

const tableData = computed<SessionRow[]>(() =>
  filteredSessions.value.map((session) => ({
    id: session.id,
    started_at: session.started_at,
    topic_name: session.topics?.name || 'Unknown Topic',
    subject_name: session.topics?.subjects?.name || 'Unknown',
    status: session.status,
    total_score: session.total_score,
    topics: session.topics,
  })),
)

const completedFilteredSessions = computed(() =>
  filteredSessions.value.filter((s) => s.status === 'completed'),
)

const stats = computed(() => {
  const completed = completedFilteredSessions.value
  const avgScore =
    completed.length > 0
      ? Math.round(completed.reduce((sum, s) => sum + (s.total_score || 0), 0) / completed.length)
      : 0
  return {
    total: filteredSessions.value.length,
    completed: completed.length,
    avgScore,
  }
})

function formatDate(dateString: string): string {
  const date = new Date(dateString)
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function getStatusBadge(status: string) {
  switch (status) {
    case 'completed':
      return 'default'
    case 'in_progress':
      return 'secondary'
    default:
      return 'outline'
  }
}

function getScoreColor(score: number | null): string {
  if (score === null) return ''
  if (score >= 80) return 'text-green-600'
  if (score >= 60) return 'text-yellow-600'
  return 'text-red-600'
}

const columns: ColumnDef<SessionRow>[] = [
  {
    accessorKey: 'started_at',
    header: ({ column }) =>
      h(
        Button,
        {
          variant: 'ghost',
          class: 'p-0 hover:bg-transparent',
          onClick: () => column.toggleSorting(column.getIsSorted() === 'asc'),
        },
        () => ['Date', h(ArrowUpDown, { class: 'ml-2 h-4 w-4' })],
      ),
    cell: ({ row }) =>
      h('div', { class: 'flex items-center gap-2' }, [
        h(Calendar, { class: 'h-4 w-4 text-gray-400' }),
        h('span', { class: 'text-sm' }, formatDate(row.getValue('started_at'))),
      ]),
  },
  {
    accessorKey: 'topic_name',
    header: 'Topic',
    cell: ({ row }) => h('span', { class: 'font-medium' }, row.getValue('topic_name')),
  },
  {
    accessorKey: 'subject_name',
    header: 'Subject',
    cell: ({ row }) => h(Badge, { variant: 'outline' }, () => row.getValue('subject_name')),
  },
  {
    accessorKey: 'status',
    header: 'Status',
    cell: ({ row }) => {
      const status = row.getValue('status') as string
      return h(Badge, { variant: getStatusBadge(status) }, () =>
        status === 'completed' ? 'Completed' : 'In Progress',
      )
    },
  },
  {
    accessorKey: 'total_score',
    header: ({ column }) =>
      h(
        Button,
        {
          variant: 'ghost',
          class: 'p-0 hover:bg-transparent ml-auto',
          onClick: () => column.toggleSorting(column.getIsSorted() === 'asc'),
        },
        () => ['Score', h(ArrowUpDown, { class: 'ml-2 h-4 w-4' })],
      ),
    cell: ({ row }) => {
      const score = row.getValue('total_score') as number | null
      const status = row.original.status
      if (status !== 'completed') {
        return h('div', { class: 'text-right text-gray-400 text-sm' }, '-')
      }
      return h('div', { class: 'flex items-center justify-end gap-2' }, [
        score !== null && score >= 80 ? h(CheckCircle2, { class: 'h-4 w-4 text-green-600' }) : null,
        h(
          'span',
          { class: `font-semibold ${getScoreColor(score)}` },
          score !== null ? `${score}%` : '-',
        ),
      ])
    },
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

function handleRowClick(row: SessionRow) {
  if (row.status === 'completed') {
    emit('viewSession', row.id)
  } else {
    emit('resumeSession', row.id)
  }
}

async function loadSessions() {
  if (!user.value) return

  try {
    sessions.value = await sessionStore.loadSessions(user.value.id)
  } catch (error) {
    console.error('Failed to load sessions:', error)
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  loadSessions()
})
</script>

<template>
  <div class="space-y-4">
    <Card>
      <CardHeader>
        <CardTitle>Practice Session History</CardTitle>
        <CardDescription>View your past practice sessions and scores</CardDescription>
      </CardHeader>
      <CardContent>
        <div v-if="loading" class="text-center py-8 text-gray-500">Loading sessions...</div>
        <div v-else-if="filteredSessions.length === 0" class="text-center py-8 text-gray-500">
          No practice sessions yet. Start practicing to see your history here!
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
                <TableRow
                  v-for="row in table.getRowModel().rows"
                  :key="row.id"
                  class="cursor-pointer hover:bg-gray-50 transition-colors"
                  @click="handleRowClick(row.original)"
                >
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

        <!-- Summary Stats -->
        <div v-if="filteredSessions.length > 0" class="mt-6 grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader class="pb-2">
              <CardDescription>Total Sessions</CardDescription>
              <CardTitle class="text-2xl">{{ stats.total }}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader class="pb-2">
              <CardDescription>Completed</CardDescription>
              <CardTitle class="text-2xl">{{ stats.completed }}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader class="pb-2">
              <CardDescription>Average Score</CardDescription>
              <CardTitle class="text-2xl">{{ stats.avgScore }}%</CardTitle>
            </CardHeader>
          </Card>
        </div>
      </CardContent>
    </Card>
  </div>
</template>
