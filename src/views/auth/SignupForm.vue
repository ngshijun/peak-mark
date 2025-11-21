<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useForm } from 'vee-validate'
import { toTypedSchema } from '@vee-validate/zod'
import { signupSchema, type SignupFormData } from '@/utils/validators'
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

const router = useRouter()
const { signUp, loading } = useAuth()

const errorMessage = ref<string | null>(null)
const successMessage = ref<string | null>(null)

const { handleSubmit, defineField, errors } = useForm<SignupFormData>({
  validationSchema: toTypedSchema(signupSchema),
})

const [email] = defineField('email')
const [password] = defineField('password')
const [fullName] = defineField('fullName')
const [dateOfBirth] = defineField('dateOfBirth')
const [role] = defineField('role')

const dateOfBirthString = ref('')

const onSubmit = handleSubmit(async (values) => {
  errorMessage.value = null
  successMessage.value = null

  try {
    await signUp({
      email: values.email,
      password: values.password,
      fullName: values.fullName,
      dateOfBirth: values.dateOfBirth,
      role: values.role,
    })

    successMessage.value =
      'Account created successfully! Please check your email to verify your account.'

    // Redirect to login after 3 seconds
    setTimeout(() => {
      router.push('/login')
    }, 3000)
  } catch (error: any) {
    errorMessage.value = error.message || 'Failed to create account. Please try again.'
  }
})

// Update dateOfBirth when string input changes
const updateDateOfBirth = (value: string | number) => {
  const strValue = String(value)
  dateOfBirthString.value = strValue
  if (strValue) {
    const date = new Date(strValue)
    if (!isNaN(date.getTime())) {
      dateOfBirth.value = date
    }
  }
}
</script>

<template>
  <div class="flex items-center justify-center min-h-screen bg-gray-50 p-4">
    <Card class="w-full max-w-md">
      <CardHeader>
        <CardTitle class="text-2xl">Create Account</CardTitle>
        <CardDescription>Sign up for Peak Mark</CardDescription>
      </CardHeader>

      <form @submit="onSubmit">
        <CardContent class="space-y-4">
          <!-- Success Message -->
          <div
            v-if="successMessage"
            class="p-3 bg-green-50 border border-green-200 rounded text-green-800 text-sm"
          >
            {{ successMessage }}
          </div>

          <!-- Error Message -->
          <div
            v-if="errorMessage"
            class="p-3 bg-red-50 border border-red-200 rounded text-red-800 text-sm"
          >
            {{ errorMessage }}
          </div>

          <!-- Full Name -->
          <div class="space-y-2">
            <Label for="fullName">Full Name</Label>
            <Input
              id="fullName"
              v-model="fullName"
              type="text"
              placeholder="John Doe"
              :disabled="loading"
            />
            <p v-if="errors.fullName" class="text-sm text-red-600">{{ errors.fullName }}</p>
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
            />
            <p v-if="errors.password" class="text-sm text-red-600">{{ errors.password }}</p>
            <p class="text-xs text-gray-500">
              Must be at least 8 characters with uppercase, lowercase, and number
            </p>
          </div>

          <!-- Date of Birth -->
          <div class="space-y-2">
            <Label for="dateOfBirth">Date of Birth</Label>
            <Input
              id="dateOfBirth"
              :model-value="dateOfBirthString"
              @update:model-value="updateDateOfBirth"
              type="date"
              :disabled="loading"
            />
            <p v-if="errors.dateOfBirth" class="text-sm text-red-600">{{ errors.dateOfBirth }}</p>
          </div>

          <!-- Role Selection -->
          <div class="space-y-2">
            <Label for="role">I am a...</Label>
            <Select v-model="role" :disabled="loading">
              <SelectTrigger id="role">
                <SelectValue placeholder="Select your role" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="student">Student</SelectItem>
                <SelectItem value="parent">Parent</SelectItem>
              </SelectContent>
            </Select>
            <p v-if="errors.role" class="text-sm text-red-600">{{ errors.role }}</p>
          </div>
        </CardContent>

        <CardFooter class="flex flex-col gap-4">
          <Button type="submit" class="w-full" :disabled="loading">
            {{ loading ? 'Creating account...' : 'Sign Up' }}
          </Button>

          <p class="text-sm text-center text-gray-600">
            Already have an account?
            <router-link to="/login" class="text-blue-600 hover:underline"> Sign in </router-link>
          </p>
        </CardFooter>
      </form>
    </Card>
  </div>
</template>
