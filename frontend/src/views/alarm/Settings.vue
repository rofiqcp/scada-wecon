<template>
  <div class="view-container">
    <el-card class="page-card">
      <template #header>
        <div class="card-header">
          <el-icon><Setting /></el-icon>
          <span>Alarm Settings</span>
        </div>
      </template>
      
      <div class="alarm-settings-content">
        <el-empty description="Alarm Configuration - Under Development">
          <el-button type="primary">Configure Alarms</el-button>
        </el-empty>
      </div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { Setting } from '@element-plus/icons-vue';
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

.alarm-settings-content {
  min-height: 400px;
  display: flex;
  align-items: center;
  justify-content: center;
}
</style>
