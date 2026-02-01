<template>
  <div class="view-container">
    <el-card class="page-card">
      <template #header>
        <div class="card-header">
          <el-icon><DataLine /></el-icon>
          <span>Realtime Data</span>
        </div>
      </template>
      
      <div class="realtime-grid">
        <div v-for="device in onlineDevices" :key="device.id" class="device-card">
          <div class="device-header">
            <span class="device-name">{{ device.name }}</span>
            <el-tag type="success" size="small">ONLINE</el-tag>
          </div>
          <div class="device-data">
            <div v-if="device.telemetry" class="telemetry-item" v-for="(value, key) in device.telemetry" :key="key">
              <span class="label">{{ key }}:</span>
              <span class="value">{{ value }}</span>
            </div>
            <div v-else class="no-data">No telemetry data</div>
          </div>
        </div>
      </div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { DataLine } from '@element-plus/icons-vue';
import { useDeviceStore } from '@/stores';

const deviceStore = useDeviceStore();
const onlineDevices = computed(() => deviceStore.onlineDevices);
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

.realtime-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 16px;
}

.device-card {
  background: #f5f7fa;
  border-radius: 8px;
  padding: 16px;
  
  .device-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 12px;
    
    .device-name {
      font-weight: 500;
      color: #303133;
    }
  }
  
  .device-data {
    .telemetry-item {
      display: flex;
      justify-content: space-between;
      padding: 4px 0;
      border-bottom: 1px solid #ebeef5;
      
      .label {
        color: #909399;
        font-size: 13px;
      }
      
      .value {
        color: #303133;
        font-weight: 500;
      }
    }
    
    .no-data {
      color: #909399;
      text-align: center;
      padding: 20px;
    }
  }
}
</style>
