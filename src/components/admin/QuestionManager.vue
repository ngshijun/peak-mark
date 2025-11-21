<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { supabase } from '@/lib/supabase.ts'
import { questionService } from '@/services/question.service'
import { topicService } from '@/services/topic.service'
import { subjectService } from '@/services/subject.service'
import { gradeLevelService } from '@/services/grade-level.service'
import { storageService } from '@/services/storage.service'
import type { Question, Topic, Subject, GradeLevel } from '@/types/domain.types'
import { QuestionType } from '@/types/enums'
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
import { Textarea } from '@/components/ui/textarea'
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

const questions = ref<any[]>([])
const topics = ref<Topic[]>([])
const subjects = ref<Subject[]>([])
const gradeLevels = ref<GradeLevel[]>([])
const loading = ref(false)
const dialogOpen = ref(false)
const editingId = ref<string | null>(null)

const selectedGradeLevelFilter = ref<string | null>(null)
const selectedSubjectFilter = ref<string | null>(null)
const selectedTopicFilter = ref<string | null>(null)

const formData = ref({
  grade_level_id: '',
  subject_id: '',
  topic_id: '',
  question_type: QuestionType.MULTIPLE_CHOICE,
  question_text: '',
  correct_answer: '',
  options: ['', '', '', ''] as string[],
  explanation: '',
  image_url: '',
})

const selectedImage = ref<File | null>(null)
const imagePreview = ref<string | null>(null)

const formFilteredSubjects = computed(() => {
  if (!formData.value.grade_level_id) return []
  return subjects.value.filter((s) => s.grade_level_id === formData.value.grade_level_id)
})

const formFilteredTopics = computed(() => {
  if (!formData.value.subject_id) return []
  return topics.value.filter((t) => t.subject_id === formData.value.subject_id)
})

const filteredSubjects = computed(() => {
  if (!selectedGradeLevelFilter.value) return subjects.value
  return subjects.value.filter((s) => s.grade_level_id === selectedGradeLevelFilter.value)
})

const filteredTopics = computed(() => {
  if (selectedSubjectFilter.value) {
    return topics.value.filter((t) => t.subject_id === selectedSubjectFilter.value)
  }
  if (selectedGradeLevelFilter.value) {
    const subjectIds = filteredSubjects.value.map((s) => s.id)
    return topics.value.filter((t) => subjectIds.includes(t.subject_id))
  }
  return topics.value
})

const filteredQuestions = computed(() => {
  let result = questions.value

  if (selectedTopicFilter.value) {
    result = result.filter((q) => q.topic_id === selectedTopicFilter.value)
  } else if (selectedSubjectFilter.value) {
    const topicIds = filteredTopics.value.map((t) => t.id)
    result = result.filter((q) => topicIds.includes(q.topic_id))
  } else if (selectedGradeLevelFilter.value) {
    const topicIds = filteredTopics.value.map((t) => t.id)
    result = result.filter((q) => topicIds.includes(q.topic_id))
  }

  return result
})

async function loadQuestions() {
  loading.value = true
  try {
    questions.value = await questionService.getWithDetails()
  } catch (error) {
    console.error('Failed to load questions:', error)
  } finally {
    loading.value = false
  }
}

async function loadTopics() {
  try {
    topics.value = await topicService.getAll()
  } catch (error) {
    console.error('Failed to load topics:', error)
  }
}

async function loadSubjects() {
  try {
    subjects.value = await subjectService.getAll()
  } catch (error) {
    console.error('Failed to load subjects:', error)
  }
}

async function loadGradeLevels() {
  try {
    gradeLevels.value = await gradeLevelService.getAll()
  } catch (error) {
    console.error('Failed to load grade levels:', error)
  }
}

function getTopicDetails(question: any) {
  return {
    topic: question.topics?.name || 'Unknown',
    subject: question.topics?.subjects?.name || 'Unknown',
    gradeLevel: question.topics?.subjects?.grade_levels?.name || 'Unknown',
  }
}

function openCreateDialog() {
  editingId.value = null
  formData.value = {
    grade_level_id: gradeLevels.value[0]?.id || '',
    subject_id: '',
    topic_id: '',
    question_type: QuestionType.MULTIPLE_CHOICE,
    question_text: '',
    correct_answer: '',
    options: ['', '', '', ''],
    explanation: '',
    image_url: '',
  }
  selectedImage.value = null
  imagePreview.value = null
  dialogOpen.value = true
}

function openEditDialog(question: any) {
  editingId.value = question.id
  const topic = topics.value.find((t) => t.id === question.topic_id)
  const subject = topic ? subjects.value.find((s) => s.id === topic.subject_id) : null

  formData.value = {
    grade_level_id: subject?.grade_level_id || '',
    subject_id: topic?.subject_id || '',
    topic_id: question.topic_id,
    question_type: question.type,
    question_text: question.question_text,
    correct_answer: question.correct_answer,
    options: question.options ? [...question.options] : ['', '', '', ''],
    explanation: question.explanation || '',
    image_url: question.image_url || '',
  }
  selectedImage.value = null
  imagePreview.value = question.image_url || null
  dialogOpen.value = true
}

function handleImageSelect(event: Event) {
  const target = event.target as HTMLInputElement
  const file = target.files?.[0]

  if (file) {
    selectedImage.value = file
    // Create preview URL
    const reader = new FileReader()
    reader.onload = (e) => {
      imagePreview.value = e.target?.result as string
    }
    reader.readAsDataURL(file)
  }
}

function removeImage() {
  selectedImage.value = null
  imagePreview.value = null
  formData.value.image_url = ''
}

async function handleSubmit() {
  try {
    loading.value = true
    // Get current user ID
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) {
      throw new Error('User not authenticated')
    }

    const payload: any = {
      topic_id: formData.value.topic_id,
      type: formData.value.question_type,
      question_text: formData.value.question_text,
      correct_answer: formData.value.correct_answer,
      explanation: formData.value.explanation || null,
      created_by: user.id,
    }

    if (formData.value.question_type === QuestionType.MULTIPLE_CHOICE) {
      payload.options = formData.value.options.filter((opt) => opt.trim() !== '')
    } else {
      payload.options = null
    }

    // Handle image upload
    if (selectedImage.value) {
      // If editing, use existing question ID, otherwise create question first to get ID
      let questionId = editingId.value

      if (!questionId) {
        // Create question first to get the ID for image upload
        const created = await questionService.create(payload)
        questionId = created.id
      }

      // Upload image
      const imageUrl = await storageService.uploadQuestionImage(
        selectedImage.value,
        questionId as string,
      )
      payload.image_url = imageUrl

      // Update question with image URL if we created it above
      if (!editingId.value) {
        await questionService.update(questionId as string, { image_url: imageUrl })
      }
    } else if (formData.value.image_url) {
      // Keep existing image URL
      payload.image_url = formData.value.image_url
    } else {
      payload.image_url = null
    }

    if (editingId.value) {
      await questionService.update(editingId.value, payload)
    } else if (selectedImage.value) {
      // Already created above with image
    } else {
      await questionService.create(payload)
    }

    dialogOpen.value = false
    await loadQuestions()
  } catch (error) {
    console.error('Failed to save question:', error)
    alert('Failed to save question. Please try again.')
  } finally {
    loading.value = false
  }
}

async function handleDelete(id: string) {
  if (!confirm('Are you sure you want to delete this question?')) {
    return
  }

  try {
    await questionService.delete(id)
    await loadQuestions()
  } catch (error) {
    console.error('Failed to delete question:', error)
  }
}

function handleGradeLevelChange() {
  selectedSubjectFilter.value = null
  selectedTopicFilter.value = null
}

function handleSubjectChange() {
  selectedTopicFilter.value = null
}

onMounted(() => {
  loadGradeLevels()
  loadSubjects()
  loadTopics()
  loadQuestions()
})
</script>

<template>
  <Card>
    <CardHeader>
      <div class="flex items-center justify-between">
        <div>
          <CardTitle>Question Bank</CardTitle>
          <CardDescription>Create and manage practice questions</CardDescription>
        </div>
        <div class="flex gap-2">
          <Select v-model="selectedGradeLevelFilter" @update:model-value="handleGradeLevelChange">
            <SelectTrigger class="w-[130px]">
              <SelectValue placeholder="Grade" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem :value="null">All Grades</SelectItem>
              <SelectItem v-for="gl in gradeLevels" :key="gl.id" :value="gl.id">
                {{ gl.name }}
              </SelectItem>
            </SelectContent>
          </Select>
          <Select v-model="selectedSubjectFilter" @update:model-value="handleSubjectChange">
            <SelectTrigger class="w-[130px]">
              <SelectValue placeholder="Subject" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem :value="null">All Subjects</SelectItem>
              <SelectItem v-for="subject in filteredSubjects" :key="subject.id" :value="subject.id">
                {{ subject.name }}
              </SelectItem>
            </SelectContent>
          </Select>
          <Select v-model="selectedTopicFilter">
            <SelectTrigger class="w-[130px]">
              <SelectValue placeholder="Topic" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem :value="null">All Topics</SelectItem>
              <SelectItem v-for="topic in filteredTopics" :key="topic.id" :value="topic.id">
                {{ topic.name }}
              </SelectItem>
            </SelectContent>
          </Select>
          <Dialog v-model:open="dialogOpen">
            <DialogTrigger as-child>
              <Button @click="openCreateDialog">Add Question</Button>
            </DialogTrigger>
            <DialogContent class="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>{{ editingId ? 'Edit' : 'Create' }} Question</DialogTitle>
                <DialogDescription>
                  {{ editingId ? 'Update' : 'Add a new' }} practice question
                </DialogDescription>
              </DialogHeader>
              <form @submit.prevent="handleSubmit">
                <div class="space-y-4">
                  <div class="flex gap-4">
                    <div class="space-y-2 flex-1">
                      <Label for="grade_level">Grade Level</Label>
                      <Select v-model="formData.grade_level_id" required>
                        <SelectTrigger id="grade_level" class="w-full">
                          <SelectValue placeholder="Select grade level" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem v-for="gl in gradeLevels" :key="gl.id" :value="gl.id">
                            {{ gl.name }}
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div class="space-y-2 flex-1">
                      <Label for="subject">Subject</Label>
                      <Select
                        v-model="formData.subject_id"
                        required
                        :disabled="!formData.grade_level_id"
                      >
                        <SelectTrigger id="subject" class="w-full">
                          <SelectValue placeholder="Select subject" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem
                            v-for="subject in formFilteredSubjects"
                            :key="subject.id"
                            :value="subject.id"
                          >
                            {{ subject.name }}
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div class="space-y-2 flex-1">
                      <Label for="topic">Topic</Label>
                      <Select v-model="formData.topic_id" required :disabled="!formData.subject_id">
                        <SelectTrigger id="topic" class="w-full">
                          <SelectValue placeholder="Select topic" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem
                            v-for="topic in formFilteredTopics"
                            :key="topic.id"
                            :value="topic.id"
                          >
                            {{ topic.name }}
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div class="space-y-2">
                    <Label for="question_type">Question Type</Label>
                    <Select v-model="formData.question_type" required>
                      <SelectTrigger id="question_type">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem :value="QuestionType.MULTIPLE_CHOICE"
                          >Multiple Choice</SelectItem
                        >
                        <SelectItem :value="QuestionType.FILL_IN_BLANK"
                          >Fill in the Blank</SelectItem
                        >
                      </SelectContent>
                    </Select>
                  </div>

                  <div class="space-y-2">
                    <Label for="question_text">Question Text</Label>
                    <Textarea
                      id="question_text"
                      v-model="formData.question_text"
                      placeholder="Enter the question..."
                      rows="3"
                      required
                    />
                  </div>

                  <!-- Image Upload Section -->
                  <div class="space-y-2">
                    <Label for="question_image">Question Image (Optional)</Label>
                    <div class="space-y-2">
                      <Input
                        id="question_image"
                        type="file"
                        accept="image/*"
                        @change="handleImageSelect"
                      />
                      <div v-if="imagePreview" class="relative">
                        <img
                          :src="imagePreview"
                          alt="Preview"
                          class="max-w-full h-auto rounded-lg border border-gray-200"
                        />
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          class="absolute top-2 right-2"
                          @click="removeImage"
                        >
                          Remove Image
                        </Button>
                      </div>
                    </div>
                  </div>

                  <div
                    v-if="formData.question_type === QuestionType.MULTIPLE_CHOICE"
                    class="space-y-2"
                  >
                    <Label>Answer Options</Label>
                    <div class="space-y-2">
                      <Input
                        v-for="(option, index) in formData.options"
                        :key="index"
                        v-model="formData.options[index]"
                        :placeholder="`Option ${index + 1}`"
                        required
                      />
                    </div>
                  </div>

                  <div class="space-y-2">
                    <Label for="correct_answer">Correct Answer</Label>
                    <Input
                      id="correct_answer"
                      v-model="formData.correct_answer"
                      :placeholder="
                        formData.question_type === QuestionType.MULTIPLE_CHOICE
                          ? 'Enter exact option text'
                          : 'Enter correct answer'
                      "
                      required
                    />
                    <p
                      v-if="formData.question_type === QuestionType.MULTIPLE_CHOICE"
                      class="text-xs text-gray-500"
                    >
                      Must match one of the options above exactly
                    </p>
                  </div>

                  <div class="space-y-2">
                    <Label for="explanation">Explanation (Optional)</Label>
                    <Textarea
                      id="explanation"
                      v-model="formData.explanation"
                      placeholder="Explain why this is the correct answer..."
                      rows="3"
                    />
                    <p class="text-xs text-gray-500">
                      This will be shown to students after they answer
                    </p>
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
      <div v-else-if="filteredQuestions.length === 0" class="text-center py-8 text-gray-500">
        {{
          selectedTopicFilter || selectedSubjectFilter || selectedGradeLevelFilter
            ? 'No questions for this filter.'
            : 'No questions yet. Click "Add Question" to create one.'
        }}
      </div>
      <Table v-else>
        <TableHeader>
          <TableRow>
            <TableHead class="w-[40%]">Question</TableHead>
            <TableHead>Type</TableHead>
            <TableHead>Topic</TableHead>
            <TableHead>Subject</TableHead>
            <TableHead>Grade</TableHead>
            <TableHead class="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow v-for="question in filteredQuestions" :key="question.id">
            <TableCell class="font-medium">
              <div class="max-w-md truncate" :title="question.question_text">
                {{ question.question_text }}
              </div>
            </TableCell>
            <TableCell>
              <Badge
                :variant="question.type === QuestionType.MULTIPLE_CHOICE ? 'default' : 'secondary'"
              >
                {{ question.type === QuestionType.MULTIPLE_CHOICE ? 'MC' : 'Fill' }}
              </Badge>
            </TableCell>
            <TableCell>{{ getTopicDetails(question).topic }}</TableCell>
            <TableCell>{{ getTopicDetails(question).subject }}</TableCell>
            <TableCell>
              <Badge variant="outline">{{ getTopicDetails(question).gradeLevel }}</Badge>
            </TableCell>
            <TableCell class="text-right space-x-2">
              <Button size="sm" variant="outline" @click="openEditDialog(question)"> Edit </Button>
              <Button size="sm" variant="destructive" @click="handleDelete(question.id)">
                Delete
              </Button>
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </CardContent>
  </Card>
</template>
