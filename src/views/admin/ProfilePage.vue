<script setup lang="ts">
import { computed } from 'vue'
import { useAuthStore } from '@/stores/auth.store'
import MainLayout from '@/components/layout/MainLayout.vue'
import AvatarUpload from '@/components/profile/AvatarUpload.vue'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Calendar, User, Mail, MapPin, Clock, Shield } from 'lucide-vue-next'
import { format, differenceInYears } from 'date-fns'

const authStore = useAuthStore()

const userInitials = computed(() => {
  if (!authStore.profile?.full_name) return '??'
  const names = authStore.profile.full_name.split(' ')
  return names
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)
})

const age = computed(() => {
  if (!authStore.profile?.date_of_birth) return null
  return differenceInYears(new Date(), new Date(authStore.profile.date_of_birth))
})

const joinedDate = computed(() => {
  if (!authStore.profile?.created_at) return 'Unknown'
  return format(new Date(authStore.profile.created_at), 'MMMM yyyy')
})

const dateOfBirth = computed(() => {
  if (!authStore.profile?.date_of_birth) return 'Not set'
  return format(new Date(authStore.profile.date_of_birth), 'dd MMM yyyy')
})
</script>

<template>
  <MainLayout>
    <div class="space-y-6">
      <div>
        <h1 class="text-3xl font-bold tracking-tight">My Profile</h1>
        <p class="text-muted-foreground mt-1">View your personal information</p>
      </div>

      <!-- Profile Header Card -->
      <Card>
        <CardContent class="pt-6">
          <div class="flex flex-col items-center text-center space-y-4">
            <AvatarUpload />
            <div>
              <h2 class="text-2xl font-bold">{{ authStore.profile?.full_name }}</h2>
              <p class="text-muted-foreground">{{ authStore.profile?.email }}</p>
            </div>
            <Badge variant="destructive" class="text-sm">
              <Shield class="h-3 w-3 mr-1" />
              Administrator
            </Badge>
          </div>
        </CardContent>
      </Card>

      <!-- Information Grid -->
      <div class="grid gap-6 md:grid-cols-2">
        <!-- Personal Information -->
        <Card>
          <CardHeader>
            <CardTitle>Personal Information</CardTitle>
            <CardDescription>Your basic details</CardDescription>
          </CardHeader>
          <CardContent class="space-y-4">
            <div class="flex items-center gap-3">
              <div class="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                <User class="h-5 w-5 text-primary" />
              </div>
              <div class="flex-1">
                <p class="text-sm font-medium">Full Name</p>
                <p class="text-sm text-muted-foreground">{{ authStore.profile?.full_name }}</p>
              </div>
            </div>

            <div class="flex items-center gap-3">
              <div class="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                <Mail class="h-5 w-5 text-primary" />
              </div>
              <div class="flex-1">
                <p class="text-sm font-medium">Email</p>
                <p class="text-sm text-muted-foreground">{{ authStore.profile?.email }}</p>
              </div>
            </div>

            <div class="flex items-center gap-3">
              <div class="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                <Calendar class="h-5 w-5 text-primary" />
              </div>
              <div class="flex-1">
                <p class="text-sm font-medium">Date of Birth</p>
                <p class="text-sm text-muted-foreground">{{ dateOfBirth }}</p>
              </div>
            </div>

            <div class="flex items-center gap-3">
              <div class="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                <Clock class="h-5 w-5 text-primary" />
              </div>
              <div class="flex-1">
                <p class="text-sm font-medium">Age</p>
                <p class="text-sm text-muted-foreground">{{ age }} years old</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <!-- Account Information -->
        <Card>
          <CardHeader>
            <CardTitle>Account Information</CardTitle>
            <CardDescription>Your account details</CardDescription>
          </CardHeader>
          <CardContent class="space-y-4">
            <div class="flex items-center gap-3">
              <div class="flex h-10 w-10 items-center justify-center rounded-lg bg-destructive/10">
                <Shield class="h-5 w-5 text-destructive" />
              </div>
              <div class="flex-1">
                <p class="text-sm font-medium">Role</p>
                <p class="text-sm text-muted-foreground">Administrator</p>
              </div>
            </div>

            <div class="flex items-center gap-3">
              <div class="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                <MapPin class="h-5 w-5 text-primary" />
              </div>
              <div class="flex-1">
                <p class="text-sm font-medium">Member Since</p>
                <p class="text-sm text-muted-foreground">{{ joinedDate }}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  </MainLayout>
</template>
