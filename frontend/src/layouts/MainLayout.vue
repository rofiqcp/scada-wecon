<template>
  <div class="scada-layout" :class="{ 'sidebar-collapsed': appStore.sidebarCollapsed }">
    <!-- Sidebar -->
    <aside class="scada-sidebar">
      <div class="sidebar-header">
        <img src="@/assets/logo.svg" alt="Logo" class="logo" @click="router.push('/')" />
        <h1 v-if="!appStore.sidebarCollapsed" class="logo-text">SCADA WECON</h1>
      </div>
      
      <el-menu
        :default-active="activeMenu"
        class="sidebar-menu"
        :collapse="appStore.sidebarCollapsed"
        background-color="#1B2023"
        text-color="#F4F4F5"
        active-text-color="#10C5BD"
        router
      >
        <template v-for="item in appStore.menuItems" :key="item.id">
          <!-- Single Menu Item -->
          <el-menu-item 
            v-if="!item.children" 
            :index="item.path || `/${item.id}`"
          >
            <el-icon><component :is="getIcon(item.icon)" /></el-icon>
            <template #title>{{ item.name }}</template>
          </el-menu-item>
          
          <!-- Submenu -->
          <el-sub-menu v-else :index="item.id">
            <template #title>
              <el-icon><component :is="getIcon(item.icon)" /></el-icon>
              <span>{{ item.name }}</span>
            </template>
            <el-menu-item 
              v-for="child in item.children" 
              :key="child.id"
              :index="child.path || `/${child.id}`"
            >
              {{ child.name }}
            </el-menu-item>
          </el-sub-menu>
        </template>
      </el-menu>
      
      <!-- Cloud SCADA Button -->
      <div v-if="!appStore.sidebarCollapsed" class="sidebar-footer">
        <div class="cloud-scada-btn">
          <el-icon><Monitor /></el-icon>
          <span>Cloud SCADA</span>
        </div>
      </div>
    </aside>

    <!-- Main Content Area -->
    <div class="scada-main">
      <!-- Header -->
      <header class="scada-header">
        <div class="header-left">
          <el-icon class="collapse-btn" @click="appStore.toggleSidebar">
            <Fold v-if="!appStore.sidebarCollapsed" />
            <Expand v-else />
          </el-icon>
          
          <el-breadcrumb separator="/">
            <el-breadcrumb-item :to="{ path: '/overview' }">Overview</el-breadcrumb-item>
            <el-breadcrumb-item v-if="currentRoute !== 'overview'">
              {{ currentRouteName }}
            </el-breadcrumb-item>
          </el-breadcrumb>
        </div>
        
        <div class="header-right">
          <el-badge :value="unreadAlarms" :hidden="unreadAlarms === 0" class="header-icon">
            <el-icon><Bell /></el-icon>
          </el-badge>
          
          <el-badge :value="mqttStatus === 'connected' ? '' : '!'" :hidden="mqttStatus === 'connected'" type="warning" class="header-icon">
            <el-icon><Connection /></el-icon>
          </el-badge>
          
          <el-dropdown class="language-dropdown">
            <el-button text>
              <el-icon><Translate /></el-icon>
              <span class="ml-1">{{ appStore.language === 'en_US' ? 'English' : '简体中文' }}</span>
            </el-button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item @click="appStore.setLanguage('en_US')">English</el-dropdown-item>
                <el-dropdown-item @click="appStore.setLanguage('zh_CN')">简体中文</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
          
          <el-button text class="guide-btn">
            Beginner Guide
          </el-button>
          
          <el-dropdown class="user-dropdown">
            <div class="user-info">
              <el-avatar :size="32" :src="userAvatar">
                {{ appStore.userName.charAt(0).toUpperCase() }}
              </el-avatar>
              <span class="username">{{ appStore.userName }}</span>
              <el-icon><ArrowDown /></el-icon>
            </div>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item>Profile</el-dropdown-item>
                <el-dropdown-item>Settings</el-dropdown-item>
                <el-dropdown-item divided>Logout</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </header>

      <!-- Page Content -->
      <main class="scada-content">
        <router-view v-slot="{ Component }">
          <transition name="fade-slide" mode="out-in">
            <component :is="Component" />
          </transition>
        </router-view>
      </main>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { 
  Fold, 
  Expand, 
  Bell, 
  Connection, 
  SwitchButton as Translate, 
  ArrowDown,
  Monitor,
  HomeFilled,
  DataLine,
  Setting,
  Document,
  User,
  Warning,
  DataAnalysis,
  Link,
  Files,
  Tools
} from '@element-plus/icons-vue';
import { useAppStore, useAlarmStore } from '@/stores';
import { getMQTTService, type ConnectionStatus } from '@/services/mqtt.service';

const route = useRoute();
const router = useRouter();
const appStore = useAppStore();
const alarmStore = useAlarmStore();

const mqttStatus = ref<ConnectionStatus>('disconnected');
const userAvatar = ref('');

const activeMenu = computed(() => route.path);
const currentRoute = computed(() => route.name as string);
const currentRouteName = computed(() => {
  const name = route.name as string;
  return name ? name.charAt(0).toUpperCase() + name.slice(1) : '';
});

const unreadAlarms = computed(() => alarmStore.totalUnacknowledged);

function getIcon(iconName: string) {
  const icons: Record<string, any> = {
    'icon-overview': HomeFilled,
    'icon-monitor': DataLine,
    'icon-device': Setting,
    'icon-template': Document,
    'icon-alarm': Warning,
    'icon-user': User,
    'icon-operations': Tools,
    'icon-analysis': DataAnalysis,
    'icon-api': Link,
    'icon-data': Files,
    'icon-system': Setting,
  };
  return icons[iconName] || HomeFilled;
}

onMounted(() => {
  // Initialize MQTT status listener
  const mqtt = getMQTTService();
  mqtt.onStatusChange((status) => {
    mqttStatus.value = status;
  });
});
</script>

<style lang="scss" scoped>
.scada-layout {
  display: flex;
  min-height: 100vh;
  background-color: #F5F7FA;
}

.scada-sidebar {
  width: 220px;
  background-color: #1B2023;
  display: flex;
  flex-direction: column;
  transition: width 0.3s ease;
  position: fixed;
  left: 0;
  top: 0;
  bottom: 0;
  z-index: 1000;
  
  .sidebar-collapsed & {
    width: 64px;
  }
}

.sidebar-header {
  height: 60px;
  display: flex;
  align-items: center;
  padding: 0 16px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  
  .logo {
    width: 32px;
    height: 32px;
    cursor: pointer;
  }
  
  .logo-text {
    color: #F4F4F5;
    font-size: 16px;
    font-weight: 600;
    margin-left: 12px;
    white-space: nowrap;
  }
}

.sidebar-menu {
  flex: 1;
  border-right: none !important;
  overflow-y: auto;
  
  &::-webkit-scrollbar {
    width: 4px;
  }
  
  &::-webkit-scrollbar-thumb {
    background: rgba(255, 255, 255, 0.2);
    border-radius: 2px;
  }
}

.sidebar-footer {
  padding: 16px;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
  
  .cloud-scada-btn {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 12px 16px;
    background: linear-gradient(90deg, #10C5BD 0%, #1DE9B6 100%);
    border-radius: 8px;
    color: white;
    cursor: pointer;
    font-size: 14px;
    font-weight: 500;
    transition: all 0.3s ease;
    
    &:hover {
      transform: translateY(-2px);
      box-shadow: 0 4px 12px rgba(16, 197, 189, 0.4);
    }
  }
}

.scada-main {
  flex: 1;
  margin-left: 220px;
  display: flex;
  flex-direction: column;
  transition: margin-left 0.3s ease;
  
  .sidebar-collapsed & {
    margin-left: 64px;
  }
}

.scada-header {
  height: 51px;
  background: #fff;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 20px;
  border-bottom: 1px solid #EBEEF5;
  position: sticky;
  top: 0;
  z-index: 100;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 16px;
  
  .collapse-btn {
    font-size: 20px;
    cursor: pointer;
    color: #606266;
    
    &:hover {
      color: #10C5BD;
    }
  }
}

.header-right {
  display: flex;
  align-items: center;
  gap: 16px;
  
  .header-icon {
    cursor: pointer;
    font-size: 18px;
    color: #606266;
    
    &:hover {
      color: #10C5BD;
    }
  }
  
  .guide-btn {
    color: #10C5BD;
  }
}

.user-dropdown {
  .user-info {
    display: flex;
    align-items: center;
    gap: 8px;
    cursor: pointer;
    
    .username {
      color: #303133;
      font-size: 14px;
    }
  }
}

.scada-content {
  flex: 1;
  padding: 20px;
  overflow-y: auto;
}

// Transition animations
.fade-slide-enter-active,
.fade-slide-leave-active {
  transition: all 0.3s ease;
}

.fade-slide-enter-from {
  opacity: 0;
  transform: translateY(10px);
}

.fade-slide-leave-to {
  opacity: 0;
  transform: translateY(-10px);
}

// Element Plus menu overrides
:deep(.el-menu) {
  border-right: none;
}

:deep(.el-menu-item.is-active) {
  background-color: rgba(16, 197, 189, 0.1) !important;
  border-left: 4px solid #10C5BD;
}

:deep(.el-menu-item):hover {
  background-color: rgba(255, 255, 255, 0.05) !important;
}

:deep(.el-sub-menu__title):hover {
  background-color: rgba(255, 255, 255, 0.05) !important;
}
</style>
