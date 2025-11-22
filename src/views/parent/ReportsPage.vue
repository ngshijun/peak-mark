<script setup lang="ts">
import StudentCardGrid from '@/components/parent/StudentCardGrid.vue'
</script>

<template>
  <div class="space-y-6">
    <div>
      <h1 class="text-3xl font-bold tracking-tight">Progress Reports</h1>
      <p class="text-gray-500 mt-1">View your students' progress and session history</p>
    </div>

    <StudentCardGrid />
  </div>
</template>
