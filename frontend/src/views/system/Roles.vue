<template>
  <div class="view-container">
    <el-card class="page-card">
      <template #header>
        <div class="card-header">
          <el-icon><Key /></el-icon>
          <span>Role Management</span>
        </div>
      </template>
      
      <div class="roles-content">
        <el-empty description="Role Management - Under Development">
          <el-button type="primary">Add Role</el-button>
        </el-empty>
      </div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { Key } from '@element-plus/icons-vue';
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

.roles-content {
  min-height: 400px;
  display: flex;
  align-items: center;
  justify-content: center;
}
</style>
