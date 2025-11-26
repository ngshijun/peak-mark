import { createApp } from 'vue'
import { createPinia } from 'pinia'
import { toast } from 'vue-sonner'

import App from './App.vue'
import router from './router'
import { useAuthStore } from './stores/auth.store'
import { logger } from './utils/logger'

const app = createApp(App)

const pinia = createPinia()

app.use(pinia)
app.use(router)

// Global error handler
app.config.errorHandler = (err, instance, info) => {
  logger.error('Global error caught:', err)
  toast.error('An unexpected error occurred', {
    description: 'Please try again or contact support if the problem persists.',
  })
}

// Handle unhandled promise rejections
window.addEventListener('unhandledrejection', (event) => {
  logger.error('Unhandled promise rejection:', event.reason)
  toast.error('An unexpected error occurred', {
    description: 'Please try again or contact support if the problem persists.',
  })
})

// Network error recovery
window.addEventListener('online', () => {
  toast.success('Connection restored', {
    description: 'You are back online.',
  })
})

window.addEventListener('offline', () => {
  toast.warning('You are offline', {
    description: 'Some features may not be available.',
  })
})

// Initialize auth before mounting
const authStore = useAuthStore()
authStore.initialize().then(() => {
  authStore.setupAuthListener()
  app.mount('#app')
})
