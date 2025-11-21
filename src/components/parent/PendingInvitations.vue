<script setup lang="ts">
import { onMounted } from 'vue'
import { useInvitations } from '@/composables/useInvitations'
import { useToast } from '@/composables/useToast'
import { useConfirmDialog } from '@/composables/useConfirmDialog'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { X, Trash2 } from 'lucide-vue-next'

const toast = useToast()
const { confirm } = useConfirmDialog()
const {
  sentInvitations,
  loadSentInvitations,
  cancelInvitation,
  deleteInvitation,
  subscribeToInvitations,
  loading,
} = useInvitations()

function getStatusVariant(status: string) {
  switch (status) {
    case 'pending':
      return 'default'
    case 'accepted':
      return 'default'
    case 'rejected':
      return 'destructive'
    case 'expired':
      return 'secondary'
    default:
      return 'secondary'
  }
}

function getStatusColor(status: string) {
  switch (status) {
    case 'pending':
      return 'text-blue-600'
    case 'accepted':
      return 'text-green-600'
    case 'rejected':
      return 'text-red-600'
    case 'expired':
      return 'text-gray-600'
    default:
      return 'text-gray-600'
  }
}

function formatDate(dateString: string): string {
  const date = new Date(dateString)
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date)
}

function isExpired(expiresAt: string): boolean {
  return new Date(expiresAt) < new Date()
}

async function handleCancel(invitationId: string) {
  const confirmed = await confirm({
    title: 'Cancel Invitation',
    description: 'Are you sure you want to cancel this invitation?',
  })
  if (!confirmed) return

  try {
    await cancelInvitation(invitationId)
    toast.success('Invitation cancelled')
  } catch (error) {
    console.error('Failed to cancel invitation:', error)
    toast.error('Failed to cancel invitation')
  }
}

async function handleDelete(invitationId: string) {
  const confirmed = await confirm({
    title: 'Remove Invitation',
    description: 'Are you sure you want to remove this invitation?',
  })
  if (!confirmed) return

  try {
    await deleteInvitation(invitationId)
    toast.success('Invitation removed')
  } catch (error) {
    console.error('Failed to delete invitation:', error)
    toast.error('Failed to remove invitation')
  }
}

function canDelete(invitation: any): boolean {
  return (
    invitation.status === 'expired' ||
    invitation.status === 'rejected' ||
    isExpired(invitation.expires_at)
  )
}

onMounted(() => {
  loadSentInvitations()
  subscribeToInvitations()
})
</script>

<template>
  <Card>
    <CardHeader>
      <CardTitle>Sent Invitations</CardTitle>
      <CardDescription>Track invitations you've sent to children</CardDescription>
    </CardHeader>
    <CardContent>
      <div v-if="loading" class="text-center py-8 text-gray-500">Loading invitations...</div>

      <div v-else-if="sentInvitations.length === 0" class="text-center py-8 text-gray-500">
        No invitations sent yet. Click "Invite Child" to send your first invitation.
      </div>

      <div v-else class="space-y-3">
        <div
          v-for="invitation in sentInvitations"
          :key="invitation.id"
          class="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50 transition-colors"
        >
          <div class="flex-1">
            <div class="flex items-center gap-2 mb-1">
              <p class="font-medium">{{ invitation.to_email }}</p>
              <Badge :variant="getStatusVariant(invitation.status)">
                <span :class="getStatusColor(invitation.status)">
                  {{ invitation.status.charAt(0).toUpperCase() + invitation.status.slice(1) }}
                </span>
              </Badge>
            </div>
            <div class="text-sm text-gray-500 space-y-1">
              <p>Sent: {{ formatDate(invitation.created_at ?? '') }}</p>
              <p v-if="invitation.status === 'pending'">
                Expires: {{ formatDate(invitation.expires_at ?? '') }}
                <span
                  v-if="isExpired(invitation.expires_at ?? '')"
                  class="text-red-600 font-medium ml-2"
                >
                  (Expired)
                </span>
              </p>
            </div>
          </div>

          <div class="flex gap-1">
            <Button
              v-if="invitation.status === 'pending' && !isExpired(invitation.expires_at)"
              variant="ghost"
              size="sm"
              @click="handleCancel(invitation.id)"
              title="Cancel invitation"
            >
              <X class="h-4 w-4" />
            </Button>
            <Button
              v-if="canDelete(invitation)"
              variant="ghost"
              size="sm"
              @click="handleDelete(invitation.id)"
              class="text-red-600 hover:text-red-700 hover:bg-red-50"
              title="Remove invitation"
            >
              <Trash2 class="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </CardContent>
  </Card>
</template>
