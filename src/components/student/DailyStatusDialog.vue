<script setup lang="ts">
import { ref } from 'vue'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { supabase } from '@/lib/supabase'
import { toast } from 'vue-sonner'

const props = defineProps<{
  open: boolean
}>()

const emit = defineEmits<{
  'update:open': [value: boolean]
  statusRecorded: []
  skipToday: []
}>()

const selectedStatus = ref<'bad' | 'neutral' | 'good' | null>(null)
const isSubmitting = ref(false)

const statusOptions = [
  { value: 'bad', emoji: '😢', label: 'Bad', description: 'Not feeling great today' },
  { value: 'neutral', emoji: '😐', label: 'Neutral', description: 'Doing okay' },
  { value: 'good', emoji: '😊', label: 'Good', description: 'Feeling great!' },
] as const

const handleStatusSelect = (status: 'bad' | 'neutral' | 'good') => {
  selectedStatus.value = status
}

const handleSubmit = async () => {
  if (!selectedStatus.value) return

  isSubmitting.value = true
  try {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('Not authenticated')

    // Check if status exists for today
    const today = new Date().toISOString().split('T')[0]
    const { data: existing } = await supabase
      .from('daily_status')
      .select('id')
      .eq('student_id', user.id)
      .gte('created_at', `${today}T00:00:00`)
      .lt('created_at', `${today}T23:59:59`)
      .maybeSingle()

    let error
    if (existing) {
      // Update existing record
      const result = await supabase
        .from('daily_status')
        .update({ status: selectedStatus.value })
        .eq('id', existing.id)
      error = result.error
    } else {
      // Insert new record
      const result = await supabase
        .from('daily_status')
        .insert({
          student_id: user.id,
          status: selectedStatus.value,
        })
      error = result.error
    }

    if (error) throw error

    toast.success('Status recorded', {
      description: 'Your daily status has been saved.',
    })

    emit('statusRecorded')
    emit('update:open', false)
  } catch (error) {
    console.error('Error recording status:', error)
    toast.error('Error', {
      description: 'Failed to record your status. Please try again.',
    })
  } finally {
    isSubmitting.value = false
  }
}

const handleSkipToday = () => {
  emit('skipToday')
  emit('update:open', false)
}
</script>

<template>
  <Dialog :open="props.open" @update:open="emit('update:open', $event)">
    <DialogContent class="sm:max-w-md">
      <DialogHeader>
        <DialogTitle>How are you feeling today?</DialogTitle>
        <DialogDescription>
          Let us know how you're doing today. This helps track your progress and well-being.
        </DialogDescription>
      </DialogHeader>

      <div class="grid grid-cols-3 gap-4 py-4">
        <button
          v-for="option in statusOptions"
          :key="option.value"
          @click="handleStatusSelect(option.value)"
          :class="[
            'flex flex-col items-center gap-2 p-4 rounded-lg border-2 transition-all hover:scale-105',
            selectedStatus === option.value
              ? 'border-primary bg-primary/10'
              : 'border-border hover:border-primary/50',
          ]"
        >
          <span class="text-4xl">{{ option.emoji }}</span>
          <span class="font-medium text-sm">{{ option.label }}</span>
          <span class="text-xs text-muted-foreground text-center">
            {{ option.description }}
          </span>
        </button>
      </div>

      <DialogFooter class="flex-col sm:flex-row gap-2">
        <Button
          variant="outline"
          @click="handleSkipToday"
          class="w-full sm:w-auto"
        >
          Don't show again today
        </Button>
        <Button
          @click="handleSubmit"
          :disabled="!selectedStatus || isSubmitting"
          class="w-full sm:w-auto"
        >
          {{ isSubmitting ? 'Saving...' : 'Submit' }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
