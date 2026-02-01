<template>
  <div class="alarms-page">
    <!-- Page Header -->
    <div class="page-header">
      <div class="header-left">
        <h1>Alarm Management</h1>
        <p class="subtitle">Monitor and manage system alarms</p>
      </div>
      <div class="header-right">
        <el-button @click="acknowledgeAll" :disabled="activeAlarms.length === 0">
          <el-icon><Check /></el-icon>
          Acknowledge All
        </el-button>
        <el-button @click="refreshAlarms">
          <el-icon><Refresh /></el-icon>
          Refresh
        </el-button>
      </div>
    </div>

    <!-- Statistics Cards -->
    <div class="stats-cards">
      <div class="stat-card active">
        <div class="stat-icon">
          <el-icon><Bell /></el-icon>
        </div>
        <div class="stat-info">
          <div class="stat-value">{{ stats.active }}</div>
          <div class="stat-label">Active Alarms</div>
        </div>
      </div>
      <div class="stat-card critical">
        <div class="stat-icon">
          <el-icon><Warning /></el-icon>
        </div>
        <div class="stat-info">
          <div class="stat-value">{{ stats.critical }}</div>
          <div class="stat-label">Critical</div>
        </div>
      </div>
      <div class="stat-card high">
        <div class="stat-icon">
          <el-icon><CirclePlus /></el-icon>
        </div>
        <div class="stat-info">
          <div class="stat-value">{{ stats.high }}</div>
          <div class="stat-label">High Priority</div>
        </div>
      </div>
      <div class="stat-card acknowledged">
        <div class="stat-icon">
          <el-icon><Check /></el-icon>
        </div>
        <div class="stat-info">
          <div class="stat-value">{{ stats.acknowledged }}</div>
          <div class="stat-label">Acknowledged</div>
        </div>
      </div>
    </div>

    <!-- Filters -->
    <div class="filters-section">
      <el-input
        v-model="searchQuery"
        placeholder="Search alarms..."
        prefix-icon="Search"
        clearable
        class="search-input"
      />
      <el-select v-model="statusFilter" placeholder="Status" clearable class="status-filter">
        <el-option label="All" value="" />
        <el-option label="Active" value="ACTIVE" />
        <el-option label="Acknowledged" value="ACKNOWLEDGED" />
        <el-option label="Resolved" value="RESOLVED" />
      </el-select>
      <el-select v-model="priorityFilter" placeholder="Priority" clearable class="priority-filter">
        <el-option label="All Priorities" value="" />
        <el-option label="Critical" value="CRITICAL" />
        <el-option label="High" value="HIGH" />
        <el-option label="Medium" value="MEDIUM" />
        <el-option label="Low" value="LOW" />
      </el-select>
    </div>

    <!-- Alarms Table -->
    <div class="alarms-table-wrapper">
      <el-table
        :data="filteredAlarms"
        stripe
        highlight-current-row
        v-loading="loading"
        class="alarms-table"
        :row-class-name="getRowClass"
      >
        <el-table-column type="index" label="#" width="60" />
        <el-table-column prop="priority" label="Priority" width="100">
          <template #default="{ row }">
            <el-tag :type="getPriorityType(row.priority)" size="small" effect="dark">
              {{ row.priority }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="device_name" label="Device" width="150" />
        <el-table-column prop="tag_name" label="Tag" width="180" />
        <el-table-column prop="message" label="Message" min-width="250" />
        <el-table-column prop="value" label="Value" width="100">
          <template #default="{ row }">
            <span class="alarm-value">{{ row.value?.toFixed(2) || '-' }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="status" label="Status" width="120">
          <template #default="{ row }">
            <el-tag :type="getStatusType(row.status)" size="small">
              {{ row.status }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="timestamp" label="Time" width="180">
          <template #default="{ row }">
            {{ formatDate(row.timestamp) }}
          </template>
        </el-table-column>
        <el-table-column label="Actions" width="150" fixed="right">
          <template #default="{ row }">
            <el-button-group size="small">
              <el-button 
                v-if="row.status === 'ACTIVE'"
                @click="acknowledgeAlarm(row)" 
                type="primary" 
                text
              >
                <el-icon><Check /></el-icon>
              </el-button>
              <el-button 
                v-if="row.status !== 'RESOLVED'"
                @click="resolveAlarm(row)" 
                type="success" 
                text
              >
                <el-icon><CircleCheck /></el-icon>
              </el-button>
              <el-button @click="deleteAlarm(row)" type="danger" text>
                <el-icon><Delete /></el-icon>
              </el-button>
            </el-button-group>
          </template>
        </el-table-column>
      </el-table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { 
  Check, Refresh, Bell, Warning, CirclePlus, CircleCheck, Delete 
} from '@element-plus/icons-vue';
import { alarmsApi } from '@/services/api.service';

interface Alarm {
  id: string;
  device_id: string;
  device_name: string;
  tag_name: string;
  alarm_type: string;
  priority: string;
  status: string;
  message: string;
  value: number;
  threshold: number;
  timestamp: string;
}

const alarms = ref<Alarm[]>([]);
const loading = ref(false);
const searchQuery = ref('');
const statusFilter = ref('');
const priorityFilter = ref('');
let refreshInterval: ReturnType<typeof setInterval>;

const activeAlarms = computed(() => alarms.value.filter(a => a.status === 'ACTIVE'));

const stats = computed(() => ({
  active: alarms.value.filter(a => a.status === 'ACTIVE').length,
  critical: alarms.value.filter(a => a.priority === 'CRITICAL' && a.status === 'ACTIVE').length,
  high: alarms.value.filter(a => a.priority === 'HIGH' && a.status === 'ACTIVE').length,
  acknowledged: alarms.value.filter(a => a.status === 'ACKNOWLEDGED').length,
}));

const filteredAlarms = computed(() => {
  return alarms.value.filter(alarm => {
    const matchesSearch = !searchQuery.value || 
      alarm.message?.toLowerCase().includes(searchQuery.value.toLowerCase()) ||
      alarm.device_name?.toLowerCase().includes(searchQuery.value.toLowerCase()) ||
      alarm.tag_name?.toLowerCase().includes(searchQuery.value.toLowerCase());
    const matchesStatus = !statusFilter.value || alarm.status === statusFilter.value;
    const matchesPriority = !priorityFilter.value || alarm.priority === priorityFilter.value;
    return matchesSearch && matchesStatus && matchesPriority;
  });
});

const getPriorityType = (priority: string) => {
  switch (priority) {
    case 'CRITICAL': return 'danger';
    case 'HIGH': return 'warning';
    case 'MEDIUM': return 'info';
    case 'LOW': return 'success';
    default: return 'info';
  }
};

const getStatusType = (status: string) => {
  switch (status) {
    case 'ACTIVE': return 'danger';
    case 'ACKNOWLEDGED': return 'warning';
    case 'RESOLVED': return 'success';
    default: return 'info';
  }
};

const getRowClass = ({ row }: { row: Alarm }) => {
  if (row.status === 'ACTIVE') {
    if (row.priority === 'CRITICAL') return 'critical-row';
    if (row.priority === 'HIGH') return 'high-row';
  }
  return '';
};

const formatDate = (dateStr: string) => {
  if (!dateStr) return '-';
  const date = new Date(dateStr);
  return date.toLocaleString();
};

const fetchAlarms = async () => {
  loading.value = true;
  try {
    const response = await alarmsApi.getAll({ limit: 100 });
    alarms.value = response.alarms || [];
  } catch (error) {
    console.error('Failed to fetch alarms:', error);
  } finally {
    loading.value = false;
  }
};

const refreshAlarms = () => {
  fetchAlarms();
  ElMessage.success('Alarm list refreshed');
};

const acknowledgeAlarm = async (alarm: Alarm) => {
  try {
    await alarmsApi.acknowledge(alarm.id);
    ElMessage.success('Alarm acknowledged');
    fetchAlarms();
  } catch (error) {
    ElMessage.error('Failed to acknowledge alarm');
  }
};

const resolveAlarm = async (alarm: Alarm) => {
  try {
    await alarmsApi.resolve(alarm.id);
    ElMessage.success('Alarm resolved');
    fetchAlarms();
  } catch (error) {
    ElMessage.error('Failed to resolve alarm');
  }
};

const acknowledgeAll = async () => {
  try {
    await ElMessageBox.confirm(
      'Are you sure you want to acknowledge all active alarms?',
      'Acknowledge All',
      { type: 'warning' }
    );
    
    await alarmsApi.acknowledgeAll();
    ElMessage.success('All alarms acknowledged');
    fetchAlarms();
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('Failed to acknowledge alarms');
    }
  }
};

const deleteAlarm = async (alarm: Alarm) => {
  try {
    await ElMessageBox.confirm(
      'Are you sure you want to delete this alarm?',
      'Delete Alarm',
      { type: 'warning' }
    );
    
    await alarmsApi.delete(alarm.id);
    ElMessage.success('Alarm deleted');
    fetchAlarms();
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('Failed to delete alarm');
    }
  }
};

onMounted(() => {
  fetchAlarms();
  // Auto-refresh every 10 seconds
  refreshInterval = setInterval(fetchAlarms, 10000);
});

onUnmounted(() => {
  if (refreshInterval) {
    clearInterval(refreshInterval);
  }
});
</script>

<style scoped lang="scss">
.alarms-page {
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
}

.stats-cards {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
  margin-bottom: 24px;

  .stat-card {
    background: white;
    border-radius: 12px;
    padding: 20px;
    display: flex;
    align-items: center;
    gap: 16px;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);

    .stat-icon {
      width: 48px;
      height: 48px;
      border-radius: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 24px;
    }

    &.active .stat-icon {
      background: rgba(239, 68, 68, 0.1);
      color: #ef4444;
    }

    &.critical .stat-icon {
      background: rgba(185, 28, 28, 0.1);
      color: #b91c1c;
    }

    &.high .stat-icon {
      background: rgba(245, 158, 11, 0.1);
      color: #f59e0b;
    }

    &.acknowledged .stat-icon {
      background: rgba(16, 185, 129, 0.1);
      color: #10b981;
    }

    .stat-value {
      font-size: 28px;
      font-weight: 600;
      color: #1f2937;
    }

    .stat-label {
      color: #6b7280;
      font-size: 14px;
    }
  }
}

.filters-section {
  display: flex;
  gap: 12px;
  margin-bottom: 16px;

  .search-input {
    width: 300px;
  }

  .status-filter,
  .priority-filter {
    width: 150px;
  }
}

.alarms-table-wrapper {
  background: white;
  border-radius: 12px;
  padding: 16px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.alarm-value {
  font-family: monospace;
  font-weight: 600;
}

:deep(.critical-row) {
  background-color: rgba(239, 68, 68, 0.1) !important;
}

:deep(.high-row) {
  background-color: rgba(245, 158, 11, 0.1) !important;
}

@media (max-width: 1200px) {
  .stats-cards {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 768px) {
  .stats-cards {
    grid-template-columns: 1fr;
  }

  .filters-section {
    flex-direction: column;

    .search-input,
    .status-filter,
    .priority-filter {
      width: 100%;
    }
  }
}
</style>
