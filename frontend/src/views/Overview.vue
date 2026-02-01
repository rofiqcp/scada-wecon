<template>
  <div class="overview-page">
    <!-- Monitor Center Section -->
    <section class="monitor-section">
      <div class="section-title">
        <span class="title-bar cyan"></span>
        <span class="title-text">Monitor Center</span>
      </div>
      
      <div class="monitor-cards">
        <!-- Users & SCADA Projects Card -->
        <div class="monitor-card card-cyan">
          <div class="card-top-bar cyan"></div>
          <div class="card-content">
            <div class="card-icon">
              <img src="@/assets/icons/users-icon.svg" alt="Users" />
            </div>
            <div class="card-stats">
              <div class="stat-item">
                <span class="stat-label">Users</span>
                <span class="stat-value" ref="usersCountRef">{{ monitorStats.totalUsers }}</span>
              </div>
              <div class="stat-item">
                <span class="stat-label">SCADA Projects</span>
                <span class="stat-value">{{ monitorStats.scadaProjects }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Devices Card -->
        <div class="monitor-card card-green">
          <div class="card-top-bar green"></div>
          <div class="card-content">
            <div class="card-icon">
              <img src="@/assets/icons/devices-icon.svg" alt="Devices" />
            </div>
            <div class="card-stats three-cols">
              <div class="stat-item">
                <span class="stat-label">Devices</span>
                <span class="stat-value">{{ deviceStore.totalDevices }}</span>
              </div>
              <div class="stat-item">
                <span class="stat-label">Online devices</span>
                <span class="stat-value text-success">{{ deviceStore.onlineCount }}</span>
              </div>
              <div class="stat-item">
                <span class="stat-label">Offline devices</span>
                <span class="stat-value text-secondary">{{ deviceStore.offlineCount }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Alarms Card -->
        <div class="monitor-card card-orange">
          <div class="card-top-bar orange"></div>
          <div class="card-content">
            <div class="card-icon alarm-icon" :class="{ 'has-alarm': alarmStore.totalActiveAlarms > 0 }">
              <img src="@/assets/icons/alarm-icon.svg" alt="Alarms" />
            </div>
            <div class="card-stats">
              <div class="stat-item">
                <span class="stat-label">Device Alarms</span>
                <span class="stat-value" :class="{ 'text-danger': alarmStore.totalActiveAlarms > 0 }">
                  {{ alarmStore.totalActiveAlarms }}
                </span>
              </div>
              <div class="stat-item">
                <span class="stat-label">Alarm Devices</span>
                <span class="stat-value">{{ deviceStore.alarmCount }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Middle Section: Announcements + Quick Entry + Realtime -->
    <section class="middle-section">
      <!-- Left Column: Announcements & Update Log -->
      <div class="left-column">
        <!-- Announcements -->
        <div class="info-card">
          <div class="card-header">
            <span class="header-title">
              <span class="title-bar"></span>
              Announcement
            </span>
            <span class="view-more" @click="viewMoreAnnouncements">View more</span>
          </div>
          <div class="announcement-list">
            <div 
              v-for="item in appStore.announcements" 
              :key="item.id" 
              class="announcement-item"
              @click="openAnnouncement(item)"
            >
              <span class="dot"></span>
              <span class="title">
                {{ item.title }}
                <el-tag v-if="item.isNew" size="small" type="danger" effect="dark">NEW</el-tag>
              </span>
              <span class="date">{{ item.date }}</span>
            </div>
          </div>
        </div>

        <!-- Update Log -->
        <div class="info-card">
          <div class="card-header">
            <span class="header-title">
              <span class="title-bar"></span>
              Update Log
            </span>
            <span class="view-more" @click="viewMoreUpdates">View more</span>
          </div>
          <div class="update-list">
            <div 
              v-for="item in appStore.updateLogs" 
              :key="item.id" 
              class="update-item"
              @click="openUpdate(item)"
            >
              <span class="dot"></span>
              <span class="title">
                {{ item.title }}
                <el-tag v-if="item.isNew" size="small" type="danger" effect="dark">NEW</el-tag>
              </span>
              <span class="date">{{ item.date }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Center Column: Quick Entry + Platform Overview -->
      <div class="center-column">
        <!-- Function Quick Entry -->
        <div class="info-card quick-entry-card">
          <div class="card-header">
            <span class="header-title">
              <span class="title-bar"></span>
              Function Quick Entry
            </span>
          </div>
          <div class="quick-entry-grid">
            <div class="quick-entry-item" @click="navigateTo('/devices/add')">
              <div class="entry-icon cyan">
                <el-icon><Plus /></el-icon>
              </div>
              <span class="entry-label">Add device</span>
            </div>
            <div class="quick-entry-item" @click="navigateTo('/users/add')">
              <div class="entry-icon green">
                <el-icon><UserFilled /></el-icon>
              </div>
              <span class="entry-label">Add user</span>
            </div>
            <div class="quick-entry-item" @click="navigateTo('/scada/add')">
              <div class="entry-icon blue">
                <el-icon><Grid /></el-icon>
              </div>
              <span class="entry-label">Add configuration</span>
            </div>
            <div class="quick-entry-item" @click="navigateTo('/map')">
              <div class="entry-icon orange">
                <el-icon><MapLocation /></el-icon>
              </div>
              <span class="entry-label">Map monitoring</span>
            </div>
          </div>
        </div>

        <!-- Platform Overview Image -->
        <div class="info-card platform-overview">
          <div class="card-header">
            <span class="header-title">
              <span class="title-bar"></span>
              Platform Overview
            </span>
            <el-icon class="fullscreen-btn" @click="openFullscreen"><FullScreen /></el-icon>
          </div>
          <div class="overview-image">
            <PlatformDiagram />
          </div>
        </div>
      </div>

      <!-- Right Column: Realtime Overview -->
      <div class="right-column">
        <div class="info-card realtime-card">
          <div class="card-header">
            <span class="header-title">
              <span class="title-bar"></span>
              Real-time Overview
            </span>
          </div>
          
          <!-- Alarm Summary -->
          <div class="alarm-summary">
            <div class="summary-item">
              <span class="summary-label">Today's alarm</span>
              <span class="summary-value">{{ alarmStore.todayAlarms }}</span>
              <div class="comparison">
                <span>Compared with yesterday:</span>
                <span class="trend" :class="trendClass">
                  <el-icon v-if="alarmStore.yesterdayComparison !== null">
                    <ArrowUp v-if="(alarmStore.yesterdayComparison ?? 0) > 0" />
                    <ArrowDown v-else />
                  </el-icon>
                  {{ formatComparison(alarmStore.yesterdayComparison) }}
                </span>
              </div>
            </div>
            <div class="summary-item">
              <span class="summary-label">Total alarms this month</span>
              <span class="summary-value">{{ alarmStore.monthAlarms }}</span>
              <span class="summary-note">To date</span>
            </div>
          </div>

          <!-- Realtime Alarm List -->
          <div class="realtime-alarm-list" ref="alarmListRef">
            <div 
              v-for="alarm in displayedAlarms" 
              :key="alarm.alarmId"
              class="alarm-item"
              :class="{ 'alarm-active': alarm.state === 'ACTIVE' && !alarm.ack }"
            >
              <span 
                class="alarm-dot" 
                :class="getPriorityClass(alarm.priority)"
                ref="alarmDotRefs"
              ></span>
              <div class="alarm-content">
                <span class="alarm-time">{{ formatTime(alarm.timestamp) }}</span>
                <span class="alarm-message">{{ alarm.message || `${alarm.tag.name}: Value too high` }}</span>
              </div>
            </div>
            <div v-if="displayedAlarms.length === 0" class="no-alarms">
              <el-icon><CircleCheck /></el-icon>
              <span>No active alarms</span>
            </div>
          </div>
          
          <div class="sample-tag">Sample</div>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { useRouter } from 'vue-router';
import { 
  Plus, 
  UserFilled, 
  Grid, 
  MapLocation, 
  FullScreen,
  ArrowUp,
  ArrowDown,
  CircleCheck
} from '@element-plus/icons-vue';
import { useAppStore, useDeviceStore, useAlarmStore } from '@/stores';
import { useCounterAnimation, useBlinkAnimation } from '@/composables/useAnimation';
import PlatformDiagram from '@/components/dashboard/PlatformDiagram.vue';
import type { AlarmPayload, AlarmPriority, MonitorStats } from '@/types/scada';
import gsap from 'gsap';
import dayjs from 'dayjs';

const router = useRouter();
const appStore = useAppStore();
const deviceStore = useDeviceStore();
const alarmStore = useAlarmStore();

const usersCountRef = ref<HTMLElement | null>(null);
const alarmListRef = ref<HTMLElement | null>(null);
const alarmDotRefs = ref<HTMLElement[]>([]);

// Mock monitor stats
const monitorStats = computed<MonitorStats>(() => ({
  totalUsers: appStore.monitorStats.totalUsers,
  totalDevices: deviceStore.totalDevices,
  onlineDevices: deviceStore.onlineCount,
  offlineDevices: deviceStore.offlineCount,
  scadaProjects: appStore.monitorStats.scadaProjects,
  totalAlarms: alarmStore.totalActiveAlarms,
  alarmDevices: deviceStore.alarmCount,
}));

// Displayed alarms (limited to 10)
const displayedAlarms = computed(() => 
  alarmStore.alarmList.slice(0, 10)
);

// Trend class for comparison
const trendClass = computed(() => {
  const comparison = alarmStore.yesterdayComparison;
  if (comparison === null) return '';
  return comparison > 0 ? 'trend-up' : comparison < 0 ? 'trend-down' : '';
});

// Format functions
function formatComparison(value: number | null): string {
  if (value === null) return '-%';
  return `${value > 0 ? '+' : ''}${value.toFixed(1)}%`;
}

function formatTime(timestamp: string): string {
  return dayjs(timestamp).format('YYYY-MM-DD HH:mm:ss');
}

function getPriorityClass(priority: AlarmPriority): string {
  const classes: Record<AlarmPriority, string> = {
    CRITICAL: 'priority-critical',
    HIGH: 'priority-high',
    MEDIUM: 'priority-medium',
    LOW: 'priority-low',
    INFO: 'priority-info',
  };
  return classes[priority];
}

// Navigation
function navigateTo(path: string): void {
  router.push(path);
}

function viewMoreAnnouncements(): void {
  router.push('/announcements');
}

function viewMoreUpdates(): void {
  router.push('/updates');
}

function openAnnouncement(item: any): void {
  // Open announcement detail
}

function openUpdate(item: any): void {
  // Open update detail
}

function openFullscreen(): void {
  // Open platform overview in fullscreen
}

// Animate alarm dots
function animateAlarmDots(): void {
  const activeDots = document.querySelectorAll('.alarm-dot.priority-critical, .alarm-dot.priority-high');
  
  activeDots.forEach((dot) => {
    gsap.to(dot, {
      opacity: 0.3,
      duration: 0.5,
      repeat: -1,
      yoyo: true,
      ease: 'power1.inOut',
    });
  });
}

// Entry animation
function animateEntry(): void {
  gsap.fromTo('.monitor-card', 
    { opacity: 0, y: 20 },
    { opacity: 1, y: 0, duration: 0.5, stagger: 0.1, ease: 'power2.out' }
  );
  
  gsap.fromTo('.info-card',
    { opacity: 0, y: 20 },
    { opacity: 1, y: 0, duration: 0.5, stagger: 0.1, delay: 0.3, ease: 'power2.out' }
  );
}

onMounted(() => {
  // Load mock data
  appStore.loadMockAnnouncements();
  appStore.loadMockUser();
  deviceStore.loadMockDevices();
  alarmStore.loadMockAlarms();
  
  // Update monitor stats
  appStore.updateMonitorStats({
    totalUsers: 1,
    scadaProjects: 0,
  });
  
  // Animate entry
  animateEntry();
  
  // Animate alarm dots
  setTimeout(animateAlarmDots, 500);
});
</script>

<style lang="scss" scoped>
.overview-page {
  max-width: 1800px;
  margin: 0 auto;
}

// Monitor Section
.monitor-section {
  margin-bottom: 20px;
}

.section-title {
  display: flex;
  align-items: center;
  margin-bottom: 16px;
  
  .title-bar {
    width: 4px;
    height: 18px;
    border-radius: 2px;
    margin-right: 8px;
    
    &.cyan { background: linear-gradient(180deg, #10C5BD 0%, #1DE9B6 100%); }
  }
  
  .title-text {
    font-size: 16px;
    font-weight: 600;
    color: #303133;
  }
}

.monitor-cards {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 20px;
}

.monitor-card {
  background: #fff;
  border-radius: 8px;
  padding: 20px;
  position: relative;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
  overflow: hidden;
  
  .card-top-bar {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 6px;
    
    &.cyan { background: linear-gradient(90deg, #10C5BD 0%, #1DE9B6 100%); }
    &.green { background: linear-gradient(90deg, #67C23A 0%, #85CE61 100%); }
    &.orange { background: linear-gradient(90deg, #E6A23C 0%, #F7BA2A 100%); }
  }
  
  .card-content {
    display: flex;
    align-items: flex-start;
    gap: 16px;
    padding-top: 10px;
  }
  
  .card-icon {
    width: 64px;
    height: 64px;
    flex-shrink: 0;
    
    img {
      width: 100%;
      height: 100%;
      object-fit: contain;
    }
    
    &.alarm-icon.has-alarm {
      animation: pulse-alarm 1s ease-in-out infinite;
    }
  }
  
  .card-stats {
    flex: 1;
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 16px;
    
    &.three-cols {
      grid-template-columns: repeat(3, 1fr);
    }
    
    .stat-item {
      display: flex;
      flex-direction: column;
      
      .stat-label {
        font-size: 13px;
        color: #909399;
        margin-bottom: 4px;
      }
      
      .stat-value {
        font-size: 32px;
        font-weight: 600;
        color: #303133;
        line-height: 1.2;
        
        &.text-success { color: #67C23A; }
        &.text-secondary { color: #909399; }
        &.text-danger { color: #F56C6C; }
      }
    }
  }
}

// Middle Section
.middle-section {
  display: grid;
  grid-template-columns: 1fr 1.2fr 1fr;
  gap: 20px;
}

.left-column,
.center-column,
.right-column {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.info-card {
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
  overflow: hidden;
  
  .card-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 16px 20px;
    border-bottom: 1px solid #EBEEF5;
    
    .header-title {
      display: flex;
      align-items: center;
      font-size: 15px;
      font-weight: 500;
      color: #303133;
      
      .title-bar {
        width: 4px;
        height: 16px;
        background: #10C5BD;
        border-radius: 2px;
        margin-right: 8px;
      }
    }
    
    .view-more {
      font-size: 13px;
      color: #909399;
      cursor: pointer;
      
      &:hover {
        color: #10C5BD;
      }
    }
    
    .fullscreen-btn {
      font-size: 16px;
      color: #909399;
      cursor: pointer;
      
      &:hover {
        color: #10C5BD;
      }
    }
  }
}

// Announcement & Update List
.announcement-list,
.update-list {
  padding: 12px 20px;
  max-height: 280px;
  overflow-y: auto;
}

.announcement-item,
.update-item {
  display: flex;
  align-items: flex-start;
  padding: 12px 0;
  cursor: pointer;
  transition: background 0.2s;
  
  &:hover {
    background: #F5F7FA;
    margin: 0 -20px;
    padding-left: 20px;
    padding-right: 20px;
  }
  
  .dot {
    width: 6px;
    height: 6px;
    background: #C0C4CC;
    border-radius: 50%;
    margin-top: 8px;
    margin-right: 12px;
    flex-shrink: 0;
  }
  
  .title {
    flex: 1;
    font-size: 14px;
    color: #303133;
    display: flex;
    align-items: center;
    gap: 8px;
    
    .el-tag {
      font-size: 10px;
      padding: 0 6px;
      height: 18px;
      line-height: 16px;
    }
  }
  
  .date {
    font-size: 12px;
    color: #909399;
    margin-left: 12px;
    white-space: nowrap;
  }
}

// Quick Entry
.quick-entry-card {
  .quick-entry-grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 16px;
    padding: 20px;
  }
  
  .quick-entry-item {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 16px;
    border-radius: 8px;
    background: #F5F7FA;
    cursor: pointer;
    transition: all 0.3s;
    
    &:hover {
      background: #10C5BD;
      transform: translateY(-2px);
      box-shadow: 0 4px 12px rgba(16, 197, 189, 0.3);
      
      .entry-icon {
        background: rgba(255, 255, 255, 0.2);
        color: white;
      }
      
      .entry-label {
        color: white;
      }
    }
    
    .entry-icon {
      width: 48px;
      height: 48px;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 8px;
      font-size: 24px;
      margin-bottom: 8px;
      transition: all 0.3s;
      
      &.cyan { background: rgba(16, 197, 189, 0.1); color: #10C5BD; }
      &.green { background: rgba(103, 194, 58, 0.1); color: #67C23A; }
      &.blue { background: rgba(64, 158, 255, 0.1); color: #409EFF; }
      &.orange { background: rgba(230, 162, 60, 0.1); color: #E6A23C; }
    }
    
    .entry-label {
      font-size: 13px;
      color: #606266;
      transition: color 0.3s;
    }
  }
}

// Platform Overview
.platform-overview {
  flex: 1;
  
  .overview-image {
    padding: 20px;
    min-height: 300px;
  }
}

// Realtime Card
.realtime-card {
  height: 100%;
  position: relative;
  
  .alarm-summary {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 16px;
    padding: 16px 20px;
    border-bottom: 1px solid #EBEEF5;
    
    .summary-item {
      display: flex;
      flex-direction: column;
      
      .summary-label {
        font-size: 13px;
        color: #909399;
        margin-bottom: 4px;
      }
      
      .summary-value {
        font-size: 32px;
        font-weight: 600;
        color: #303133;
        line-height: 1.2;
      }
      
      .comparison {
        display: flex;
        align-items: center;
        gap: 4px;
        font-size: 12px;
        color: #909399;
        margin-top: 4px;
        
        .trend {
          display: flex;
          align-items: center;
          
          &.trend-up { color: #F56C6C; }
          &.trend-down { color: #67C23A; }
        }
      }
      
      .summary-note {
        font-size: 12px;
        color: #C0C4CC;
        margin-top: 4px;
      }
    }
  }
  
  .realtime-alarm-list {
    padding: 12px 20px;
    max-height: 400px;
    overflow-y: auto;
    
    .alarm-item {
      display: flex;
      align-items: flex-start;
      padding: 12px 0;
      border-bottom: 1px solid #EBEEF5;
      
      &:last-child {
        border-bottom: none;
      }
      
      &.alarm-active {
        background: linear-gradient(90deg, rgba(245, 108, 108, 0.05) 0%, transparent 100%);
        margin: 0 -20px;
        padding-left: 20px;
        padding-right: 20px;
      }
      
      .alarm-dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        margin-top: 6px;
        margin-right: 12px;
        flex-shrink: 0;
        
        &.priority-critical,
        &.priority-high {
          background: #F56C6C;
        }
        
        &.priority-medium {
          background: #E6A23C;
        }
        
        &.priority-low,
        &.priority-info {
          background: #409EFF;
        }
      }
      
      .alarm-content {
        flex: 1;
        min-width: 0;
        
        .alarm-time {
          display: block;
          font-size: 12px;
          color: #909399;
          margin-bottom: 4px;
        }
        
        .alarm-message {
          display: block;
          font-size: 14px;
          color: #303133;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
      }
    }
    
    .no-alarms {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 40px;
      color: #C0C4CC;
      
      .el-icon {
        font-size: 48px;
        margin-bottom: 12px;
      }
    }
  }
  
  .sample-tag {
    position: absolute;
    bottom: 8px;
    right: 8px;
    font-size: 11px;
    color: #C0C4CC;
    background: #F5F7FA;
    padding: 2px 8px;
    border-radius: 4px;
  }
}

// Animation
@keyframes pulse-alarm {
  0%, 100% { transform: scale(1); opacity: 1; }
  50% { transform: scale(1.05); opacity: 0.8; }
}

// Responsive
@media (max-width: 1400px) {
  .monitor-cards {
    grid-template-columns: repeat(2, 1fr);
  }
  
  .middle-section {
    grid-template-columns: 1fr 1fr;
  }
  
  .right-column {
    grid-column: span 2;
  }
}

@media (max-width: 1024px) {
  .monitor-cards {
    grid-template-columns: 1fr;
  }
  
  .middle-section {
    grid-template-columns: 1fr;
  }
  
  .right-column {
    grid-column: span 1;
  }
}
</style>
