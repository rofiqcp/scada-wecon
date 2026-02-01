<template>
  <div class="users-page">
    <!-- Page Header -->
    <div class="page-header">
      <div class="header-left">
        <h1>User Management</h1>
        <p class="subtitle">Manage system users and permissions</p>
      </div>
      <div class="header-right">
        <el-button type="primary" @click="showAddDialog = true">
          <el-icon><Plus /></el-icon>
          Add User
        </el-button>
      </div>
    </div>

    <!-- Stats Cards -->
    <div class="stats-row">
      <div class="stat-card">
        <div class="stat-icon" style="background: #3b82f6;">
          <el-icon><User /></el-icon>
        </div>
        <div class="stat-content">
          <div class="stat-value">{{ users.length }}</div>
          <div class="stat-label">Total Users</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background: #10b981;">
          <el-icon><CircleCheck /></el-icon>
        </div>
        <div class="stat-content">
          <div class="stat-value">{{ activeUsers }}</div>
          <div class="stat-label">Active</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background: #f59e0b;">
          <el-icon><Key /></el-icon>
        </div>
        <div class="stat-content">
          <div class="stat-value">{{ adminCount }}</div>
          <div class="stat-label">Administrators</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background: #8b5cf6;">
          <el-icon><Clock /></el-icon>
        </div>
        <div class="stat-content">
          <div class="stat-value">{{ onlineUsers }}</div>
          <div class="stat-label">Online Now</div>
        </div>
      </div>
    </div>

    <!-- User Table -->
    <div class="table-card">
      <div class="table-header">
        <el-input
          v-model="searchText"
          placeholder="Search users..."
          prefix-icon="Search"
          clearable
          class="search-input"
        />
        <el-select v-model="roleFilter" placeholder="All Roles" clearable>
          <el-option label="Admin" value="admin" />
          <el-option label="Operator" value="operator" />
          <el-option label="Viewer" value="viewer" />
        </el-select>
      </div>

      <el-table :data="filteredUsers" style="width: 100%">
        <el-table-column label="User" min-width="200">
          <template #default="{ row }">
            <div class="user-cell">
              <el-avatar :size="40" :style="{ background: getAvatarColor(row.role) }">
                {{ row.username.charAt(0).toUpperCase() }}
              </el-avatar>
              <div class="user-info">
                <div class="username">{{ row.username }}</div>
                <div class="email">{{ row.email }}</div>
              </div>
            </div>
          </template>
        </el-table-column>

        <el-table-column prop="role" label="Role" width="120">
          <template #default="{ row }">
            <el-tag :type="getRoleType(row.role)" size="small">
              {{ row.role.toUpperCase() }}
            </el-tag>
          </template>
        </el-table-column>

        <el-table-column prop="status" label="Status" width="100">
          <template #default="{ row }">
            <div class="status-badge" :class="row.status">
              <span class="dot"></span>
              {{ row.status }}
            </div>
          </template>
        </el-table-column>

        <el-table-column label="Last Activity" width="180">
          <template #default="{ row }">
            {{ formatDate(row.lastActivity) }}
          </template>
        </el-table-column>

        <el-table-column prop="created_at" label="Created" width="120">
          <template #default="{ row }">
            {{ formatDateShort(row.created_at) }}
          </template>
        </el-table-column>

        <el-table-column label="Actions" width="120" align="center">
          <template #default="{ row }">
            <el-button text size="small" @click="editUser(row)">
              <el-icon><Edit /></el-icon>
            </el-button>
            <el-button 
              text 
              size="small" 
              type="danger" 
              @click="deleteUser(row)"
              :disabled="row.username === 'admin'"
            >
              <el-icon><Delete /></el-icon>
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <!-- Add/Edit Dialog -->
    <el-dialog 
      v-model="showAddDialog" 
      :title="editingUser ? 'Edit User' : 'Add New User'"
      width="500px"
    >
      <el-form :model="form" label-width="100px">
        <el-form-item label="Username">
          <el-input 
            v-model="form.username" 
            placeholder="Enter username"
            :disabled="!!editingUser"
          />
        </el-form-item>
        <el-form-item label="Email">
          <el-input v-model="form.email" placeholder="Enter email" type="email" />
        </el-form-item>
        <el-form-item label="Password" v-if="!editingUser">
          <el-input 
            v-model="form.password" 
            placeholder="Enter password" 
            type="password"
            show-password
          />
        </el-form-item>
        <el-form-item label="Role">
          <el-select v-model="form.role" placeholder="Select role">
            <el-option label="Administrator" value="admin" />
            <el-option label="Operator" value="operator" />
            <el-option label="Viewer" value="viewer" />
          </el-select>
        </el-form-item>
        <el-form-item label="Status">
          <el-switch v-model="form.active" active-text="Active" inactive-text="Inactive" />
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="closeDialog">Cancel</el-button>
        <el-button type="primary" @click="saveUser">
          {{ editingUser ? 'Update' : 'Create' }} User
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, reactive } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Plus, Edit, Delete, User, CircleCheck, Key, Clock, Search } from '@element-plus/icons-vue';

interface UserData {
  id: number;
  username: string;
  email: string;
  role: string;
  status: string;
  lastActivity: string;
  created_at: string;
}

const searchText = ref('');
const roleFilter = ref('');
const showAddDialog = ref(false);
const editingUser = ref<UserData | null>(null);

const form = reactive({
  username: '',
  email: '',
  password: '',
  role: 'operator',
  active: true
});

const users = ref<UserData[]>([
  {
    id: 1,
    username: 'admin',
    email: 'admin@scada.local',
    role: 'admin',
    status: 'online',
    lastActivity: new Date().toISOString(),
    created_at: '2024-01-01'
  },
  {
    id: 2,
    username: 'operator1',
    email: 'operator1@scada.local',
    role: 'operator',
    status: 'active',
    lastActivity: new Date(Date.now() - 3600000).toISOString(),
    created_at: '2024-01-15'
  },
  {
    id: 3,
    username: 'viewer1',
    email: 'viewer1@scada.local',
    role: 'viewer',
    status: 'active',
    lastActivity: new Date(Date.now() - 86400000).toISOString(),
    created_at: '2024-02-01'
  },
  {
    id: 4,
    username: 'operator2',
    email: 'operator2@scada.local',
    role: 'operator',
    status: 'inactive',
    lastActivity: new Date(Date.now() - 604800000).toISOString(),
    created_at: '2024-02-10'
  }
]);

const filteredUsers = computed(() => {
  return users.value.filter(user => {
    const matchesSearch = !searchText.value || 
      user.username.toLowerCase().includes(searchText.value.toLowerCase()) ||
      user.email.toLowerCase().includes(searchText.value.toLowerCase());
    const matchesRole = !roleFilter.value || user.role === roleFilter.value;
    return matchesSearch && matchesRole;
  });
});

const activeUsers = computed(() => users.value.filter(u => u.status !== 'inactive').length);
const adminCount = computed(() => users.value.filter(u => u.role === 'admin').length);
const onlineUsers = computed(() => users.value.filter(u => u.status === 'online').length);

const getRoleType = (role: string) => {
  switch (role) {
    case 'admin': return 'danger';
    case 'operator': return 'primary';
    case 'viewer': return 'info';
    default: return 'info';
  }
};

const getAvatarColor = (role: string) => {
  switch (role) {
    case 'admin': return '#ef4444';
    case 'operator': return '#3b82f6';
    case 'viewer': return '#6b7280';
    default: return '#6b7280';
  }
};

const formatDate = (dateStr: string) => {
  return new Date(dateStr).toLocaleString();
};

const formatDateShort = (dateStr: string) => {
  return new Date(dateStr).toLocaleDateString();
};

const editUser = (user: UserData) => {
  editingUser.value = user;
  form.username = user.username;
  form.email = user.email;
  form.role = user.role;
  form.active = user.status !== 'inactive';
  showAddDialog.value = true;
};

const deleteUser = async (user: UserData) => {
  try {
    await ElMessageBox.confirm(
      `Delete user "${user.username}"? This action cannot be undone.`,
      'Delete User',
      { type: 'warning' }
    );
    users.value = users.value.filter(u => u.id !== user.id);
    ElMessage.success('User deleted successfully');
  } catch {
    // Cancelled
  }
};

const closeDialog = () => {
  showAddDialog.value = false;
  editingUser.value = null;
  resetForm();
};

const saveUser = () => {
  if (!form.username || !form.email) {
    ElMessage.error('Username and email are required');
    return;
  }

  if (editingUser.value) {
    const index = users.value.findIndex(u => u.id === editingUser.value!.id);
    if (index !== -1) {
      users.value[index] = {
        ...users.value[index],
        email: form.email,
        role: form.role,
        status: form.active ? 'active' : 'inactive'
      };
    }
    ElMessage.success('User updated successfully');
  } else {
    if (!form.password) {
      ElMessage.error('Password is required for new users');
      return;
    }
    users.value.push({
      id: Date.now(),
      username: form.username,
      email: form.email,
      role: form.role,
      status: form.active ? 'active' : 'inactive',
      lastActivity: new Date().toISOString(),
      created_at: new Date().toISOString().split('T')[0]
    });
    ElMessage.success('User created successfully');
  }

  closeDialog();
};

const resetForm = () => {
  form.username = '';
  form.email = '';
  form.password = '';
  form.role = 'operator';
  form.active = true;
};
</script>

<style scoped lang="scss">
.users-page {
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
    width: 48px;
    height: 48px;
    border-radius: 12px;
    display: flex;
    align-items: center;
    justify-content: center;
    color: white;
    font-size: 24px;
  }

  .stat-value {
    font-size: 28px;
    font-weight: 600;
    color: #1f2937;
  }

  .stat-label {
    font-size: 13px;
    color: #6b7280;
  }
}

.table-card {
  background: white;
  border-radius: 12px;
  padding: 20px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.table-header {
  display: flex;
  gap: 12px;
  margin-bottom: 16px;

  .search-input {
    width: 300px;
  }
}

.user-cell {
  display: flex;
  align-items: center;
  gap: 12px;

  .user-info {
    .username {
      font-weight: 600;
      color: #1f2937;
    }

    .email {
      font-size: 12px;
      color: #6b7280;
    }
  }
}

.status-badge {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  text-transform: capitalize;

  .dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
  }

  &.online {
    color: #10b981;
    .dot { background: #10b981; }
  }

  &.active {
    color: #3b82f6;
    .dot { background: #3b82f6; }
  }

  &.inactive {
    color: #9ca3af;
    .dot { background: #9ca3af; }
  }
}
</style>
