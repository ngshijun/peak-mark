<script setup lang="ts">
import { ref } from 'vue'
import MainLayout from '@/components/layout/MainLayout.vue'
import InviteStudentDialog from '@/components/parent/InviteStudentDialog.vue'
import LinkedStudents from '@/components/parent/LinkedStudents.vue'
import PendingInvitations from '@/components/parent/PendingInvitations.vue'
import ReceivedInvitations from '@/components/parent/ReceivedInvitations.vue'

const linkedStudentsRef = ref<InstanceType<typeof LinkedStudents> | null>(null)

function handleInviteSent() {
  // Refresh the invitations list when a new invite is sent
}

function handleInvitationAccepted() {
  linkedStudentsRef.value?.refresh()
}
</script>

<template>
  <MainLayout
    breadcrumb-home="/parent"
    breadcrumb-home-label="Parent Dashboard"
    breadcrumb-current="My Children"
  >
    <div class="space-y-6">
      <div class="flex items-center justify-between">
        <div>
          <h1 class="text-3xl font-bold tracking-tight">My Children</h1>
          <p class="text-gray-500 mt-1">Manage linked children and send invitations</p>
        </div>
        <InviteStudentDialog @invite-sent="handleInviteSent" />
      </div>

      <div class="grid gap-6">
        <LinkedStudents ref="linkedStudentsRef" />
        <ReceivedInvitations @invitation-accepted="handleInvitationAccepted" />
        <PendingInvitations />
      </div>
    </div>
  </MainLayout>
</template>
