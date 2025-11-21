<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { supabase } from '@/lib/supabase'
import { parentStudentLinksService } from '@/services/parent-student-links.service'
import { useToast } from '@/composables/useToast'
import { useConfirmDialog } from '@/composables/useConfirmDialog'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Users, UserX } from 'lucide-vue-next'
import type { RealtimeChannel } from '@supabase/supabase-js'

const toast = useToast()
const { confirm } = useConfirmDialog()
const linkedParent = ref<any>(null)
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

async function loadLinkedParent() {
  loading.value = true
  try {
    linkedParent.value = await parentStudentLinksService.getLinkedParent()
  } catch (error) {
    console.error('Failed to load linked parent:', error)
  } finally {
    loading.value = false
  }
}

async function handleRemoveParent() {
  const confirmed = await confirm({
    title: 'Remove Parent Link',
    description:
      'Are you sure you want to remove the link with your parent? They will no longer be able to view your progress.',
  })
  if (!confirmed) return

  try {
    await parentStudentLinksService.removeLink(linkedParent.value.link_id)
    linkedParent.value = null
    toast.success('Parent link removed successfully')
  } catch (error) {
    console.error('Failed to remove parent link:', error)
    toast.error('Failed to remove parent link', 'Please try again.')
  }
}

function subscribeToLinks() {
  channel = supabase
    .channel('student-parent-links-changes')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'parent_student_links' }, () => {
      loadLinkedParent()
    })
    .subscribe()
}

function unsubscribe() {
  if (channel) {
    supabase.removeChannel(channel)
    channel = null
  }
}

defineExpose({
  refresh: loadLinkedParent,
  linkedParent,
})

onMounted(() => {
  loadLinkedParent()
  subscribeToLinks()
})

onUnmounted(() => {
  unsubscribe()
})
</script>

<template>
  <Card>
    <CardHeader>
      <CardTitle class="flex items-center gap-2">
        <Users class="h-5 w-5" />
        Linked Parent
      </CardTitle>
      <CardDescription>Parent linked to your student account</CardDescription>
    </CardHeader>
    <CardContent>
      <div v-if="loading" class="text-center py-8 text-gray-500">Loading parent...</div>

      <div v-else-if="!linkedParent" class="text-center py-8 text-gray-500">
        No parent linked yet. Send an invitation to link a parent.
      </div>

      <div v-else class="flex items-center justify-between p-4 border rounded-lg">
        <div>
          <p class="font-semibold text-lg">{{ linkedParent.full_name }}</p>
          <p class="text-sm text-gray-600">
            Linked since: {{ formatDate(linkedParent.linked_at) }}
          </p>
        </div>
        <Button
          variant="ghost"
          size="sm"
          @click="handleRemoveParent"
          class="text-red-600 hover:text-red-700 hover:bg-red-50"
        >
          <UserX class="h-4 w-4 mr-2" />
          Remove
        </Button>
      </div>
    </CardContent>
  </Card>
</template>
