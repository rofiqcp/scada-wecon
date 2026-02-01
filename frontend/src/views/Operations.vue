<template>
  <div class="operations-page">
    <!-- Page Header -->
    <div class="page-header">
      <div class="header-left">
        <h1>Operations & Maintenance</h1>
        <p class="subtitle">System operations and maintenance logs</p>
      </div>
      <div class="header-right">
        <el-button @click="showLogDialog = true">
          <el-icon><Document /></el-icon>
          Add Log Entry
        </el-button>
        <el-button type="primary" @click="exportLogs">
          <el-icon><Download /></el-icon>
          Export
        </el-button>
      </div>
    </div>

    <!-- Quick Stats -->
    <div class="stats-row">
      <div class="stat-card">
        <div class="stat-icon" style="background: linear-gradient(135deg, #3b82f6, #6366f1);">
          <el-icon><Clock /></el-icon>
        </div>
        <div class="stat-content">
          <div class="stat-value">{{ totalRuntime }}</div>
          <div class="stat-label">System Runtime</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background: linear-gradient(135deg, #10b981, #34d399);">
          <el-icon><Check /></el-icon>
        </div>
        <div class="stat-content">
          <div class="stat-value">{{ completedTasks }}</div>
          <div class="stat-label">Completed Tasks</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background: linear-gradient(135deg, #f59e0b, #fbbf24);">
          <el-icon><Tools /></el-icon>
        </div>
        <div class="stat-content">
          <div class="stat-value">{{ pendingMaintenance }}</div>
          <div class="stat-label">Pending Maintenance</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background: linear-gradient(135deg, #ef4444, #f87171);">
          <el-icon><Warning /></el-icon>
        </div>
        <div class="stat-content">
          <div class="stat-value">{{ incidents }}</div>
          <div class="stat-label">Incidents (7d)</div>
        </div>
      </div>
    </div>

    <!-- Main Content Grid -->
    <div class="content-grid">
      <!-- Recent Operations -->
      <div class="operations-section">
        <div class="section-header">
          <h2>Recent Operations</h2>
          <el-radio-group v-model="operationFilter" size="small">
            <el-radio-button label="all">All</el-radio-button>
            <el-radio-button label="command">Commands</el-radio-button>
            <el-radio-button label="maintenance">Maintenance</el-radio-button>
            <el-radio-button label="alarm">Alarms</el-radio-button>
          </el-radio-group>
        </div>

        <div class="operations-timeline">
          <div 
            v-for="op in filteredOperations" 
            :key="op.id" 
            class="operation-item"
            :class="op.type"
          >
            <div class="op-icon">
              <el-icon>
                <component :is="getOpIcon(op.type)" />
              </el-icon>
            </div>
            <div class="op-content">
              <div class="op-title">{{ op.title }}</div>
              <div class="op-description">{{ op.description }}</div>
              <div class="op-meta">
                <span class="op-user">
                  <el-icon><User /></el-icon>
                  {{ op.user }}
                </span>
                <span class="op-device" v-if="op.device">
                  <el-icon><Monitor /></el-icon>
                  {{ op.device }}
                </span>
                <span class="op-time">{{ formatTime(op.timestamp) }}</span>
              </div>
            </div>
            <div class="op-status">
              <el-tag :type="getStatusType(op.status)" size="small">
                {{ op.status }}
              </el-tag>
            </div>
          </div>
        </div>
      </div>

      <!-- Scheduled Maintenance -->
      <div class="maintenance-section">
        <div class="section-header">
          <h2>Scheduled Maintenance</h2>
          <el-button text type="primary" @click="showScheduleDialog = true">
            <el-icon><Plus /></el-icon>
            Schedule
          </el-button>
        </div>

        <div class="maintenance-list">
          <div 
            v-for="task in maintenanceTasks" 
            :key="task.id" 
            class="maintenance-item"
          >
            <div class="task-priority" :class="task.priority"></div>
            <div class="task-content">
              <div class="task-title">{{ task.title }}</div>
              <div class="task-device">{{ task.device }}</div>
              <div class="task-schedule">
                <el-icon><Calendar /></el-icon>
                {{ formatDate(task.scheduledDate) }}
              </div>
            </div>
            <div class="task-actions">
              <el-button size="small" @click="completeTask(task)">
                Complete
              </el-button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- System Logs Table -->
    <div class="logs-section">
      <div class="section-header">
        <h2>System Logs</h2>
        <div class="log-filters">
          <el-date-picker
            v-model="logDateRange"
            type="daterange"
            range-separator="-"
            start-placeholder="Start"
            end-placeholder="End"
            size="small"
          />
          <el-select v-model="logLevel" placeholder="Log Level" size="small" clearable>
            <el-option label="Info" value="info" />
            <el-option label="Warning" value="warning" />
            <el-option label="Error" value="error" />
            <el-option label="Debug" value="debug" />
          </el-select>
        </div>
      </div>

      <el-table :data="systemLogs" style="width: 100%" max-height="400">
        <el-table-column prop="timestamp" label="Time" width="180">
          <template #default="{ row }">
            <span class="log-time">{{ formatDateTime(row.timestamp) }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="level" label="Level" width="100">
          <template #default="{ row }">
            <el-tag :type="getLogLevelType(row.level)" size="small">
              {{ row.level.toUpperCase() }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="source" label="Source" width="150" />
        <el-table-column prop="message" label="Message" min-width="300" />
        <el-table-column prop="user" label="User" width="120" />
      </el-table>
    </div>

    <!-- Add Log Dialog -->
    <el-dialog v-model="showLogDialog" title="Add Operation Log" width="500px">
      <el-form :model="logForm" label-width="100px">
        <el-form-item label="Type">
          <el-select v-model="logForm.type" placeholder="Select type">
            <el-option label="Command" value="command" />
            <el-option label="Maintenance" value="maintenance" />
            <el-option label="Configuration" value="config" />
            <el-option label="Note" value="note" />
          </el-select>
        </el-form-item>
        <el-form-item label="Title">
          <el-input v-model="logForm.title" placeholder="Brief title" />
        </el-form-item>
        <el-form-item label="Description">
          <el-input 
            v-model="logForm.description" 
            type="textarea" 
            :rows="3"
            placeholder="Detailed description" 
          />
        </el-form-item>
        <el-form-item label="Device">
          <el-select v-model="logForm.device" placeholder="Select device" clearable>
            <el-option label="VBOX-PUMP-001" value="VBOX-PUMP-001" />
            <el-option label="VBOX-TANK-001" value="VBOX-TANK-001" />
            <el-option label="VBOX-MOTOR-001" value="VBOX-MOTOR-001" />
            <el-option label="VBOX-COMP-001" value="VBOX-COMP-001" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showLogDialog = false">Cancel</el-button>
        <el-button type="primary" @click="addLog">Save Log</el-button>
      </template>
    </el-dialog>

    <!-- Schedule Maintenance Dialog -->
    <el-dialog v-model="showScheduleDialog" title="Schedule Maintenance" width="500px">
      <el-form :model="scheduleForm" label-width="100px">
        <el-form-item label="Task">
          <el-input v-model="scheduleForm.title" placeholder="Maintenance task" />
        </el-form-item>
        <el-form-item label="Device">
          <el-select v-model="scheduleForm.device" placeholder="Select device">
            <el-option label="VBOX-PUMP-001" value="VBOX-PUMP-001" />
            <el-option label="VBOX-TANK-001" value="VBOX-TANK-001" />
            <el-option label="VBOX-MOTOR-001" value="VBOX-MOTOR-001" />
            <el-option label="VBOX-COMP-001" value="VBOX-COMP-001" />
          </el-select>
        </el-form-item>
        <el-form-item label="Date">
          <el-date-picker v-model="scheduleForm.date" type="datetime" placeholder="Select date" />
        </el-form-item>
        <el-form-item label="Priority">
          <el-radio-group v-model="scheduleForm.priority">
            <el-radio label="high">High</el-radio>
            <el-radio label="medium">Medium</el-radio>
            <el-radio label="low">Low</el-radio>
          </el-radio-group>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showScheduleDialog = false">Cancel</el-button>
        <el-button type="primary" @click="scheduleMaintenance">Schedule</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, reactive } from 'vue';
import { ElMessage } from 'element-plus';
import { 
  Document, Download, Clock, Check, Tools, Warning, User, Monitor, 
  Plus, Calendar, Setting, Bell 
} from '@element-plus/icons-vue';

const operationFilter = ref('all');
const logDateRange = ref<[Date, Date] | null>(null);
const logLevel = ref('');
const showLogDialog = ref(false);
const showScheduleDialog = ref(false);

// Stats
const totalRuntime = ref('127d 14h');
const completedTasks = ref(48);
const pendingMaintenance = ref(3);
const incidents = ref(2);

const logForm = reactive({
  type: 'note',
  title: '',
  description: '',
  device: ''
});

const scheduleForm = reactive({
  title: '',
  device: '',
  date: null as Date | null,
  priority: 'medium'
});

const operations = ref([
  {
    id: 1,
    type: 'command',
    title: 'Pump Start Command',
    description: 'Started pump unit VBOX-PUMP-001 via remote command',
    user: 'admin',
    device: 'VBOX-PUMP-001',
    timestamp: new Date().toISOString(),
    status: 'success'
  },
  {
    id: 2,
    type: 'maintenance',
    title: 'Sensor Calibration',
    description: 'Calibrated pressure sensor on tank monitoring system',
    user: 'operator1',
    device: 'VBOX-TANK-001',
    timestamp: new Date(Date.now() - 3600000).toISOString(),
    status: 'completed'
  },
  {
    id: 3,
    type: 'alarm',
    title: 'High Temperature Alarm',
    description: 'Motor temperature exceeded threshold, acknowledged by operator',
    user: 'operator1',
    device: 'VBOX-MOTOR-001',
    timestamp: new Date(Date.now() - 7200000).toISOString(),
    status: 'acknowledged'
  },
  {
    id: 4,
    type: 'command',
    title: 'Configuration Update',
    description: 'Updated alarm thresholds for compressor monitoring',
    user: 'admin',
    device: 'VBOX-COMP-001',
    timestamp: new Date(Date.now() - 14400000).toISOString(),
    status: 'success'
  },
  {
    id: 5,
    type: 'maintenance',
    title: 'Firmware Update',
    description: 'Updated V-Box firmware to version 2.3.1',
    user: 'admin',
    device: 'VBOX-PUMP-001',
    timestamp: new Date(Date.now() - 86400000).toISOString(),
    status: 'completed'
  }
]);

const maintenanceTasks = ref([
  {
    id: 1,
    title: 'Replace pressure sensor',
    device: 'VBOX-TANK-001',
    scheduledDate: new Date(Date.now() + 86400000).toISOString(),
    priority: 'high'
  },
  {
    id: 2,
    title: 'Quarterly inspection',
    device: 'VBOX-PUMP-001',
    scheduledDate: new Date(Date.now() + 259200000).toISOString(),
    priority: 'medium'
  },
  {
    id: 3,
    title: 'Calibrate flow meter',
    device: 'VBOX-MOTOR-001',
    scheduledDate: new Date(Date.now() + 604800000).toISOString(),
    priority: 'low'
  }
]);

const systemLogs = ref([
  { timestamp: new Date().toISOString(), level: 'info', source: 'MQTT Broker', message: 'Device VBOX-PUMP-001 connected', user: 'system' },
  { timestamp: new Date(Date.now() - 60000).toISOString(), level: 'info', source: 'API', message: 'User admin logged in', user: 'admin' },
  { timestamp: new Date(Date.now() - 120000).toISOString(), level: 'warning', source: 'Telemetry', message: 'Tag value near threshold: pump_pressure', user: 'system' },
  { timestamp: new Date(Date.now() - 300000).toISOString(), level: 'error', source: 'MQTT Broker', message: 'Device VBOX-MOTOR-001 disconnected unexpectedly', user: 'system' },
  { timestamp: new Date(Date.now() - 600000).toISOString(), level: 'info', source: 'Database', message: 'Telemetry data archived successfully', user: 'system' },
  { timestamp: new Date(Date.now() - 900000).toISOString(), level: 'debug', source: 'API', message: 'Dashboard data refreshed', user: 'system' }
]);

const filteredOperations = computed(() => {
  if (operationFilter.value === 'all') return operations.value;
  return operations.value.filter(op => op.type === operationFilter.value);
});

const getOpIcon = (type: string) => {
  const icons: Record<string, any> = {
    command: Setting,
    maintenance: Tools,
    alarm: Bell,
    config: Document
  };
  return icons[type] || Document;
};

const getStatusType = (status: string) => {
  switch (status) {
    case 'success': case 'completed': return 'success';
    case 'pending': return 'warning';
    case 'failed': return 'danger';
    case 'acknowledged': return 'info';
    default: return 'info';
  }
};

const getLogLevelType = (level: string) => {
  switch (level) {
    case 'error': return 'danger';
    case 'warning': return 'warning';
    case 'info': return 'primary';
    case 'debug': return 'info';
    default: return 'info';
  }
};

const formatTime = (dateStr: string) => {
  const date = new Date(dateStr);
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  
  if (diff < 60000) return 'Just now';
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
  return date.toLocaleDateString();
};

const formatDate = (dateStr: string) => {
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

const formatDateTime = (dateStr: string) => {
  return new Date(dateStr).toLocaleString();
};

const exportLogs = () => {
  ElMessage.success('Logs exported to CSV');
};

const addLog = () => {
  if (!logForm.title) {
    ElMessage.error('Title is required');
    return;
  }
  operations.value.unshift({
    id: Date.now(),
    type: logForm.type,
    title: logForm.title,
    description: logForm.description,
    user: 'admin',
    device: logForm.device,
    timestamp: new Date().toISOString(),
    status: 'completed'
  });
  showLogDialog.value = false;
  logForm.title = '';
  logForm.description = '';
  logForm.device = '';
  ElMessage.success('Log entry added');
};

const scheduleMaintenance = () => {
  if (!scheduleForm.title || !scheduleForm.device || !scheduleForm.date) {
    ElMessage.error('All fields are required');
    return;
  }
  maintenanceTasks.value.push({
    id: Date.now(),
    title: scheduleForm.title,
    device: scheduleForm.device,
    scheduledDate: (scheduleForm.date as Date).toISOString(),
    priority: scheduleForm.priority
  });
  showScheduleDialog.value = false;
  scheduleForm.title = '';
  scheduleForm.device = '';
  scheduleForm.date = null;
  ElMessage.success('Maintenance scheduled');
};

const completeTask = (task: any) => {
  maintenanceTasks.value = maintenanceTasks.value.filter(t => t.id !== task.id);
  completedTasks.value++;
  pendingMaintenance.value--;
  ElMessage.success('Task marked as complete');
};
</script>

<style scoped lang="scss">
.operations-page {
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
    gap: 12px;
  }
}

.stats-row {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
  margin-bottom: 24px;
}

.stat-card {
  display: flex;
  align-items: center;
  gap: 16px;
  background: white;
  border-radius: 12px;
  padding: 20px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);

  .stat-icon {
    width: 56px;
    height: 56px;
    border-radius: 14px;
    display: flex;
    align-items: center;
    justify-content: center;
    color: white;
    font-size: 28px;
  }

  .stat-value {
    font-size: 28px;
    font-weight: 700;
    color: #1f2937;
  }

  .stat-label {
    font-size: 13px;
    color: #6b7280;
  }
}

.content-grid {
  display: grid;
  grid-template-columns: 2fr 1fr;
  gap: 20px;
  margin-bottom: 24px;
}

.operations-section,
.maintenance-section,
.logs-section {
  background: white;
  border-radius: 12px;
  padding: 20px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;

  h2 {
    font-size: 16px;
    font-weight: 600;
    color: #1f2937;
    margin: 0;
  }

  .log-filters {
    display: flex;
    gap: 12px;
  }
}

.operations-timeline {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.operation-item {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 16px;
  background: #f9fafb;
  border-radius: 10px;
  border-left: 3px solid #e5e7eb;

  &.command { border-left-color: #3b82f6; }
  &.maintenance { border-left-color: #10b981; }
  &.alarm { border-left-color: #ef4444; }

  .op-icon {
    width: 36px;
    height: 36px;
    border-radius: 8px;
    background: white;
    display: flex;
    align-items: center;
    justify-content: center;
    color: #6b7280;
    flex-shrink: 0;
  }

  .op-content {
    flex: 1;

    .op-title {
      font-weight: 600;
      color: #1f2937;
      margin-bottom: 4px;
    }

    .op-description {
      font-size: 13px;
      color: #6b7280;
      margin-bottom: 8px;
    }

    .op-meta {
      display: flex;
      gap: 16px;
      font-size: 12px;
      color: #9ca3af;

      span {
        display: flex;
        align-items: center;
        gap: 4px;
      }
    }
  }
}

.maintenance-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.maintenance-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  background: #f9fafb;
  border-radius: 8px;

  .task-priority {
    width: 4px;
    height: 40px;
    border-radius: 2px;

    &.high { background: #ef4444; }
    &.medium { background: #f59e0b; }
    &.low { background: #10b981; }
  }

  .task-content {
    flex: 1;

    .task-title {
      font-weight: 500;
      color: #1f2937;
    }

    .task-device {
      font-size: 12px;
      color: #6b7280;
    }

    .task-schedule {
      display: flex;
      align-items: center;
      gap: 4px;
      font-size: 12px;
      color: #9ca3af;
      margin-top: 4px;
    }
  }
}

.log-time {
  font-family: 'SF Mono', monospace;
  font-size: 12px;
  color: #6b7280;
}
</style>
