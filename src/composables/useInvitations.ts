import { ref, onUnmounted } from 'vue'
import { supabase } from '@/lib/supabase'
import { invitationService } from '@/services/invitation.service'
import type { Database } from '@/types/database.types'
import type { RealtimeChannel } from '@supabase/supabase-js'

type Invitation = Database['public']['Tables']['invitations']['Row']

// Shared state (singleton pattern)
const sentInvitations = ref<Invitation[]>([])
const receivedInvitations = ref<Invitation[]>([])
const loading = ref(false)
const error = ref<string | null>(null)
let channel: RealtimeChannel | null = null
let subscriberCount = 0

export function useInvitations() {
  async function sendInvitation(toEmail: string, role: 'parent' | 'student' = 'student') {
    loading.value = true
    error.value = null

    try {
      const hasPending = await invitationService.hasPendingInvitation(toEmail)
      if (hasPending) {
        throw new Error('You already have a pending invitation to this email')
      }

      const invitation = await invitationService.sendInvitation(toEmail, role)
      sentInvitations.value.unshift(invitation)
      return invitation
    } catch (err: any) {
      error.value = err.message
      throw err
    } finally {
      loading.value = false
    }
  }

  async function loadSentInvitations() {
    loading.value = true
    error.value = null

    try {
      const invitations = await invitationService.getSentInvitations()
      sentInvitations.value = invitations
    } catch (err: any) {
      error.value = err.message
      throw err
    } finally {
      loading.value = false
    }
  }

  async function loadReceivedInvitations() {
    loading.value = true
    error.value = null

    try {
      const invitations = await invitationService.getReceivedInvitations()
      receivedInvitations.value = invitations
    } catch (err: any) {
      error.value = err.message
      throw err
    } finally {
      loading.value = false
    }
  }

  async function acceptInvitation(invitationId: string) {
    loading.value = true
    error.value = null

    try {
      await invitationService.acceptInvitation(invitationId)
      // Remove from received list since it's deleted after acceptance
      receivedInvitations.value = receivedInvitations.value.filter((inv) => inv.id !== invitationId)
      return true
    } catch (err: any) {
      error.value = err.message
      throw err
    } finally {
      loading.value = false
    }
  }

  async function rejectInvitation(invitationId: string) {
    loading.value = true
    error.value = null

    try {
      await invitationService.rejectInvitation(invitationId)
      const invitation = receivedInvitations.value.find((inv) => inv.id === invitationId)
      if (invitation) {
        invitation.status = 'rejected'
      }
      return true
    } catch (err: any) {
      error.value = err.message
      throw err
    } finally {
      loading.value = false
    }
  }

  async function cancelInvitation(invitationId: string) {
    loading.value = true
    error.value = null

    try {
      await invitationService.cancelInvitation(invitationId)
      const invitation = sentInvitations.value.find((inv) => inv.id === invitationId)
      if (invitation) {
        invitation.status = 'expired'
      }
      return true
    } catch (err: any) {
      error.value = err.message
      throw err
    } finally {
      loading.value = false
    }
  }

  async function deleteInvitation(invitationId: string) {
    loading.value = true
    error.value = null

    try {
      await invitationService.deleteInvitation(invitationId)
      sentInvitations.value = sentInvitations.value.filter((inv) => inv.id !== invitationId)
      return true
    } catch (err: any) {
      error.value = err.message
      throw err
    } finally {
      loading.value = false
    }
  }

  function subscribeToInvitations() {
    subscriberCount++
    if (channel) return // Already subscribed

    channel = supabase
      .channel('invitations-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'invitations' }, (payload) => {
        if (payload.eventType === 'INSERT') {
          const newInvitation = payload.new as Invitation
          // Check if it's for us (received) or from us (sent)
          supabase.auth.getUser().then(({ data: { user } }) => {
            if (!user) return

            if (newInvitation.from_user_id === user.id) {
              // We sent it - already added optimistically
            } else {
              // We received it
              const exists = receivedInvitations.value.some((inv) => inv.id === newInvitation.id)
              if (!exists) {
                receivedInvitations.value.unshift(newInvitation)
              }
            }
          })
        } else if (payload.eventType === 'UPDATE') {
          const updated = payload.new as Invitation
          // Update in sent list
          const sentIdx = sentInvitations.value.findIndex((inv) => inv.id === updated.id)
          if (sentIdx !== -1) {
            sentInvitations.value[sentIdx] = updated
          }
          // Update in received list
          const recvIdx = receivedInvitations.value.findIndex((inv) => inv.id === updated.id)
          if (recvIdx !== -1) {
            receivedInvitations.value[recvIdx] = updated
          }
        } else if (payload.eventType === 'DELETE') {
          const deleted = payload.old as { id: string }
          sentInvitations.value = sentInvitations.value.filter((inv) => inv.id !== deleted.id)
          receivedInvitations.value = receivedInvitations.value.filter(
            (inv) => inv.id !== deleted.id,
          )
        }
      })
      .subscribe()
  }

  function unsubscribe() {
    subscriberCount--
    if (subscriberCount <= 0 && channel) {
      supabase.removeChannel(channel)
      channel = null
      subscriberCount = 0
    }
  }

  function clearError() {
    error.value = null
  }

  onUnmounted(() => {
    unsubscribe()
  })

  return {
    sentInvitations,
    receivedInvitations,
    loading,
    error,
    sendInvitation,
    loadSentInvitations,
    loadReceivedInvitations,
    acceptInvitation,
    rejectInvitation,
    cancelInvitation,
    deleteInvitation,
    subscribeToInvitations,
    unsubscribe,
    clearError,
  }
}
