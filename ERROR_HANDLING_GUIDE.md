# Error Handling Guide

This guide explains the new error handling patterns implemented in the application.

---

## Overview

The application now has a comprehensive error handling system:

1. **ApiError** - Consistent error class for all API errors
2. **Logger** - Production-safe logging utility
3. **Global Error Handler** - Catches all uncaught errors
4. **Error Boundaries** - UI-level error handling
5. **Store Error Tracking** - State management error tracking
6. **Network Recovery** - Automatic online/offline detection

---

## Using ApiError in Services

### Pattern

```typescript
import { ApiError } from '@/utils/api-error'

export const myService = {
  async getData() {
    const { data, error } = await supabase.from('table').select('*')

    if (error) {
      throw ApiError.fromSupabaseError(error)
    }

    return data
  },

  async validateData(input: string) {
    if (!input) {
      throw new ApiError(
        'Input is required',
        'VALIDATION_ERROR',
        400
      )
    }
  }
}
```

### Error Codes

Use descriptive error codes:
- `UNAUTHENTICATED` - User not authenticated
- `VALIDATION_ERROR` - Input validation failed
- `NOT_FOUND` - Resource not found
- `PERMISSION_DENIED` - Insufficient permissions
- `NO_QUESTIONS` - No questions available (domain-specific)

---

## Using Logger

### Pattern

```typescript
import { logger } from '@/utils/logger'

// Different log levels
logger.debug('Debug information', { data })
logger.info('Information message')
logger.warn('Warning message', context)
logger.error('Error occurred', error)
```

### Best Practices

- **Development**: All logs show in console
- **Production**: Only errors logged, sensitive data sanitized
- Use structured data as second parameter
- Don't log passwords, tokens, or PII

---

## Store Error Handling

### Pattern

```typescript
import { logger } from '@/utils/logger'
import { toast } from 'vue-sonner'

const error = ref<string | null>(null)

async function loadData() {
  error.value = null
  loading.value = true

  try {
    const data = await service.getData()
    items.value = data
  } catch (err) {
    const message = 'Failed to load data'
    error.value = message
    logger.error(message, err)
    toast.error(message)
    throw err // Re-throw for component handling if needed
  } finally {
    loading.value = false
  }
}
```

### Store Reset

All stores now have a `$reset()` method:

```typescript
const store = useMyStore()

// Reset store to initial state
store.$reset()
```

---

## Using Error Boundaries

### Wrap Components

```vue
<template>
  <ErrorBoundary>
    <MyRiskyComponent />
  </ErrorBoundary>
</template>

<script setup>
import ErrorBoundary from '@/components/ErrorBoundary.vue'
</script>
```

### Features

- Catches component errors
- Shows user-friendly error message
- Provides "Try Again" and "Go Home" buttons
- Shows error details in development mode

---

## Toast Notifications

### Pattern

```typescript
import { toast } from 'vue-sonner'

// Success
toast.success('Operation completed')

// Error
toast.error('Operation failed', {
  description: 'Please try again later'
})

// Warning
toast.warning('Connection unstable')

// Info
toast.info('Processing your request')
```

### Best Practices

- Show toasts for all user-facing errors
- Keep messages concise and actionable
- Use descriptions for additional context
- Don't show technical details to users

---

## Component Error Handling

### Pattern

```vue
<script setup>
import { ref } from 'vue'
import { useToast } from '@/composables/useToast'
import { logger } from '@/utils/logger'

const { error: showError } = useToast()
const loading = ref(false)

async function handleAction() {
  loading.value = true

  try {
    await service.performAction()
    showSuccess('Action completed')
  } catch (err) {
    logger.error('Action failed', err)
    showError('Failed to perform action')
  } finally {
    loading.value = false
  }
}
</script>
```

---

## Network Status

Network status is automatically monitored:

- **Online**: Shows success toast when connection restored
- **Offline**: Shows warning toast when connection lost

No additional code needed - handled globally in `main.ts`.

---

## Testing Error Handling

### Test Scenarios

1. **API Errors**: Mock Supabase errors
2. **Network Errors**: Test offline mode
3. **Validation Errors**: Test with invalid data
4. **Component Errors**: Throw errors in components
5. **Unhandled Errors**: Test global error handler

### Example Test

```typescript
it('handles API errors gracefully', async () => {
  const service = {
    getData: vi.fn().mockRejectedValue(
      new ApiError('Failed', 'API_ERROR')
    )
  }

  // Test that error is caught and logged
  await expect(loadData()).rejects.toThrow(ApiError)
  expect(logger.error).toHaveBeenCalled()
  expect(toast.error).toHaveBeenCalled()
})
```

---

## Migration Checklist

When updating existing code:

- [ ] Replace `throw new Error()` with `throw new ApiError()`
- [ ] Replace `console.error()` with `logger.error()`
- [ ] Add `error` ref to stores
- [ ] Add `$reset()` to stores
- [ ] Add toast notifications for user-facing errors
- [ ] Wrap risky components in ErrorBoundary
- [ ] Add proper error codes
- [ ] Test error scenarios

---

## Constants

Use constants from `src/utils/constants.ts`:

```typescript
import { DEFAULT_GRADE_LEVEL, CACHE_TTL } from '@/utils/constants'

// Instead of magic numbers
const gradeLevel = profile.grade_level ?? DEFAULT_GRADE_LEVEL
```

---

## Retry Logic

For critical operations, use retry utility:

```typescript
import { withRetry } from '@/utils/retry'

const data = await withRetry(
  () => service.getCriticalData(),
  {
    maxRetries: 3,
    onRetry: (attempt) => {
      logger.info(`Retry attempt ${attempt}`)
    }
  }
)
```

---

## FAQ

**Q: When should I use ApiError vs regular Error?**
A: Always use ApiError for service-layer errors. Use regular Error only for unexpected programming errors.

**Q: Should I log every error?**
A: Log all errors at the service/store level. Component-level can optionally log for debugging.

**Q: Should I always show toast notifications?**
A: Show toasts for errors that affect user actions. Don't show for background operations unless critical.

**Q: What about error tracking (Sentry)?**
A: The logger has placeholders for Sentry integration. Uncomment the TODO sections and configure Sentry.

---

**Last Updated:** 2025-11-23
