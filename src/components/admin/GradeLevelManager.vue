<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { gradeLevelService } from '@/services/grade-level.service'
import type { GradeLevel } from '@/types/domain.types'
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

const gradeLevels = ref<GradeLevel[]>([])
const loading = ref(false)
const dialogOpen = ref(false)
const editingId = ref<string | null>(null)

const formData = ref({
  name: '',
  display_order: 1,
})

async function loadGradeLevels() {
  loading.value = true
  try {
    gradeLevels.value = await gradeLevelService.getAll()
  } catch (error) {
    console.error('Failed to load grade levels:', error)
  } finally {
    loading.value = false
  }
}

function openCreateDialog() {
  editingId.value = null
  formData.value = {
    name: '',
    display_order: (gradeLevels.value.length || 0) + 1,
  }
  dialogOpen.value = true
}

function openEditDialog(gradeLevel: GradeLevel) {
  editingId.value = gradeLevel.id
  formData.value = {
    name: gradeLevel.name,
    display_order: gradeLevel.display_order,
  }
  dialogOpen.value = true
}

async function handleSubmit() {
  try {
    if (editingId.value) {
      await gradeLevelService.update(editingId.value, formData.value)
    } else {
      await gradeLevelService.create(formData.value)
    }
    dialogOpen.value = false
    await loadGradeLevels()
  } catch (error) {
    console.error('Failed to save grade level:', error)
  }
}

async function handleDelete(id: string) {
  if (
    !confirm(
      'Are you sure you want to delete this grade level? This will also delete all associated subjects and topics.',
    )
  ) {
    return
  }

  try {
    await gradeLevelService.delete(id)
    await loadGradeLevels()
  } catch (error) {
    console.error('Failed to delete grade level:', error)
  }
}

onMounted(() => {
  loadGradeLevels()
})
</script>

<template>
  <Card>
    <CardHeader>
      <div class="flex items-center justify-between">
        <div>
          <CardTitle>Grade Levels</CardTitle>
          <CardDescription>Manage grade/year levels (e.g., Year 1-6)</CardDescription>
        </div>
        <Dialog v-model:open="dialogOpen">
          <DialogTrigger as-child>
            <Button @click="openCreateDialog">Add Grade Level</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{{ editingId ? 'Edit' : 'Create' }} Grade Level</DialogTitle>
              <DialogDescription>
                {{ editingId ? 'Update' : 'Add a new' }} grade level for the curriculum
              </DialogDescription>
            </DialogHeader>
            <form @submit.prevent="handleSubmit">
              <div class="space-y-4">
                <div class="space-y-2">
                  <Label for="name">Name</Label>
                  <Input id="name" v-model="formData.name" placeholder="e.g., Year 1" required />
                </div>
                <div class="space-y-2">
                  <Label for="display_order">Display Order</Label>
                  <Input
                    id="display_order"
                    v-model.number="formData.display_order"
                    type="number"
                    min="1"
                    required
                  />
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
    </CardHeader>
    <CardContent>
      <div v-if="loading" class="text-center py-8 text-gray-500">Loading...</div>
      <div v-else-if="gradeLevels.length === 0" class="text-center py-8 text-gray-500">
        No grade levels yet. Click "Add Grade Level" to create one.
      </div>
      <Table v-else>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Display Order</TableHead>
            <TableHead class="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow v-for="gradeLevel in gradeLevels" :key="gradeLevel.id">
            <TableCell class="font-medium">{{ gradeLevel.name }}</TableCell>
            <TableCell>{{ gradeLevel.display_order }}</TableCell>
            <TableCell class="text-right space-x-2">
              <Button size="sm" variant="outline" @click="openEditDialog(gradeLevel)">
                Edit
              </Button>
              <Button size="sm" variant="destructive" @click="handleDelete(gradeLevel.id)">
                Delete
              </Button>
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </CardContent>
  </Card>
</template>
