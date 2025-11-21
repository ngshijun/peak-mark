<script setup lang="ts">
import MainLayout from '@/components/layout/MainLayout.vue'
import QuestionStatistics from '@/components/admin/QuestionStatistics.vue'
</script>

<template>
  <MainLayout
    breadcrumb-home="/admin"
    breadcrumb-home-label="Admin Dashboard"
    breadcrumb-current="Question Statistics"
  >
    <QuestionStatistics />
  </MainLayout>
</template>
