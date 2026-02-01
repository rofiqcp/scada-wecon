<template>
  <div class="view-container">
    <el-card class="page-card">
      <template #header>
        <div class="card-header">
          <el-icon><Odometer /></el-icon>
          <span>SCADA Dashboard</span>
        </div>
      </template>
      
      <div class="dashboard-content">
        <el-empty description="SCADA Dashboard - Under Development">
          <el-button type="primary">Configure Dashboard</el-button>
        </el-empty>
      </div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { Odometer } from '@element-plus/icons-vue';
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

.dashboard-content {
  min-height: 400px;
  display: flex;
  align-items: center;
  justify-content: center;
}
</style>
