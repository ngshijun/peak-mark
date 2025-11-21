<script setup lang="ts">
import { ref } from 'vue'
import { useInvitations } from '@/composables/useInvitations'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { UserPlus } from 'lucide-vue-next'

const emit = defineEmits<{
  inviteSent: []
}>()

const { sendInvitation, loading, error, clearError } = useInvitations()

const open = ref(false)
const email = ref('')
const successMessage = ref('')

async function handleSendInvite() {
  clearError()
  successMessage.value = ''

  if (!email.value.trim()) {
    return
  }

  try {
    await sendInvitation(email.value.trim())
    successMessage.value = 'Invitation sent successfully!'
    emit('inviteSent')

    // Clear form and close dialog after a brief delay
    setTimeout(() => {
      email.value = ''
      successMessage.value = ''
      open.value = false
    }, 1500)
  } catch (err) {
    console.error('Failed to send invitation:', err)
  }
}

function handleOpenChange(newOpen: boolean) {
  open.value = newOpen
  if (!newOpen) {
    email.value = ''
    clearError()
    successMessage.value = ''
  }
}
</script>

<template>
  <Dialog :open="open" @update:open="handleOpenChange">
    <DialogTrigger as-child>
      <Button>
        <UserPlus class="h-4 w-4 mr-2" />
        Invite Child
      </Button>
    </DialogTrigger>
    <DialogContent class="sm:max-w-md">
      <DialogHeader>
        <DialogTitle>Invite Child</DialogTitle>
        <DialogDescription>
          Send an invitation to your child's email address. They will receive an invitation to link
          with your account.
        </DialogDescription>
      </DialogHeader>

      <div class="space-y-4 py-4">
        <div class="space-y-2">
          <Label for="email">Child's Email</Label>
          <Input
            id="email"
            v-model="email"
            type="email"
            placeholder="child@example.com"
            :disabled="loading"
            @keyup.enter="handleSendInvite"
          />
        </div>

        <div v-if="error" class="text-sm text-red-600">
          {{ error }}
        </div>

        <div v-if="successMessage" class="text-sm text-green-600">
          {{ successMessage }}
        </div>
      </div>

      <DialogFooter>
        <Button variant="outline" @click="open = false" :disabled="loading"> Cancel </Button>
        <Button @click="handleSendInvite" :disabled="loading || !email.trim()">
          {{ loading ? 'Sending...' : 'Send Invitation' }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
