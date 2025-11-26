<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { feedbackService } from '@/services/feedback.service'
import { useToast } from '@/composables/useToast'
import MainLayout from '@/components/layout/MainLayout.vue'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { format } from 'date-fns'
import { Search, MessageSquare, AlertCircle } from 'lucide-vue-next'

const toast = useToast()
const loading = ref(true)
const feedbackList = ref<any[]>([])
const searchQuery = ref('')
const selectedFeedback = ref<any>(null)
const showDetailDialog = ref(false)

const filteredFeedback = computed(() => {
  if (!searchQuery.value) return feedbackList.value

  const query = searchQuery.value.toLowerCase()
  return feedbackList.value.filter((feedback) => {
    const questionText = feedback.questions?.question_text?.toLowerCase() || ''
    const topicName = feedback.questions?.topics?.name?.toLowerCase() || ''
    const subjectName = feedback.questions?.topics?.subjects?.name?.toLowerCase() || ''
    const comments = feedback.comments?.toLowerCase() || ''

    return (
      questionText.includes(query) ||
      topicName.includes(query) ||
      subjectName.includes(query) ||
      comments.includes(query)
    )
  })
})

const issueCategories = computed(() => (feedback: any) => {
  const categories = []
  if (feedback.issue_question_text) categories.push('Question Text')
  if (feedback.issue_question_graphic) categories.push('Question Graphic')
  if (feedback.issue_answer_options) categories.push('Answer Options')
  if (feedback.issue_incorrect_answer) categories.push('Incorrect Answer')
  if (feedback.issue_explanation_text) categories.push('Explanation Text')
  if (feedback.issue_other) categories.push('Other')
  return categories
})

async function loadFeedback() {
  try {
    loading.value = true
    feedbackList.value = await feedbackService.getAllFeedback()
  } catch (error) {
    console.error('Failed to load feedback:', error)
    toast.error('Failed to load feedback. Please try again.')
  } finally {
    loading.value = false
  }
}

function viewDetails(feedback: any) {
  selectedFeedback.value = feedback
  showDetailDialog.value = true
}

function formatDate(dateString: string) {
  return format(new Date(dateString), 'MMM dd, yyyy HH:mm')
}

onMounted(() => {
  loadFeedback()
})
</script>

<template>
  <MainLayout>
    <div class="space-y-6">
      <div>
        <h1 class="text-3xl font-bold">Question Feedback</h1>
        <p class="text-muted-foreground">View and manage student feedback on questions</p>
      </div>

      <Card>
        <CardHeader>
          <div class="flex items-center justify-between">
            <div>
              <CardTitle>All Feedback</CardTitle>
              <CardDescription>
                {{ filteredFeedback.length }} feedback
                {{ filteredFeedback.length === 1 ? 'submission' : 'submissions' }}
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div class="space-y-4">
            <!-- Search -->
            <div class="flex items-center gap-2">
              <Search class="h-4 w-4 text-muted-foreground" />
              <Input
                v-model="searchQuery"
                placeholder="Search by question, topic, or comments..."
                class="max-w-md"
              />
            </div>

            <!-- Loading State -->
            <div v-if="loading" class="text-center py-12 text-muted-foreground">
              Loading feedback...
            </div>

            <!-- Empty State -->
            <div
              v-else-if="feedbackList.length === 0"
              class="text-center py-12 text-muted-foreground"
            >
              <MessageSquare class="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No feedback submissions yet</p>
            </div>

            <!-- No Results -->
            <div
              v-else-if="filteredFeedback.length === 0"
              class="text-center py-12 text-muted-foreground"
            >
              <Search class="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No feedback found matching your search</p>
            </div>

            <!-- Feedback Table -->
            <div v-else class="border rounded-md">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Question</TableHead>
                    <TableHead>Topic</TableHead>
                    <TableHead>Issues</TableHead>
                    <TableHead>Comments</TableHead>
                    <TableHead class="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <TableRow
                    v-for="feedback in filteredFeedback"
                    :key="feedback.id"
                    class="cursor-pointer hover:bg-muted/50"
                    @click="viewDetails(feedback)"
                  >
                    <TableCell class="font-medium">
                      {{ formatDate(feedback.created_at) }}
                    </TableCell>
                    <TableCell class="max-w-xs">
                      <div class="truncate" :title="feedback.questions?.question_text">
                        {{ feedback.questions?.question_text }}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div class="flex flex-col text-sm">
                        <span>{{ feedback.questions?.topics?.name }}</span>
                        <span class="text-xs text-muted-foreground">
                          {{ feedback.questions?.topics?.subjects?.name }} -
                          {{ feedback.questions?.topics?.subjects?.grade_levels?.name }}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div class="flex flex-wrap gap-1">
                        <Badge
                          v-for="category in issueCategories(feedback)"
                          :key="category"
                          variant="secondary"
                          class="text-xs"
                        >
                          {{ category }}
                        </Badge>
                      </div>
                    </TableCell>
                    <TableCell class="max-w-xs">
                      <div v-if="feedback.comments" class="truncate text-sm text-muted-foreground">
                        {{ feedback.comments }}
                      </div>
                      <span v-else class="text-xs text-muted-foreground italic">No comments</span>
                    </TableCell>
                    <TableCell class="text-right">
                      <button
                        class="text-sm text-primary hover:underline"
                        @click.stop="viewDetails(feedback)"
                      >
                        View Details
                      </button>
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </div>
          </div>
        </CardContent>
      </Card>

      <!-- Detail Dialog -->
      <Dialog v-model:open="showDetailDialog">
        <DialogContent class="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle class="flex items-center gap-2">
              <AlertCircle class="h-5 w-5 text-orange-500" />
              Feedback Details
            </DialogTitle>
            <DialogDescription>
              Submitted on {{ selectedFeedback ? formatDate(selectedFeedback.created_at) : '' }}
            </DialogDescription>
          </DialogHeader>

          <div v-if="selectedFeedback" class="space-y-6">
            <!-- Question Info -->
            <div class="space-y-2">
              <Label class="text-sm font-semibold">Question</Label>
              <div class="p-4 bg-muted rounded-lg space-y-2">
                <div class="text-sm">{{ selectedFeedback.questions?.question_text }}</div>
                <div class="flex items-center gap-2 text-xs text-muted-foreground">
                  <Badge variant="outline">{{ selectedFeedback.questions?.type }}</Badge>
                  <span>•</span>
                  <span>{{ selectedFeedback.questions?.topics?.name }}</span>
                  <span>•</span>
                  <span>{{ selectedFeedback.questions?.topics?.subjects?.name }}</span>
                  <span>•</span>
                  <span>{{
                    selectedFeedback.questions?.topics?.subjects?.grade_levels?.name
                  }}</span>
                </div>
              </div>
            </div>

            <!-- Issue Categories -->
            <div class="space-y-2">
              <Label class="text-sm font-semibold">Reported Issues</Label>
              <div class="flex flex-wrap gap-2">
                <Badge
                  v-for="category in issueCategories(selectedFeedback)"
                  :key="category"
                  variant="destructive"
                  class="text-sm"
                >
                  {{ category }}
                </Badge>
              </div>
            </div>

            <!-- Comments -->
            <div v-if="selectedFeedback.comments" class="space-y-2">
              <Label class="text-sm font-semibold">Additional Comments</Label>
              <div class="p-4 bg-muted rounded-lg">
                <p class="text-sm whitespace-pre-wrap">{{ selectedFeedback.comments }}</p>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  </MainLayout>
</template>
