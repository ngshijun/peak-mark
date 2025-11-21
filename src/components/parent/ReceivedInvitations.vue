<script setup lang="ts">
import { onMounted, computed } from 'vue'
import { useInvitations } from '@/composables/useInvitations'
import { useToast } from '@/composables/useToast'
import { useConfirmDialog } from '@/composables/useConfirmDialog'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { CheckCircle2, XCircle } from 'lucide-vue-next'

const emit = defineEmits<{
  invitationAccepted: []
}>()

const toast = useToast()
const { confirm } = useConfirmDialog()
const {
  receivedInvitations,
  loadReceivedInvitations,
  acceptInvitation,
  rejectInvitation,
  subscribeToInvitations,
  loading,
} = useInvitations()

const pendingInvitations = computed(() =>
  receivedInvitations.value.filter(
    (inv) =>
      inv.status === 'pending' && inv.role === 'parent' && new Date(inv.expires_at) > new Date(),
  ),
)

function formatDate(dateString: string): string {
  const date = new Date(dateString)
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date)
}

async function handleAccept(invitationId: string) {
  try {
    await acceptInvitation(invitationId)
    toast.success('Invitation accepted!', 'Child has been linked to your account.')
    emit('invitationAccepted')
    await loadReceivedInvitations()
  } catch (error: any) {
    console.error('Failed to accept invitation:', error)
    toast.error('Failed to accept invitation', error.message || 'Please try again.')
  }
}

async function handleReject(invitationId: string) {
  const confirmed = await confirm({
    title: 'Reject Invitation',
    description: 'Are you sure you want to reject this invitation?',
  })
  if (!confirmed) return

  try {
    await rejectInvitation(invitationId)
    toast.success('Invitation rejected')
  } catch (error) {
    console.error('Failed to reject invitation:', error)
    toast.error('Failed to reject invitation', 'Please try again.')
  }
}

onMounted(() => {
  loadReceivedInvitations()
  subscribeToInvitations()
})
</script>

<template>
  <Card>
    <CardHeader>
      <CardTitle>Received Invitations</CardTitle>
      <CardDescription>Invitations from children to link accounts</CardDescription>
    </CardHeader>
    <CardContent>
      <div v-if="loading" class="text-center py-8 text-gray-500">Loading invitations...</div>

      <div v-else-if="pendingInvitations.length === 0" class="text-center py-8 text-gray-500">
        No pending invitations.
      </div>

      <div v-else class="space-y-3">
        <div
          v-for="invitation in pendingInvitations"
          :key="invitation.id"
          class="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
        >
          <div class="flex-1">
            <p class="font-medium mb-1">Child Invitation</p>
            <div class="text-sm text-gray-600 space-y-1">
              <p>Received: {{ formatDate(invitation.created_at ?? '') }}</p>
              <p>Expires: {{ formatDate(invitation.expires_at) }}</p>
            </div>
          </div>

          <div class="flex gap-2">
            <Button
              size="sm"
              @click="handleAccept(invitation.id)"
              :disabled="loading"
              class="bg-green-600 hover:bg-green-700"
            >
              <CheckCircle2 class="h-4 w-4 mr-1" />
              Accept
            </Button>
            <Button
              variant="outline"
              size="sm"
              @click="handleReject(invitation.id)"
              :disabled="loading"
              class="text-red-600 hover:bg-red-50"
            >
              <XCircle class="h-4 w-4 mr-1" />
              Reject
            </Button>
          </div>
        </div>
      </div>
    </CardContent>
  </Card>
</template>
