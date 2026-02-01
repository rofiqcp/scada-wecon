// ============================================
// SCADA WECON - App Store
// Pinia Store for Application State
// ============================================

import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import type { UserProfile, Announcement, MenuItem, MonitorStats } from '@/types/scada';

export const useAppStore = defineStore('app', () => {
  // ====== State ======
  const sidebarCollapsed = ref(false);
  const sidebarWidth = ref(220);
  const currentTheme = ref<'light' | 'dark'>('light');
  const language = ref<'zh_CN' | 'en_US'>('en_US');
  const user = ref<UserProfile | null>(null);
  const loading = ref(false);

  // ====== Monitor Stats ======
  const monitorStats = ref<MonitorStats>({
    totalUsers: 1,
    totalDevices: 0,
    onlineDevices: 0,
    offlineDevices: 0,
    scadaProjects: 0,
    totalAlarms: 0,
    alarmDevices: 0,
  });

  // ====== Announcements ======
  const announcements = ref<Announcement[]>([]);
  const updateLogs = ref<Announcement[]>([]);

  // ====== Menu Items ======
  const menuItems = ref<MenuItem[]>([
    {
      id: 'overview',
      name: 'Overview',
      icon: 'icon-overview',
      path: '/overview',
    },
    {
      id: 'monitoring',
      name: 'Monitoring Center',
      icon: 'icon-monitor',
      children: [
        { id: 'realtime', name: 'Realtime Data', icon: '', path: '/monitoring/realtime' },
        { id: 'trends', name: 'Trend Charts', icon: '', path: '/monitoring/trends' },
        { id: 'scada', name: 'SCADA View', icon: '', path: '/monitoring/scada' },
      ],
    },
    {
      id: 'devices',
      name: 'Device Management',
      icon: 'icon-device',
      path: '/devices',
    },
    {
      id: 'templates',
      name: 'Device Templates',
      icon: 'icon-template',
      path: '/templates',
    },
    {
      id: 'alarms',
      name: 'Alarm Management',
      icon: 'icon-alarm',
      children: [
        { id: 'alarm-realtime', name: 'Realtime Alarms', icon: '', path: '/alarms/realtime' },
        { id: 'alarm-history', name: 'Alarm History', icon: '', path: '/alarms/history' },
        { id: 'alarm-config', name: 'Alarm Config', icon: '', path: '/alarms/config' },
      ],
    },
    {
      id: 'users',
      name: 'User Management',
      icon: 'icon-user',
      path: '/users',
    },
    {
      id: 'operations',
      name: 'Operations',
      icon: 'icon-operations',
      path: '/operations',
    },
    {
      id: 'analysis',
      name: 'Data Analysis',
      icon: 'icon-analysis',
      children: [
        { id: 'reports', name: 'Reports', icon: '', path: '/analysis/reports' },
        { id: 'statistics', name: 'Statistics', icon: '', path: '/analysis/statistics' },
      ],
    },
    {
      id: 'integration',
      name: 'Third Party Interface',
      icon: 'icon-api',
      children: [
        { id: 'api', name: 'API Management', icon: '', path: '/integration/api' },
        { id: 'webhooks', name: 'Webhooks', icon: '', path: '/integration/webhooks' },
      ],
    },
    {
      id: 'datacenter',
      name: 'Data Center',
      icon: 'icon-data',
      children: [
        { id: 'historian', name: 'Historian', icon: '', path: '/datacenter/historian' },
        { id: 'backup', name: 'Backup', icon: '', path: '/datacenter/backup' },
      ],
    },
    {
      id: 'system',
      name: 'System Management',
      icon: 'icon-system',
      children: [
        { id: 'settings', name: 'Settings', icon: '', path: '/system/settings' },
        { id: 'logs', name: 'System Logs', icon: '', path: '/system/logs' },
      ],
    },
  ]);

  // ====== Getters ======
  const isAuthenticated = computed(() => !!user.value);
  const userName = computed(() => user.value?.username || 'Guest');

  // ====== Actions ======

  function toggleSidebar(): void {
    sidebarCollapsed.value = !sidebarCollapsed.value;
    sidebarWidth.value = sidebarCollapsed.value ? 64 : 220;
  }

  function setTheme(theme: 'light' | 'dark'): void {
    currentTheme.value = theme;
    document.documentElement.setAttribute('data-theme', theme);
  }

  function setLanguage(lang: 'zh_CN' | 'en_US'): void {
    language.value = lang;
  }

  function setUser(userProfile: UserProfile | null): void {
    user.value = userProfile;
  }

  function updateMonitorStats(stats: Partial<MonitorStats>): void {
    monitorStats.value = { ...monitorStats.value, ...stats };
  }

  function setLoading(value: boolean): void {
    loading.value = value;
  }

  // ====== Load Mock Data ======

  function loadMockAnnouncements(): void {
    announcements.value = [
      {
        id: '1',
        title: 'V-NET System Optimization & Upgrade',
        date: '2025-11-12 09:31:48',
        isNew: true,
        type: 'notice',
      },
      {
        id: '2',
        title: 'V-NET System Optimization & Upgrade',
        date: '2025-09-22 16:27:07',
        type: 'notice',
      },
      {
        id: '3',
        title: 'V-NET System Optimization & Upgrade',
        date: '2025-08-08 08:37:15',
        type: 'notice',
      },
      {
        id: '4',
        title: 'V-NET System Optimization & Upgrade',
        date: '2025-07-17 09:59:46',
        type: 'notice',
      },
      {
        id: '5',
        title: 'V-NET System Optimization&Upgrade',
        date: '2025-07-01 09:58:18',
        type: 'notice',
      },
    ];

    updateLogs.value = [
      {
        id: '1',
        title: 'Version update: [v3.4.0] Account multi-device login list',
        date: '2025-11-13',
        isNew: true,
        type: 'update',
      },
      {
        id: '2',
        title: 'Version update: [v3.1.7] Support for allocating device monitoring points',
        date: '2025-09-25',
        type: 'update',
      },
      {
        id: '3',
        title: 'Version update: [v3.1.6] Device template supports displaying synced device list',
        date: '2025-08-26',
        type: 'update',
      },
      {
        id: '4',
        title: 'Version update: [v3.1.3] Edge computing function optimization',
        date: '2025-07-17',
        type: 'update',
      },
      {
        id: '5',
        title: 'Version update: [v3.1.2] Support device rule sorting',
        date: '2025-07-01',
        type: 'update',
      },
    ];
  }

  function loadMockUser(): void {
    user.value = {
      id: '1',
      username: 'rofiqcp',
      email: 'rofiq@example.com',
      role: 'admin',
      lastLogin: new Date().toISOString(),
    };
  }

  return {
    // State
    sidebarCollapsed,
    sidebarWidth,
    currentTheme,
    language,
    user,
    loading,
    monitorStats,
    announcements,
    updateLogs,
    menuItems,
    
    // Getters
    isAuthenticated,
    userName,
    
    // Actions
    toggleSidebar,
    setTheme,
    setLanguage,
    setUser,
    updateMonitorStats,
    setLoading,
    loadMockAnnouncements,
    loadMockUser,
  };
});
