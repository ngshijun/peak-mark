<script setup lang="ts">
import { ref } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useForm } from 'vee-validate'
import { toTypedSchema } from '@vee-validate/zod'
import { loginSchema, type LoginFormData } from '@/utils/validators'
import { useAuth } from '@/composables/useAuth'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

const router = useRouter()
const route = useRoute()
const { signIn, loading } = useAuth()

const errorMessage = ref<string | null>(null)

const { handleSubmit, defineField, errors } = useForm<LoginFormData>({
  validationSchema: toTypedSchema(loginSchema),
})

const [email] = defineField('email')
const [password] = defineField('password')

const onSubmit = handleSubmit(async (values) => {
  errorMessage.value = null

  try {
    await signIn(values.email, values.password)

    // Redirect to the page they were trying to access, or to dashboard
    const redirect = route.query.redirect as string
    if (redirect) {
      router.push(redirect)
    } else {
      // Will be redirected by role guard
      router.push('/')
    }
  } catch (error: any) {
    errorMessage.value = error.message || 'Invalid email or password. Please try again.'
  }
})
</script>

<template>
  <div class="flex items-center justify-center min-h-screen bg-gray-50 p-4">
    <Card class="w-full max-w-md">
      <CardHeader>
        <CardTitle class="text-2xl">Welcome Back</CardTitle>
        <CardDescription>Sign in to your Peak Mark account</CardDescription>
      </CardHeader>

      <form @submit="onSubmit">
        <CardContent class="space-y-4">
          <!-- Error Message -->
          <div
            v-if="errorMessage"
            class="p-3 bg-red-50 border border-red-200 rounded text-red-800 text-sm"
          >
            {{ errorMessage }}
          </div>

          <!-- Email -->
          <div class="space-y-2">
            <Label for="email">Email</Label>
            <Input
              id="email"
              v-model="email"
              type="email"
              placeholder="name@example.com"
              :disabled="loading"
              autocomplete="email"
            />
            <p v-if="errors.email" class="text-sm text-red-600">{{ errors.email }}</p>
          </div>

          <!-- Password -->
          <div class="space-y-2">
            <Label for="password">Password</Label>
            <Input
              id="password"
              v-model="password"
              type="password"
              placeholder="••••••••"
              :disabled="loading"
              autocomplete="current-password"
            />
            <p v-if="errors.password" class="text-sm text-red-600">{{ errors.password }}</p>
          </div>
        </CardContent>

        <CardFooter class="flex flex-col gap-4">
          <Button type="submit" class="w-full" :disabled="loading">
            {{ loading ? 'Signing in...' : 'Sign In' }}
          </Button>

          <p class="text-sm text-center text-gray-600">
            Don't have an account?
            <router-link to="/signup" class="text-blue-600 hover:underline"> Sign up </router-link>
          </p>
        </CardFooter>
      </form>
    </Card>
  </div>
</template>
