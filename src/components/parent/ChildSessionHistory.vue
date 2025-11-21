<script setup lang="ts">
import type { ColumnDef, SortingState } from '@tanstack/vue-table'
import { ref, computed, h } from 'vue'
import { FlexRender, getCoreRowModel, getSortedRowModel, useVueTable } from '@tanstack/vue-table'
import { ArrowUpDown } from 'lucide-vue-next'
import type { SessionWithDetails } from '@/services/student-progress.service'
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
  sessions: SessionWithDetails[]
  studentName: string
}

const props = defineProps<Props>()

const emit = defineEmits<{
  viewSession: [session: SessionWithDetails]
}>()

interface SessionRow {
  id: string
  started_at: string | null
  topic_name: string
  subject_name: string
  status: string
  total_score: number | null
  total_time_seconds: number | null
  original: SessionWithDetails
}

const sorting = ref<SortingState>([])

const tableData = computed<SessionRow[]>(() =>
  props.sessions.map((session) => ({
    id: session.id,
    started_at: session.started_at,
    topic_name: session.topics?.name || 'Unknown',
    subject_name: session.topics?.subjects?.name || '-',
    status: session.status,
    total_score: session.total_score,
    total_time_seconds: session.total_time_seconds,
    original: session,
  })),
)

function formatShortDate(dateString: string | null): string {
  if (!dateString) return '-'
  const date = new Date(dateString)
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
  }).format(date)
}

function formatTime(seconds: number | null): string {
  if (!seconds) return '-'
  if (seconds < 60) return `${seconds}s`
  const mins = Math.floor(seconds / 60)
  if (mins < 60) return `${mins}m`
  const hours = Math.floor(mins / 60)
  const remainingMins = mins % 60
  return `${hours}h ${remainingMins}m`
}

function getScoreColor(score: number | null): string {
  if (score === null) return 'text-gray-500'
  if (score >= 80) return 'text-green-600'
  if (score >= 60) return 'text-yellow-600'
  return 'text-red-600'
}

function getStatusVariant(status: string) {
  switch (status) {
    case 'completed':
      return 'default'
    case 'in_progress':
      return 'secondary'
    case 'abandoned':
      return 'destructive'
    default:
      return 'secondary'
  }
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
    cell: ({ row }) => formatShortDate(row.getValue('started_at')),
  },
  {
    accessorKey: 'topic_name',
    header: 'Topic',
    cell: ({ row }) => h('span', { class: 'font-medium' }, row.getValue('topic_name')),
  },
  {
    accessorKey: 'subject_name',
    header: 'Subject',
  },
  {
    accessorKey: 'status',
    header: 'Status',
    cell: ({ row }) => {
      const status = row.getValue('status') as string
      return h(Badge, { variant: getStatusVariant(status) }, () => status.replace('_', ' '))
    },
  },
  {
    accessorKey: 'total_score',
    header: ({ column }) =>
      h(
        Button,
        {
          variant: 'ghost',
          class: 'p-0 hover:bg-transparent',
          onClick: () => column.toggleSorting(column.getIsSorted() === 'asc'),
        },
        () => ['Score', h(ArrowUpDown, { class: 'ml-2 h-4 w-4' })],
      ),
    cell: ({ row }) => {
      const score = row.getValue('total_score') as number | null
      const status = row.original.status
      if (status !== 'completed') {
        return h('div', { class: 'text-right text-gray-400' }, '-')
      }
      return h(
        'div',
        { class: `text-right font-semibold ${getScoreColor(score)}` },
        score !== null ? `${score}%` : '-',
      )
    },
  },
  {
    accessorKey: 'total_time_seconds',
    header: ({ column }) =>
      h(
        Button,
        {
          variant: 'ghost',
          class: 'p-0 hover:bg-transparent',
          onClick: () => column.toggleSorting(column.getIsSorted() === 'asc'),
        },
        () => ['Time', h(ArrowUpDown, { class: 'ml-2 h-4 w-4' })],
      ),
    cell: ({ row }) =>
      h('div', { class: 'text-right' }, formatTime(row.getValue('total_time_seconds'))),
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
    emit('viewSession', row.original)
  }
}
</script>

<template>
  <Card>
    <CardHeader>
      <CardTitle>Session History</CardTitle>
      <CardDescription>All practice sessions completed by {{ studentName }}</CardDescription>
    </CardHeader>
    <CardContent>
      <div v-if="sessions.length === 0" class="text-center py-8 text-gray-500">
        No practice sessions yet.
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
                :class="
                  row.original.status === 'completed' ? 'cursor-pointer hover:bg-muted/50' : ''
                "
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
    </CardContent>
  </Card>
</template>
