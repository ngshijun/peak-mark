<script setup lang="ts">
import QuestionManager from '@/components/admin/QuestionManager.vue'
import MainLayout from '@/components/layout/MainLayout.vue'
</script>

<template>
  <MainLayout
    breadcrumb-home="/admin"
    breadcrumb-home-label="Admin Dashboard"
    breadcrumb-current="Question Bank"
  >
    <QuestionManager />
  </MainLayout>
</template>
