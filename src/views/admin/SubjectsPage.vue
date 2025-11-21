<script setup lang="ts">
import SubjectManager from '@/components/admin/SubjectManager.vue'
import MainLayout from '@/components/layout/MainLayout.vue'
</script>

<template>
  <MainLayout
    breadcrumb-home="/admin"
    breadcrumb-home-label="Admin Dashboard"
    breadcrumb-current="Subjects"
  >
    <SubjectManager />
  </MainLayout>
</template>
