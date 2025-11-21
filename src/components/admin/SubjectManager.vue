<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { subjectService } from '@/services/subject.service'
import { gradeLevelService } from '@/services/grade-level.service'
import type { Subject, GradeLevel } from '@/types/domain.types'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'

const subjects = ref<Subject[]>([])
const gradeLevels = ref<GradeLevel[]>([])
const loading = ref(false)
const dialogOpen = ref(false)
const editingId = ref<string | null>(null)
const selectedGradeLevelFilter = ref<string | null>(null)

const formData = ref({
  name: '',
  grade_level_id: '',
  icon: null as string | null,
})

const filteredSubjects = computed(() => {
  if (!selectedGradeLevelFilter.value) {
    return subjects.value
  }
  return subjects.value.filter((s) => s.grade_level_id === selectedGradeLevelFilter.value)
})

async function loadSubjects() {
  loading.value = true
  try {
    subjects.value = await subjectService.getAll()
  } catch (error) {
    console.error('Failed to load subjects:', error)
  } finally {
    loading.value = false
  }
}

async function loadGradeLevels() {
  try {
    gradeLevels.value = await gradeLevelService.getAll()
  } catch (error) {
    console.error('Failed to load grade levels:', error)
  }
}

function getGradeLevelName(gradeLevelId: string): string {
  return gradeLevels.value.find((gl) => gl.id === gradeLevelId)?.name || 'Unknown'
}

function openCreateDialog() {
  editingId.value = null
  formData.value = {
    name: '',
    grade_level_id: gradeLevels.value[0]?.id || '',
    icon: null,
  }
  dialogOpen.value = true
}

function openEditDialog(subject: Subject) {
  editingId.value = subject.id
  formData.value = {
    name: subject.name,
    grade_level_id: subject.grade_level_id,
    icon: subject.icon,
  }
  dialogOpen.value = true
}

async function handleSubmit() {
  try {
    if (editingId.value) {
      await subjectService.update(editingId.value, formData.value)
    } else {
      await subjectService.create(formData.value)
    }
    dialogOpen.value = false
    await loadSubjects()
  } catch (error) {
    console.error('Failed to save subject:', error)
  }
}

async function handleDelete(id: string) {
  if (
    !confirm(
      'Are you sure you want to delete this subject? This will also delete all associated topics.',
    )
  ) {
    return
  }

  try {
    await subjectService.delete(id)
    await loadSubjects()
  } catch (error) {
    console.error('Failed to delete subject:', error)
  }
}

onMounted(() => {
  loadGradeLevels()
  loadSubjects()
})
</script>

<template>
  <Card>
    <CardHeader>
      <div class="flex items-center justify-between">
        <div>
          <CardTitle>Subjects</CardTitle>
          <CardDescription>Manage subjects within grade levels</CardDescription>
        </div>
        <div class="flex gap-2">
          <Select v-model="selectedGradeLevelFilter">
            <SelectTrigger class="w-[200px]">
              <SelectValue placeholder="Filter by grade level" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem :value="null">All Grade Levels</SelectItem>
              <SelectItem v-for="gl in gradeLevels" :key="gl.id" :value="gl.id">
                {{ gl.name }}
              </SelectItem>
            </SelectContent>
          </Select>
          <Dialog v-model:open="dialogOpen">
            <DialogTrigger as-child>
              <Button @click="openCreateDialog">Add Subject</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{{ editingId ? 'Edit' : 'Create' }} Subject</DialogTitle>
                <DialogDescription>
                  {{ editingId ? 'Update' : 'Add a new' }} subject for a grade level
                </DialogDescription>
              </DialogHeader>
              <form @submit.prevent="handleSubmit">
                <div class="space-y-4">
                  <div class="space-y-2">
                    <Label for="name">Subject Name</Label>
                    <Input
                      id="name"
                      v-model="formData.name"
                      placeholder="e.g., Mathematics"
                      required
                    />
                  </div>
                  <div class="space-y-2">
                    <Label for="grade_level">Grade Level</Label>
                    <Select v-model="formData.grade_level_id" required>
                      <SelectTrigger id="grade_level">
                        <SelectValue placeholder="Select grade level" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem v-for="gl in gradeLevels" :key="gl.id" :value="gl.id">
                          {{ gl.name }}
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <DialogFooter class="mt-6">
                  <Button type="button" variant="outline" @click="dialogOpen = false">
                    Cancel
                  </Button>
                  <Button type="submit">
                    {{ editingId ? 'Update' : 'Create' }}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>
    </CardHeader>
    <CardContent>
      <div v-if="loading" class="text-center py-8 text-gray-500">Loading...</div>
      <div v-else-if="filteredSubjects.length === 0" class="text-center py-8 text-gray-500">
        {{
          selectedGradeLevelFilter
            ? 'No subjects for this grade level.'
            : 'No subjects yet. Click "Add Subject" to create one.'
        }}
      </div>
      <Table v-else>
        <TableHeader>
          <TableRow>
            <TableHead>Subject Name</TableHead>
            <TableHead>Grade Level</TableHead>
            <TableHead class="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow v-for="subject in filteredSubjects" :key="subject.id">
            <TableCell class="font-medium">{{ subject.name }}</TableCell>
            <TableCell>
              <Badge variant="outline">{{ getGradeLevelName(subject.grade_level_id) }}</Badge>
            </TableCell>
            <TableCell class="text-right space-x-2">
              <Button size="sm" variant="outline" @click="openEditDialog(subject)"> Edit </Button>
              <Button size="sm" variant="destructive" @click="handleDelete(subject.id)">
                Delete
              </Button>
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </CardContent>
  </Card>
</template>
