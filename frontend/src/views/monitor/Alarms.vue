<template>
  <div class="view-container">
    <el-card class="page-card">
      <template #header>
        <div class="card-header">
          <el-icon><Bell /></el-icon>
          <span>Alarm Management</span>
        </div>
      </template>
      
      <el-table :data="alarms" style="width: 100%" stripe>
        <el-table-column prop="timestamp" label="Time" width="180">
          <template #default="{ row }">
            {{ new Date(row.timestamp).toLocaleString() }}
          </template>
        </el-table-column>
        <el-table-column prop="deviceName" label="Device" width="150" />
        <el-table-column label="Priority" width="100">
          <template #default="{ row }">
            <el-tag :type="getPriorityType(row.priority)" size="small">
              {{ row.priority }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="message" label="Message" />
        <el-table-column label="Status" width="120">
          <template #default="{ row }">
            <el-tag :type="row.acknowledged ? 'success' : 'warning'" size="small">
              {{ row.acknowledged ? 'Acknowledged' : 'Pending' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="Actions" width="150">
          <template #default="{ row }">
            <el-button v-if="!row.acknowledged" type="primary" link size="small" @click="acknowledgeAlarm(row.id)">
              Acknowledge
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { Bell } from '@element-plus/icons-vue';
import { useAlarmStore } from '@/stores';

const alarmStore = useAlarmStore();
const alarms = computed(() => alarmStore.alarms);

const getPriorityType = (priority: string) => {
  switch (priority) {
    case 'CRITICAL': return 'danger';
    case 'HIGH': return 'warning';
    case 'MEDIUM': return 'info';
    default: return 'success';
  }
};

const acknowledgeAlarm = (id: string) => {
  alarmStore.acknowledgeAlarm(id);
};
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
