<template>
  <div class="view-container">
    <el-card class="page-card">
      <template #header>
        <div class="card-header">
          <el-icon><Download /></el-icon>
          <span>Data Export</span>
        </div>
      </template>
      
      <div class="export-content">
        <el-empty description="Data Export - Under Development">
          <el-button type="primary">Export Data</el-button>
        </el-empty>
      </div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { Download } from '@element-plus/icons-vue';
</script>

<style scoped lang="scss">
.view-container {
  padding: 20px;
}

.page-card {
  .card-header {
    display: flex;
    align-items: center;
    gap: 8px;
    font-weight: 500;
  }
}

.export-content {
  min-height: 400px;
  display: flex;
  align-items: center;
  justify-content: center;
}
</style>
