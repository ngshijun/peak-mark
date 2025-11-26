<script setup lang="ts">
import { onMounted, onUnmounted, getCurrentInstance } from 'vue'
import { toast } from 'vue-sonner'
import { Toaster } from '@/components/ui/sonner'
import 'vue-sonner/style.css'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import { logger } from '@/utils/logger'

onMounted(() => {
  const instance = getCurrentInstance()
  const app = instance?.appContext.app

  // Global error handler
  if (app) {
    app.config.errorHandler = (err, instance, info) => {
      logger.error('Global error caught:', err)
      toast.error('An unexpected error occurred', {
        description: 'Please try again or contact support if the problem persists.',
      })
    }
  }

  const handleOnline = () => {
    toast.success('Connection restored', {
      description: 'You are back online.',
    })
  }

  const handleOffline = () => {
    toast.warning('You are offline', {
      description: 'Some features may not be available.',
    })
  }

  const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
    logger.error('Unhandled promise rejection:', event.reason)
    toast.error('An unexpected error occurred', {
      description: 'Please try again or contact support if the problem persists.',
    })
  }

  window.addEventListener('online', handleOnline)
  window.addEventListener('offline', handleOffline)
  window.addEventListener('unhandledrejection', handleUnhandledRejection)

  onUnmounted(() => {
    window.removeEventListener('online', handleOnline)
    window.removeEventListener('offline', handleOffline)
    window.removeEventListener('unhandledrejection', handleUnhandledRejection)
  })
})
</script>

<template>
  <router-view />
  <Toaster position="top-right" richColors />
  <ConfirmDialog />
</template>
