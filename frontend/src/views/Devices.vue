<template>
  <div class="devices-page">
    <!-- Page Header -->
    <div class="page-header">
      <div class="header-left">
        <h1>Device Management</h1>
        <p class="subtitle">Manage and monitor all connected devices</p>
      </div>
      <div class="header-right">
        <el-button type="primary" @click="showAddDialog = true">
          <el-icon><Plus /></el-icon>
          Add Device
        </el-button>
        <el-button @click="refreshDevices">
          <el-icon><Refresh /></el-icon>
          Refresh
        </el-button>
      </div>
    </div>

    <!-- Statistics Cards -->
    <div class="stats-cards">
      <div class="stat-card total">
        <div class="stat-icon">
          <el-icon><Monitor /></el-icon>
        </div>
        <div class="stat-info">
          <div class="stat-value">{{ stats.total }}</div>
          <div class="stat-label">Total Devices</div>
        </div>
      </div>
      <div class="stat-card online">
        <div class="stat-icon">
          <el-icon><CircleCheck /></el-icon>
        </div>
        <div class="stat-info">
          <div class="stat-value">{{ stats.online }}</div>
          <div class="stat-label">Online</div>
        </div>
      </div>
      <div class="stat-card offline">
        <div class="stat-icon">
          <el-icon><CircleClose /></el-icon>
        </div>
        <div class="stat-info">
          <div class="stat-value">{{ stats.offline }}</div>
          <div class="stat-label">Offline</div>
        </div>
      </div>
      <div class="stat-card warning">
        <div class="stat-icon">
          <el-icon><Warning /></el-icon>
        </div>
        <div class="stat-info">
          <div class="stat-value">{{ stats.warning }}</div>
          <div class="stat-label">Warning</div>
        </div>
      </div>
    </div>

    <!-- Filters -->
    <div class="filters-section">
      <el-input
        v-model="searchQuery"
        placeholder="Search devices..."
        prefix-icon="Search"
        clearable
        class="search-input"
      />
      <el-select v-model="statusFilter" placeholder="Status" clearable class="status-filter">
        <el-option label="All" value="" />
        <el-option label="Online" value="ONLINE" />
        <el-option label="Offline" value="OFFLINE" />
        <el-option label="Warning" value="WARNING" />
      </el-select>
      <el-select v-model="typeFilter" placeholder="Type" clearable class="type-filter">
        <el-option label="All Types" value="" />
        <el-option label="PLC" value="PLC" />
        <el-option label="Gateway" value="Gateway" />
        <el-option label="HMI" value="HMI" />
        <el-option label="Sensor" value="Sensor" />
      </el-select>
    </div>

    <!-- Devices Table -->
    <div class="devices-table-wrapper">
      <el-table
        :data="filteredDevices"
        stripe
        highlight-current-row
        v-loading="loading"
        class="devices-table"
      >
        <el-table-column type="index" label="#" width="60" />
        <el-table-column prop="id" label="Device ID" width="120">
          <template #default="{ row }">
            <span class="device-id">{{ row.id }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="name" label="Name" min-width="180">
          <template #default="{ row }">
            <div class="device-name-cell">
              <el-icon class="device-icon"><Monitor /></el-icon>
              <span>{{ row.name }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="type" label="Type" width="100" />
        <el-table-column prop="model" label="Model" width="140" />
        <el-table-column prop="ip_address" label="IP Address" width="140" />
        <el-table-column prop="status" label="Status" width="100">
          <template #default="{ row }">
            <el-tag :type="getStatusType(row.status)" size="small">
              {{ row.status }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="last_seen" label="Last Seen" width="180">
          <template #default="{ row }">
            {{ formatDate(row.last_seen) }}
          </template>
        </el-table-column>
        <el-table-column label="Actions" width="150" fixed="right">
          <template #default="{ row }">
            <el-button-group size="small">
              <el-button @click="viewDevice(row)" type="primary" text>
                <el-icon><View /></el-icon>
              </el-button>
              <el-button @click="editDevice(row)" type="info" text>
                <el-icon><Edit /></el-icon>
              </el-button>
              <el-button @click="deleteDevice(row)" type="danger" text>
                <el-icon><Delete /></el-icon>
              </el-button>
            </el-button-group>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <!-- Add Device Dialog -->
    <el-dialog v-model="showAddDialog" title="Add New Device" width="500px">
      <el-form :model="newDevice" label-width="100px">
        <el-form-item label="Device ID" required>
          <el-input v-model="newDevice.id" placeholder="e.g., PLC-005" />
        </el-form-item>
        <el-form-item label="Name" required>
          <el-input v-model="newDevice.name" placeholder="Device name" />
        </el-form-item>
        <el-form-item label="Type">
          <el-select v-model="newDevice.type" placeholder="Select type">
            <el-option label="PLC" value="PLC" />
            <el-option label="Gateway" value="Gateway" />
            <el-option label="HMI" value="HMI" />
            <el-option label="Sensor" value="Sensor" />
          </el-select>
        </el-form-item>
        <el-form-item label="Model">
          <el-input v-model="newDevice.model" placeholder="Device model" />
        </el-form-item>
        <el-form-item label="IP Address">
          <el-input v-model="newDevice.ipAddress" placeholder="192.168.1.x" />
        </el-form-item>
        <el-form-item label="Description">
          <el-input v-model="newDevice.description" type="textarea" rows="3" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showAddDialog = false">Cancel</el-button>
        <el-button type="primary" @click="addDevice" :loading="adding">Add Device</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { 
  Plus, Refresh, Monitor, CircleCheck, CircleClose, 
  Warning, View, Edit, Delete 
} from '@element-plus/icons-vue';
import { devicesApi } from '@/services/api.service';

interface Device {
  id: string;
  name: string;
  type: string;
  model: string;
  ip_address: string;
  status: string;
  last_seen: string;
}

const devices = ref<Device[]>([]);
const loading = ref(false);
const searchQuery = ref('');
const statusFilter = ref('');
const typeFilter = ref('');
const showAddDialog = ref(false);
const adding = ref(false);

const stats = computed(() => ({
  total: devices.value.length,
  online: devices.value.filter(d => d.status === 'ONLINE').length,
  offline: devices.value.filter(d => d.status === 'OFFLINE').length,
  warning: devices.value.filter(d => d.status === 'WARNING').length,
}));

const newDevice = ref({
  id: '',
  name: '',
  type: 'PLC',
  model: '',
  ipAddress: '',
  description: '',
});

const filteredDevices = computed(() => {
  return devices.value.filter(device => {
    const matchesSearch = !searchQuery.value || 
      device.name.toLowerCase().includes(searchQuery.value.toLowerCase()) ||
      device.id.toLowerCase().includes(searchQuery.value.toLowerCase());
    const matchesStatus = !statusFilter.value || device.status === statusFilter.value;
    const matchesType = !typeFilter.value || device.type === typeFilter.value;
    return matchesSearch && matchesStatus && matchesType;
  });
});

const getStatusType = (status: string) => {
  switch (status) {
    case 'ONLINE': return 'success';
    case 'OFFLINE': return 'danger';
    case 'WARNING': return 'warning';
    default: return 'info';
  }
};

const formatDate = (dateStr: string) => {
  if (!dateStr) return '-';
  const date = new Date(dateStr);
  return date.toLocaleString();
};

const fetchDevices = async () => {
  loading.value = true;
  try {
    const response = await devicesApi.getAll();
    devices.value = response.devices || [];
  } catch (error) {
    console.error('Failed to fetch devices:', error);
    ElMessage.error('Failed to load devices');
  } finally {
    loading.value = false;
  }
};

const refreshDevices = () => {
  fetchDevices();
  ElMessage.success('Device list refreshed');
};

const viewDevice = (device: Device) => {
  ElMessage.info(`Viewing device: ${device.name}`);
};

const editDevice = (device: Device) => {
  ElMessage.info(`Editing device: ${device.name}`);
};

const deleteDevice = async (device: Device) => {
  try {
    await ElMessageBox.confirm(
      `Are you sure you want to delete device "${device.name}"?`,
      'Delete Device',
      { type: 'warning' }
    );
    
    await devicesApi.delete(device.id);
    ElMessage.success('Device deleted successfully');
    fetchDevices();
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('Failed to delete device');
    }
  }
};

const addDevice = async () => {
  if (!newDevice.value.id || !newDevice.value.name) {
    ElMessage.warning('Device ID and Name are required');
    return;
  }
  
  adding.value = true;
  try {
    await devicesApi.create(newDevice.value);
    ElMessage.success('Device added successfully');
    showAddDialog.value = false;
    newDevice.value = { id: '', name: '', type: 'PLC', model: '', ipAddress: '', description: '' };
    fetchDevices();
  } catch (error) {
    ElMessage.error('Failed to add device');
  } finally {
    adding.value = false;
  }
};

onMounted(() => {
  fetchDevices();
});
</script>

<style scoped lang="scss">
.devices-page {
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

    &.total .stat-icon {
      background: rgba(16, 197, 189, 0.1);
      color: #10c5bd;
    }

    &.online .stat-icon {
      background: rgba(16, 185, 129, 0.1);
      color: #10b981;
    }

    &.offline .stat-icon {
      background: rgba(239, 68, 68, 0.1);
      color: #ef4444;
    }

    &.warning .stat-icon {
      background: rgba(245, 158, 11, 0.1);
      color: #f59e0b;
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
  .type-filter {
    width: 140px;
  }
}

.devices-table-wrapper {
  background: white;
  border-radius: 12px;
  padding: 16px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.device-id {
  font-family: monospace;
  background: #f3f4f6;
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 13px;
}

.device-name-cell {
  display: flex;
  align-items: center;
  gap: 8px;

  .device-icon {
    color: #10c5bd;
  }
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
    .type-filter {
      width: 100%;
    }
  }
}
</style>
