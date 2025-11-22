<script setup lang="ts">
import { useRoute, useRouter } from 'vue-router'
import SessionReview from '@/components/student/SessionReview.vue'

const route = useRoute()
const router = useRouter()

const sessionId = route.params.sessionId as string

function handleBack() {
  router.push('/student/history')
}
</script>

<template>
  <SessionReview :session-id="sessionId" @back="handleBack" />
</template>
