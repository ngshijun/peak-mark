<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import MainLayout from '@/components/layout/MainLayout.vue'
import StudentStatusCalendar from '@/components/parent/StudentStatusCalendar.vue'
import {
  parentStudentLinksService,
  type LinkedStudent,
} from '@/services/parent-student-links.service'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

const linkedStudents = ref<LinkedStudent[]>([])
const selectedStudentId = ref<string | null>(null)
const loading = ref(false)

const selectedStudent = computed(() => {
  if (!selectedStudentId.value) return null
  return linkedStudents.value.find((s) => s.id === selectedStudentId.value)
})

async function loadLinkedStudents() {
  loading.value = true
  try {
    linkedStudents.value = await parentStudentLinksService.getLinkedStudents()

    if (linkedStudents.value.length > 0 && !selectedStudentId.value) {
      selectedStudentId.value = linkedStudents.value[0]?.id || null
    }
  } catch (error) {
    console.error('Failed to load linked students:', error)
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  loadLinkedStudents()
})
</script>

<template>
  <MainLayout>
    <div class="space-y-6">
      <div class="flex items-center justify-between">
        <div>
          <h1 class="text-3xl font-bold tracking-tight">Dashboard</h1>
          <p class="text-gray-500 mt-1">Monitor your children's daily status and well-being</p>
        </div>

        <Select v-if="linkedStudents.length > 1" v-model="selectedStudentId">
          <SelectTrigger class="w-[280px]">
            <SelectValue placeholder="Select a child" />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectItem v-for="student in linkedStudents" :key="student.id" :value="student.id">
                {{ student.full_name }}
              </SelectItem>
            </SelectGroup>
          </SelectContent>
        </Select>
      </div>

      <div v-if="loading" class="text-center py-12 text-gray-500">Loading dashboard...</div>

      <div v-else-if="linkedStudents.length === 0" class="text-center py-12">
        <p class="text-gray-500 mb-4">You don't have any children linked to your account yet.</p>
        <p class="text-sm text-gray-500">
          Navigate to the Children page to invite and link your children.
        </p>
      </div>

      <div v-else-if="selectedStudent" class="grid gap-6 md:grid-cols-2">
        <StudentStatusCalendar
          :student-id="selectedStudent.id"
          :student-name="selectedStudent.full_name"
        />
      </div>
    </div>
  </MainLayout>
</template>
