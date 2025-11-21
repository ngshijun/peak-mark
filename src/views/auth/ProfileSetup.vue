<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuth } from '@/composables/useAuth'
import { calculateGradeLevel } from '@/utils/date-utils'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

const router = useRouter()
const { profile, updateProfile, loading, userRole } = useAuth()

const gradeLevel = ref<number | null>(null)
const errorMessage = ref<string | null>(null)

const gradeLevels = [1, 2, 3, 4, 5, 6]

const suggestedGradeLevel = computed(() => {
  if (profile.value?.date_of_birth) {
    return calculateGradeLevel(new Date(profile.value.date_of_birth))
  }
  return null
})

onMounted(() => {
  // Pre-select suggested grade level
  gradeLevel.value = suggestedGradeLevel.value
})

async function handleSubmit() {
  errorMessage.value = null

  if (!gradeLevel.value) {
    errorMessage.value = 'Please select your grade level'
    return
  }

  try {
    await updateProfile({ grade_level: gradeLevel.value })

    // Redirect to student dashboard
    router.push('/student')
  } catch (error: any) {
    errorMessage.value = error.message || 'Failed to update profile. Please try again.'
  }
}

// If not a student or already has grade_level, redirect
onMounted(() => {
  if (userRole.value === 'parent' || userRole.value === 'admin') {
    // Non-students don't need grade level
    if (userRole.value === 'parent') router.push('/parent')
    if (userRole.value === 'admin') router.push('/admin')
  } else if (profile.value?.grade_level) {
    // Already has grade level
    router.push('/student')
  }
})
</script>

<template>
  <div class="flex items-center justify-center min-h-screen bg-gray-50 p-4">
    <Card class="w-full max-w-md">
      <CardHeader>
        <CardTitle class="text-2xl">Welcome! Let's set up your profile</CardTitle>
        <CardDescription>We need a bit more information to get started</CardDescription>
      </CardHeader>

      <form @submit.prevent="handleSubmit">
        <CardContent class="space-y-4">
          <!-- Error Message -->
          <div
            v-if="errorMessage"
            class="p-3 bg-red-50 border border-red-200 rounded text-red-800 text-sm"
          >
            {{ errorMessage }}
          </div>

          <div v-if="userRole === 'student'" class="space-y-4">
            <div class="space-y-2">
              <Label for="gradeLevel">Your Current Grade/Year</Label>
              <Select v-model="gradeLevel" :disabled="loading">
                <SelectTrigger id="gradeLevel">
                  <SelectValue placeholder="Select your grade" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem v-for="level in gradeLevels" :key="level" :value="level">
                    Year {{ level }}
                  </SelectItem>
                </SelectContent>
              </Select>
              <p class="text-sm text-gray-500">
                Based on your age, we suggest: <strong>Year {{ suggestedGradeLevel }}</strong>
              </p>
            </div>
          </div>

          <div v-else class="p-4 bg-blue-50 border border-blue-200 rounded">
            <p class="text-sm text-blue-800">
              Your profile is all set! Click continue to get started.
            </p>
          </div>
        </CardContent>

        <div class="px-6 pb-6">
          <Button type="submit" class="w-full" :disabled="loading">
            {{ loading ? 'Saving...' : 'Complete Setup' }}
          </Button>
        </div>
      </form>
    </Card>
  </div>
</template>
