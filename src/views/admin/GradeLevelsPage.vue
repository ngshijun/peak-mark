<script setup lang="ts">
import GradeLevelManager from '@/components/admin/GradeLevelManager.vue'
import MainLayout from '@/components/layout/MainLayout.vue'
</script>

<template>
  <MainLayout
    breadcrumb-home="/admin"
    breadcrumb-home-label="Admin Dashboard"
    breadcrumb-current="Grade Levels"
  >
    <GradeLevelManager />
  </MainLayout>
</template>
