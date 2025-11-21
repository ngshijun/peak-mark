<script setup lang="ts">
import { ref, computed } from 'vue'
import MainLayout from '@/components/layout/MainLayout.vue'
import InviteParentDialog from '@/components/student/InviteParentDialog.vue'
import LinkedParent from '@/components/student/LinkedParent.vue'
import ReceivedInvitations from '@/components/student/ReceivedInvitations.vue'
import SentInvitations from '@/components/student/SentInvitations.vue'

const linkedParentRef = ref<InstanceType<typeof LinkedParent> | null>(null)

const hasLinkedParent = computed(() => !!linkedParentRef.value?.linkedParent)

function handleInviteSent() {
  // Refresh sent invitations - handled by composable
}

function handleInvitationAccepted() {
  linkedParentRef.value?.refresh()
}
</script>

<template>
  <MainLayout
    breadcrumb-home="/student"
    breadcrumb-home-label="Student Dashboard"
    breadcrumb-current="My Parent"
  >
    <div class="space-y-6">
      <div class="flex items-center justify-between">
        <div>
          <h1 class="text-3xl font-bold tracking-tight">My Parent</h1>
          <p class="text-gray-500 mt-1">Manage parent link and send invitations</p>
        </div>
        <InviteParentDialog @invite-sent="handleInviteSent" />
      </div>

      <div class="grid gap-6">
        <LinkedParent ref="linkedParentRef" />
        <ReceivedInvitations
          :has-linked-parent="hasLinkedParent"
          @invitation-accepted="handleInvitationAccepted"
        />
        <SentInvitations />
      </div>
    </div>
  </MainLayout>
</template>
