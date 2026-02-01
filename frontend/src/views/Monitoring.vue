<template>
  <div class="monitoring-page">
    <!-- Page Header -->
    <div class="page-header">
      <div class="header-left">
        <h1>Realtime Monitoring</h1>
        <p class="subtitle">Live data from connected devices</p>
      </div>
      <div class="header-right">
        <el-button @click="refreshData" :loading="loading">
          <el-icon><Refresh /></el-icon>
          Refresh
        </el-button>
        <el-switch v-model="autoRefresh" active-text="Auto" />
      </div>
    </div>

    <!-- Device Cards -->
    <div class="device-cards" v-loading="loading">
      <div 
        v-for="device in liveData.devices" 
        :key="device.id" 
        class="device-card"
        :class="{ 'device-online': device.status === 'ONLINE', 'device-offline': device.status === 'OFFLINE' }"
      >
        <div class="device-header">
          <div class="device-info">
            <el-icon class="device-icon"><Monitor /></el-icon>
            <div>
              <div class="device-name">{{ device.name }}</div>
              <div class="device-id">{{ device.id }}</div>
            </div>
          </div>
          <el-tag :type="device.status === 'ONLINE' ? 'success' : 'danger'" size="small">
            {{ device.status }}
          </el-tag>
        </div>

        <div class="device-tags">
          <div 
            v-for="(tagData, tagName) in device.tags" 
            :key="tagName" 
            class="tag-item"
            :class="{ 'tag-alarm': tagData.quality !== 'GOOD' }"
          >
            <div class="tag-name">{{ formatTagName(tagName) }}</div>
            <div class="tag-value" :class="tagData.quality">
              {{ formatValue(tagData.value) }}
            </div>
          </div>
        </div>

        <div class="device-footer">
          <span class="last-update">
            Last update: {{ formatTime(device.last_seen) }}
          </span>
        </div>
      </div>
    </div>

    <!-- Active Alarms Section -->
    <div class="active-alarms-section" v-if="liveData.activeAlarms?.length > 0">
      <h2>
        <el-icon><Bell /></el-icon>
        Active Alarms ({{ liveData.activeAlarms.length }})
      </h2>
      <div class="alarms-list">
        <div 
          v-for="alarm in liveData.activeAlarms" 
          :key="alarm.id" 
          class="alarm-item"
          :class="`priority-${alarm.priority.toLowerCase()}`"
        >
          <div class="alarm-priority">
            <el-tag :type="getPriorityType(alarm.priority)" size="small" effect="dark">
              {{ alarm.priority }}
            </el-tag>
          </div>
          <div class="alarm-content">
            <div class="alarm-device">{{ alarm.device_name || alarm.device_id }}</div>
            <div class="alarm-message">{{ alarm.message }}</div>
          </div>
          <div class="alarm-time">
            {{ formatTime(alarm.timestamp) }}
          </div>
        </div>
      </div>
    </div>

    <!-- Empty State -->
    <div v-if="!loading && (!liveData.devices || liveData.devices.length === 0)" class="empty-state">
      <el-icon class="empty-icon"><Monitor /></el-icon>
      <h3>No devices connected</h3>
      <p>Start the WECON V-Box simulator or connect a real device</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, watch } from 'vue';
import { ElMessage } from 'element-plus';
import { Refresh, Monitor, Bell } from '@element-plus/icons-vue';
import { dashboardApi } from '@/services/api.service';

interface LiveData {
  devices: any[];
  activeAlarms: any[];
  timestamp: string;
}

const liveData = ref<LiveData>({ devices: [], activeAlarms: [], timestamp: '' });
const loading = ref(false);
const autoRefresh = ref(true);
let refreshInterval: ReturnType<typeof setInterval>;

const getPriorityType = (priority: string) => {
  switch (priority) {
    case 'CRITICAL': return 'danger';
    case 'HIGH': return 'warning';
    case 'MEDIUM': return 'info';
    case 'LOW': return 'success';
    default: return 'info';
  }
};

const formatTagName = (name: string) => {
  // Remove device prefix and underscores
  const parts = name.split('_');
  return parts.slice(1).join(' ').replace(/_/g, ' ');
};

const formatValue = (value: any) => {
  if (value === null || value === undefined) return '-';
  if (typeof value === 'number') {
    return value.toFixed(2);
  }
  return String(value);
};

const formatTime = (dateStr: string) => {
  if (!dateStr) return '-';
  const date = new Date(dateStr);
  return date.toLocaleTimeString();
};

const fetchLiveData = async () => {
  try {
    const response = await dashboardApi.getLive();
    liveData.value = response.data || response;
  } catch (error: any) {
    // Silently handle auth errors - user not logged in
    if (!error.message?.includes('No token') && !error.message?.includes('401')) {
      console.error('Failed to fetch live data:', error);
    }
  }
};

const refreshData = async () => {
  loading.value = true;
  await fetchLiveData();
  loading.value = false;
  ElMessage.success('Data refreshed');
};

const startAutoRefresh = () => {
  refreshInterval = setInterval(fetchLiveData, 3000);
};

const stopAutoRefresh = () => {
  if (refreshInterval) {
    clearInterval(refreshInterval);
  }
};

watch(autoRefresh, (value) => {
  if (value) {
    startAutoRefresh();
  } else {
    stopAutoRefresh();
  }
});

onMounted(() => {
  fetchLiveData();
  if (autoRefresh.value) {
    startAutoRefresh();
  }
});

onUnmounted(() => {
  stopAutoRefresh();
});
</script>

<style scoped lang="scss">
.monitoring-page {
  padding: 20px;
  background: #f5f7fa;
  min-height: 100%;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;

  h1 {
    font-size: 24px;
    font-weight: 600;
    color: #1f2937;
    margin: 0;
  }

  .subtitle {
    color: #6b7280;
    margin: 4px 0 0;
    font-size: 14px;
  }

  .header-right {
    display: flex;
    align-items: center;
    gap: 16px;
  }
}

.device-cards {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(400px, 1fr));
  gap: 20px;
  margin-bottom: 24px;
}

.device-card {
  background: white;
  border-radius: 12px;
  padding: 20px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
  border-left: 4px solid #e5e7eb;

  &.device-online {
    border-left-color: #10b981;
  }

  &.device-offline {
    border-left-color: #ef4444;
  }
}

.device-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 16px;
}

.device-info {
  display: flex;
  align-items: center;
  gap: 12px;

  .device-icon {
    font-size: 24px;
    color: #10c5bd;
  }

  .device-name {
    font-size: 16px;
    font-weight: 600;
    color: #1f2937;
  }

  .device-id {
    font-size: 12px;
    color: #6b7280;
    font-family: monospace;
  }
}

.device-tags {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
  gap: 12px;
  margin-bottom: 16px;
}

.tag-item {
  background: #f9fafb;
  border-radius: 8px;
  padding: 12px;

  &.tag-alarm {
    background: rgba(239, 68, 68, 0.1);
    border: 1px solid rgba(239, 68, 68, 0.2);
  }

  .tag-name {
    font-size: 11px;
    color: #6b7280;
    text-transform: uppercase;
    margin-bottom: 4px;
  }

  .tag-value {
    font-size: 18px;
    font-weight: 600;
    color: #1f2937;
    font-family: 'SF Mono', monospace;

    &.GOOD { color: #10b981; }
    &.ALARM_HIGH { color: #ef4444; }
    &.ALARM_LOW { color: #f59e0b; }
  }
}

.device-footer {
  border-top: 1px solid #e5e7eb;
  padding-top: 12px;

  .last-update {
    font-size: 12px;
    color: #9ca3af;
  }
}

.active-alarms-section {
  background: white;
  border-radius: 12px;
  padding: 20px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);

  h2 {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 18px;
    color: #1f2937;
    margin: 0 0 16px 0;
  }
}

.alarms-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.alarm-item {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 12px;
  border-radius: 8px;
  background: #f9fafb;

  &.priority-critical {
    background: rgba(239, 68, 68, 0.1);
    border-left: 3px solid #ef4444;
  }

  &.priority-high {
    background: rgba(245, 158, 11, 0.1);
    border-left: 3px solid #f59e0b;
  }

  .alarm-content {
    flex: 1;

    .alarm-device {
      font-weight: 600;
      color: #1f2937;
    }

    .alarm-message {
      font-size: 13px;
      color: #6b7280;
    }
  }

  .alarm-time {
    font-size: 12px;
    color: #9ca3af;
  }
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px 20px;
  text-align: center;

  .empty-icon {
    font-size: 64px;
    color: #d1d5db;
    margin-bottom: 16px;
  }

  h3 {
    color: #6b7280;
    margin: 0 0 8px 0;
  }

  p {
    color: #9ca3af;
    margin: 0;
  }
}
</style>
