<template>
  <div class="view-container">
    <el-card class="page-card">
      <template #header>
        <div class="card-header">
          <el-icon><Tickets /></el-icon>
          <span>System Logs</span>
        </div>
      </template>
      
      <div class="logs-content">
        <el-empty description="System Logs - Under Development">
          <el-button type="primary">View Logs</el-button>
        </el-empty>
      </div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { Tickets } from '@element-plus/icons-vue';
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

.logs-content {
  min-height: 400px;
  display: flex;
  align-items: center;
  justify-content: center;
}
</style>
