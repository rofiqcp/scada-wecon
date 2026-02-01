<template>
  <div class="view-container">
    <el-card class="page-card">
      <template #header>
        <div class="card-header">
          <el-icon><Monitor /></el-icon>
          <span>HMI Display</span>
        </div>
      </template>
      
      <div class="hmi-content">
        <el-empty description="HMI Display - Under Development">
          <el-button type="primary">Design HMI</el-button>
        </el-empty>
      </div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { Monitor } from '@element-plus/icons-vue';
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

.hmi-content {
  min-height: 400px;
  display: flex;
  align-items: center;
  justify-content: center;
}
</style>
