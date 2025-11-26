<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { ChevronLeft, ChevronRight } from 'lucide-vue-next'
import {
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  format,
  isSameMonth,
  isSameDay,
  addMonths,
  subMonths,
  startOfWeek,
  endOfWeek,
} from 'date-fns'
import { dailyStatusService, type DailyStatus } from '@/services/daily-status.service'

const props = defineProps<{
  studentId: string
  studentName: string
}>()

const currentDate = ref(new Date())
const statusData = ref<DailyStatus[]>([])
const loading = ref(false)

const currentMonthStart = computed(() => startOfMonth(currentDate.value))
const currentMonthEnd = computed(() => endOfMonth(currentDate.value))

const calendarDays = computed(() => {
  const start = startOfWeek(currentMonthStart.value)
  const end = endOfWeek(currentMonthEnd.value)
  return eachDayOfInterval({ start, end })
})

const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

const monthYearLabel = computed(() => format(currentDate.value, 'MMMM yyyy'))

async function loadStatusData() {
  loading.value = true
  try {
    const startDate = format(startOfWeek(currentMonthStart.value), 'yyyy-MM-dd')
    const endDate = format(endOfWeek(currentMonthEnd.value), 'yyyy-MM-dd')
    statusData.value = await dailyStatusService.getStatusForDateRange(
      props.studentId,
      startDate,
      endDate,
    )
  } catch (error) {
    console.error('Failed to load status data:', error)
  } finally {
    loading.value = false
  }
}

function getStatusForDay(day: Date): DailyStatus | undefined {
  return statusData.value.find((status) => isSameDay(new Date(status.created_at), day))
}

function getStatusColor(status: string | undefined): string {
  if (!status) return 'bg-gray-100 text-gray-400'

  switch (status) {
    case 'good':
      return 'bg-green-100 text-green-700 border-green-300'
    case 'neutral':
      return 'bg-yellow-100 text-yellow-700 border-yellow-300'
    case 'bad':
      return 'bg-red-100 text-red-700 border-red-300'
    default:
      return 'bg-gray-100 text-gray-400'
  }
}

function getStatusEmoji(status: string | undefined): string {
  if (!status) return ''

  switch (status) {
    case 'good':
      return '😊'
    case 'neutral':
      return '😐'
    case 'bad':
      return '😢'
    default:
      return ''
  }
}

function previousMonth() {
  currentDate.value = subMonths(currentDate.value, 1)
  loadStatusData()
}

function nextMonth() {
  currentDate.value = addMonths(currentDate.value, 1)
  loadStatusData()
}

function isCurrentMonth(day: Date): boolean {
  return isSameMonth(day, currentDate.value)
}

function isToday(day: Date): boolean {
  return isSameDay(day, new Date())
}

onMounted(() => {
  loadStatusData()
})
</script>

<template>
  <Card>
    <CardHeader class="pb-3">
      <CardTitle class="text-lg">{{ studentName }}'s Daily Status</CardTitle>
      <CardDescription class="text-sm"
        >View how {{ studentName }} has been feeling each day</CardDescription
      >
    </CardHeader>
    <CardContent>
      <div class="space-y-3">
        <!-- Month Navigation -->
        <div class="flex items-center justify-between">
          <Button variant="outline" size="sm" @click="previousMonth">
            <ChevronLeft class="h-4 w-4" />
          </Button>
          <h3 class="font-semibold text-base">{{ monthYearLabel }}</h3>
          <Button variant="outline" size="sm" @click="nextMonth">
            <ChevronRight class="h-4 w-4" />
          </Button>
        </div>

        <!-- Loading State -->
        <div v-if="loading" class="text-center py-4 text-gray-500 text-sm">Loading calendar...</div>

        <!-- Calendar Grid -->
        <div v-else class="grid grid-cols-7 gap-1">
          <!-- Week Day Headers -->
          <div
            v-for="day in weekDays"
            :key="day"
            class="text-center text-xs font-medium text-gray-600 pb-1"
          >
            {{ day }}
          </div>

          <!-- Calendar Days -->
          <div
            v-for="day in calendarDays"
            :key="day.toISOString()"
            :class="[
              'aspect-square flex flex-col items-center justify-center rounded-md border transition-all',
              isCurrentMonth(day) ? 'border-border' : 'border-transparent',
              isToday(day) ? 'ring-1 ring-primary' : '',
              getStatusColor(getStatusForDay(day)?.status),
            ]"
          >
            <span :class="['text-xs font-medium', !isCurrentMonth(day) && 'opacity-30']">
              {{ format(day, 'd') }}
            </span>
            <span v-if="getStatusForDay(day)" class="text-base">
              {{ getStatusEmoji(getStatusForDay(day)?.status) }}
            </span>
          </div>
        </div>

        <!-- Legend -->
        <div class="flex items-center justify-center gap-4 pt-2 border-t text-xs">
          <div class="flex items-center gap-1.5">
            <span class="text-lg">😊</span>
            <span class="text-gray-600">Good</span>
          </div>
          <div class="flex items-center gap-1.5">
            <span class="text-lg">😐</span>
            <span class="text-gray-600">Neutral</span>
          </div>
          <div class="flex items-center gap-1.5">
            <span class="text-lg">😢</span>
            <span class="text-gray-600">Bad</span>
          </div>
        </div>
      </div>
    </CardContent>
  </Card>
</template>
