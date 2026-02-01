<template>
  <div class="view-container">
    <el-card class="page-card">
      <template #header>
        <div class="card-header">
          <el-icon><DataAnalysis /></el-icon>
          <span>History Data</span>
        </div>
      </template>
      
      <div class="history-content">
        <el-empty description="History Data Query - Under Development">
          <el-button type="primary">Query History</el-button>
        </el-empty>
      </div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { DataAnalysis } from '@element-plus/icons-vue';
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

.history-content {
  min-height: 400px;
  display: flex;
  align-items: center;
  justify-content: center;
}
</style>
