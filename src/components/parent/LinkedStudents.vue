<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed } from 'vue'
import { supabase } from '@/lib/supabase'
import {
  parentStudentLinksService,
  type LinkedStudent,
} from '@/services/parent-student-links.service'
import type { RealtimeChannel } from '@supabase/supabase-js'
import { useToast } from '@/composables/useToast'
import { useConfirmDialog } from '@/composables/useConfirmDialog'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { UserX } from 'lucide-vue-next'

const toast = useToast()
const { confirm } = useConfirmDialog()
const linkedStudents = ref<LinkedStudent[]>([])
const loading = ref(false)
let channel: RealtimeChannel | null = null

function formatDate(dateString: string): string {
  const date = new Date(dateString)
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date)
}

function calculateAge(dob: string): number {
  const birthDate = new Date(dob)
  const today = new Date()
  let age = today.getFullYear() - birthDate.getFullYear()
  const monthDiff = today.getMonth() - birthDate.getMonth()

  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--
  }

  return age
}

function getGradeLabel(gradeLevel: number | null): string {
  if (!gradeLevel) return 'Not set'
  return `Year ${gradeLevel}`
}

async function loadLinkedStudents() {
  loading.value = true
  try {
    linkedStudents.value = await parentStudentLinksService.getLinkedStudents()
  } catch (error) {
    console.error('Failed to load linked students:', error)
  } finally {
    loading.value = false
  }
}

async function handleRemoveLink(student: LinkedStudent) {
  const confirmed = await confirm({
    title: 'Remove Link',
    description: `Are you sure you want to remove the link with ${student.full_name}? You will need to send a new invitation to link again.`,
  })
  if (!confirmed) return

  try {
    await parentStudentLinksService.removeLink(student.link_id)
    toast.success('Student link removed')
    await loadLinkedStudents()
  } catch (error) {
    console.error('Failed to remove link:', error)
    toast.error('Failed to remove link', 'Please try again.')
  }
}

const hasStudents = computed(() => linkedStudents.value.length > 0)

function subscribeToLinks() {
  channel = supabase
    .channel('parent-student-links-changes')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'parent_student_links' }, () => {
      // Reload on any change
      loadLinkedStudents()
    })
    .subscribe()
}

function unsubscribe() {
  if (channel) {
    supabase.removeChannel(channel)
    channel = null
  }
}

onMounted(() => {
  loadLinkedStudents()
  subscribeToLinks()
})

onUnmounted(() => {
  unsubscribe()
})

defineExpose({
  refresh: loadLinkedStudents,
})
</script>

<template>
  <Card>
    <CardHeader>
      <CardTitle>Linked Children</CardTitle>
      <CardDescription>Children linked to your parent account</CardDescription>
    </CardHeader>
    <CardContent>
      <div v-if="loading" class="text-center py-8 text-gray-500">Loading children...</div>

      <div v-else-if="!hasStudents" class="text-center py-8 text-gray-500">
        No children linked yet. Send an invitation to link a child.
      </div>

      <div v-else class="space-y-3">
        <div
          v-for="student in linkedStudents"
          :key="student.id"
          class="flex items-start justify-between p-4 border rounded-lg hover:bg-gray-50 transition-colors"
        >
          <div class="flex-1 space-y-2">
            <div class="flex items-center gap-2">
              <h3 class="font-semibold text-lg">{{ student.full_name }}</h3>
              <Badge variant="outline">{{ getGradeLabel(student.grade_level) }}</Badge>
            </div>

            <div class="text-sm text-gray-600 space-y-1">
              <p>Age: {{ calculateAge(student.date_of_birth) }} years old</p>
              <p>Linked since: {{ formatDate(student.linked_at) }}</p>
            </div>
          </div>

          <Button
            variant="ghost"
            size="sm"
            @click="handleRemoveLink(student)"
            class="text-red-600 hover:text-red-700 hover:bg-red-50"
          >
            <UserX class="h-4 w-4 mr-2" />
            Remove
          </Button>
        </div>
      </div>
    </CardContent>
  </Card>
</template>
