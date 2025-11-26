<script setup lang="ts">
import { ref, onErrorCaptured } from 'vue'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from '@/components/ui/card'
import { AlertCircle } from 'lucide-vue-next'
import { logger } from '@/utils/logger'

interface ErrorInfo {
  message: string
  stack?: string
}

const error = ref<ErrorInfo | null>(null)

onErrorCaptured((err, instance, info) => {
  logger.error('ErrorBoundary caught error:', err)

  error.value = {
    message: err instanceof Error ? err.message : String(err),
    stack: err instanceof Error ? err.stack : undefined,
  }

  // Prevent error from propagating
  return false
})

function retry() {
  error.value = null
}

function goHome() {
  window.location.href = '/'
}
</script>

<template>
  <slot v-if="!error" />

  <div v-else class="min-h-screen flex items-center justify-center p-4 bg-gray-50">
    <Card class="max-w-md w-full">
      <CardHeader>
        <div class="flex items-center gap-2">
          <AlertCircle class="h-6 w-6 text-destructive" />
          <CardTitle>Something went wrong</CardTitle>
        </div>
        <CardDescription>
          We encountered an unexpected error. Please try again or return to the home page.
        </CardDescription>
      </CardHeader>

      <CardContent v-if="import.meta.env.DEV && error.stack">
        <details class="mt-4">
          <summary
            class="cursor-pointer text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            Error Details
          </summary>
          <pre class="mt-2 text-xs bg-muted p-2 rounded overflow-auto max-h-48">{{
            error.stack
          }}</pre>
        </details>
      </CardContent>

      <CardFooter class="flex gap-2">
        <Button @click="retry" variant="outline" class="flex-1"> Try Again </Button>
        <Button @click="goHome" class="flex-1"> Go Home </Button>
      </CardFooter>
    </Card>
  </div>
</template>
