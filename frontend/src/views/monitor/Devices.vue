<template>
  <div class="view-container">
    <el-card class="page-card">
      <template #header>
        <div class="card-header">
          <el-icon><Monitor /></el-icon>
          <span>Device List</span>
        </div>
      </template>
      
      <el-table :data="devices" style="width: 100%" stripe>
        <el-table-column prop="name" label="Device Name" width="180" />
        <el-table-column prop="type" label="Type" width="120" />
        <el-table-column prop="area" label="Area" width="120" />
        <el-table-column label="Status" width="100">
          <template #default="{ row }">
            <el-tag :type="row.status === 'ONLINE' ? 'success' : row.status === 'OFFLINE' ? 'info' : 'danger'" size="small">
              {{ row.status }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="lastSeen" label="Last Seen" />
        <el-table-column label="Actions" width="150">
          <template #default>
            <el-button type="primary" link size="small">View</el-button>
            <el-button type="primary" link size="small">Config</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { Monitor } from '@element-plus/icons-vue';
import { useDeviceStore } from '@/stores';

const deviceStore = useDeviceStore();
const devices = computed(() => 
  Array.from(deviceStore.devices.values()).map(d => ({
    ...d,
    lastSeen: d.lastSeen ? new Date(d.lastSeen).toLocaleString() : '-',
  }))
);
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
</style>
