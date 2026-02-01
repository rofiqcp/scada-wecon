<template>
  <div class="view-container">
    <el-card class="page-card">
      <template #header>
        <div class="card-header">
          <el-icon><Clock /></el-icon>
          <span>Alarm History</span>
        </div>
      </template>
      
      <div class="alarm-history-content">
        <el-empty description="Alarm History - Under Development">
          <el-button type="primary">Query History</el-button>
        </el-empty>
      </div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { Clock } from '@element-plus/icons-vue';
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

.alarm-history-content {
  min-height: 400px;
  display: flex;
  align-items: center;
  justify-content: center;
}
</style>
