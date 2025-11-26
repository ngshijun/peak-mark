<script setup lang="ts">
import { ref, computed } from 'vue'
import { useAuthStore } from '@/stores/auth.store'
import { storageService } from '@/services/storage.service'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Camera, Loader2 } from 'lucide-vue-next'
import { useToast } from '@/composables/useToast'

const authStore = useAuthStore()
const toast = useToast()
const fileInput = ref<HTMLInputElement | null>(null)
const uploading = ref(false)

const userInitials = computed(() => {
  if (!authStore.profile?.full_name) return '??'
  const names = authStore.profile.full_name.split(' ')
  return names.map((n) => n[0]).join('').toUpperCase().slice(0, 2)
})

function handleClick() {
  fileInput.value?.click()
}

async function handleFileChange(event: Event) {
  const target = event.target as HTMLInputElement
  const file = target.files?.[0]

  if (!file) return

  // Validate file type
  if (!file.type.startsWith('image/')) {
    toast.error('Please select an image file')
    return
  }

  // Validate file size (max 2MB)
  if (file.size > 2 * 1024 * 1024) {
    toast.error('Image size should be less than 2MB')
    return
  }

  try {
    uploading.value = true

    if (!authStore.user?.id) {
      throw new Error('User not authenticated')
    }

    // Upload avatar
    const avatarUrl = await storageService.updateAvatar(
      file,
      authStore.user.id,
      authStore.profile?.avatar_url || undefined
    )

    // Update profile with new avatar URL
    await authStore.updateProfile({ avatar_url: avatarUrl })

    toast.success('Avatar updated successfully')
  } catch (error) {
    console.error('Failed to upload avatar:', error)
    toast.error('Failed to upload avatar. Please try again.')
  } finally {
    uploading.value = false
    // Reset the file input
    if (target) target.value = ''
  }
}
</script>

<template>
  <div class="relative inline-block">
    <Avatar class="h-24 w-24">
      <AvatarImage :src="authStore.profile?.avatar_url || ''" />
      <AvatarFallback class="text-2xl">{{ userInitials }}</AvatarFallback>
    </Avatar>

    <Button
      size="icon"
      variant="secondary"
      class="absolute bottom-0 right-0 h-8 w-8 rounded-full shadow-md"
      :disabled="uploading"
      @click="handleClick"
    >
      <Loader2 v-if="uploading" class="h-4 w-4 animate-spin" />
      <Camera v-else class="h-4 w-4" />
    </Button>

    <input
      ref="fileInput"
      type="file"
      accept="image/*"
      class="hidden"
      @change="handleFileChange"
    />
  </div>
</template>
