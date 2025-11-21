<script setup lang="ts">
import TopicManager from '@/components/admin/TopicManager.vue'
import MainLayout from '@/components/layout/MainLayout.vue'
</script>

<template>
  <MainLayout
    breadcrumb-home="/admin"
    breadcrumb-home-label="Admin Dashboard"
    breadcrumb-current="Topics"
  >
    <TopicManager />
  </MainLayout>
</template>
