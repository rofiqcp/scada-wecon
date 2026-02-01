<template>
  <div class="view-container">
    <el-card class="page-card">
      <template #header>
        <div class="card-header">
          <el-icon><Document /></el-icon>
          <span>Reports</span>
        </div>
      </template>
      
      <div class="reports-content">
        <el-empty description="Report Generation - Under Development">
          <el-button type="primary">Generate Report</el-button>
        </el-empty>
      </div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { Document } from '@element-plus/icons-vue';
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

.reports-content {
  min-height: 400px;
  display: flex;
  align-items: center;
  justify-content: center;
}
</style>
