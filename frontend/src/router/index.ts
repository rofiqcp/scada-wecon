import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router';

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    redirect: '/overview',
  },
  {
    path: '/overview',
    name: 'Overview',
    component: () => import('@/views/Overview.vue'),
    meta: {
      title: 'System Overview',
      icon: 'overview',
      breadcrumb: ['Overview'],
    },
  },
  // Device Management - direct route
  {
    path: '/devices',
    name: 'DeviceManagement',
    component: () => import('@/views/Devices.vue'),
    meta: {
      title: 'Device Management',
      icon: 'device',
      breadcrumb: ['Device Management'],
    },
  },
  // Alarms routes
  {
    path: '/alarms',
    redirect: '/alarms/realtime',
    meta: {
      title: 'Alarm Management',
    },
  },
  {
    path: '/alarms/realtime',
    name: 'RealtimeAlarms',
    component: () => import('@/views/Alarms.vue'),
    meta: {
      title: 'Realtime Alarms',
      breadcrumb: ['Alarm Management', 'Realtime Alarms'],
    },
  },
  {
    path: '/alarms/history',
    name: 'AlarmHistoryPage',
    component: () => import('@/views/Alarms.vue'),
    meta: {
      title: 'Alarm History',
      breadcrumb: ['Alarm Management', 'Alarm History'],
    },
  },
  // Monitoring routes
  {
    path: '/monitoring/realtime',
    name: 'MonitoringRealtime',
    component: () => import('@/views/Monitoring.vue'),
    meta: {
      title: 'Realtime Data',
      breadcrumb: ['Monitoring Center', 'Realtime Data'],
    },
  },
  {
    path: '/monitoring/trends',
    name: 'MonitoringTrends',
    component: () => import('@/views/Monitoring.vue'),
    meta: {
      title: 'Trend Charts',
      breadcrumb: ['Monitoring Center', 'Trend Charts'],
    },
  },
  {
    path: '/monitoring/scada',
    name: 'MonitoringSCADA',
    component: () => import('@/views/Monitoring.vue'),
    meta: {
      title: 'SCADA View',
      breadcrumb: ['Monitoring Center', 'SCADA View'],
    },
  },
  {
    path: '/templates',
    name: 'DeviceTemplates',
    component: () => import('@/views/Templates.vue'),
    meta: {
      title: 'Device Templates',
      breadcrumb: ['Device Templates'],
    },
  },
  {
    path: '/users',
    name: 'UserManagement',
    component: () => import('@/views/Users.vue'),
    meta: {
      title: 'User Management',
      breadcrumb: ['User Management'],
    },
  },
  {
    path: '/operations',
    name: 'Operations',
    component: () => import('@/views/Operations.vue'),
    meta: {
      title: 'Operations',
      breadcrumb: ['Operations'],
    },
  },
  {
    path: '/monitor-center',
    name: 'MonitorCenter',
    redirect: '/monitor-center/devices',
    meta: {
      title: 'Monitor Center',
      icon: 'monitor',
    },
    children: [
      {
        path: 'devices',
        name: 'Devices',
        component: () => import('@/views/monitor/Devices.vue'),
        meta: {
          title: 'Device List',
          breadcrumb: ['Monitor Center', 'Device List'],
        },
      },
      {
        path: 'alarms',
        name: 'Alarms',
        component: () => import('@/views/monitor/Alarms.vue'),
        meta: {
          title: 'Alarm Management',
          breadcrumb: ['Monitor Center', 'Alarm Management'],
        },
      },
      {
        path: 'realtime',
        name: 'Realtime',
        component: () => import('@/views/monitor/Realtime.vue'),
        meta: {
          title: 'Realtime Data',
          breadcrumb: ['Monitor Center', 'Realtime Data'],
        },
      },
    ],
  },
  {
    path: '/scada',
    name: 'SCADA',
    redirect: '/scada/dashboard',
    meta: {
      title: 'SCADA System',
      icon: 'scada',
    },
    children: [
      {
        path: 'dashboard',
        name: 'ScadaDashboard',
        component: () => import('@/views/scada/Dashboard.vue'),
        meta: {
          title: 'SCADA Dashboard',
          breadcrumb: ['SCADA System', 'Dashboard'],
        },
      },
      {
        path: 'hmi',
        name: 'HMI',
        component: () => import('@/views/scada/HMI.vue'),
        meta: {
          title: 'HMI Display',
          breadcrumb: ['SCADA System', 'HMI Display'],
        },
      },
    ],
  },
  {
    path: '/data-center',
    name: 'DataCenter',
    redirect: '/data-center/history',
    meta: {
      title: 'Data Center',
      icon: 'data',
    },
    children: [
      {
        path: 'history',
        name: 'HistoryData',
        component: () => import('@/views/data/History.vue'),
        meta: {
          title: 'History Data',
          breadcrumb: ['Data Center', 'History Data'],
        },
      },
      {
        path: 'reports',
        name: 'Reports',
        component: () => import('@/views/data/Reports.vue'),
        meta: {
          title: 'Reports',
          breadcrumb: ['Data Center', 'Reports'],
        },
      },
      {
        path: 'export',
        name: 'DataExport',
        component: () => import('@/views/data/Export.vue'),
        meta: {
          title: 'Data Export',
          breadcrumb: ['Data Center', 'Data Export'],
        },
      },
    ],
  },
  {
    path: '/alarm-center',
    name: 'AlarmCenter',
    redirect: '/alarm-center/active',
    meta: {
      title: 'Alarm Center',
      icon: 'alarm',
    },
    children: [
      {
        path: 'active',
        name: 'ActiveAlarms',
        component: () => import('@/views/alarm/Active.vue'),
        meta: {
          title: 'Active Alarms',
          breadcrumb: ['Alarm Center', 'Active Alarms'],
        },
      },
      {
        path: 'history',
        name: 'AlarmHistory',
        component: () => import('@/views/alarm/History.vue'),
        meta: {
          title: 'Alarm History',
          breadcrumb: ['Alarm Center', 'Alarm History'],
        },
      },
      {
        path: 'settings',
        name: 'AlarmSettings',
        component: () => import('@/views/alarm/Settings.vue'),
        meta: {
          title: 'Alarm Settings',
          breadcrumb: ['Alarm Center', 'Alarm Settings'],
        },
      },
    ],
  },
  {
    path: '/system',
    name: 'System',
    redirect: '/system/users',
    meta: {
      title: 'System Management',
      icon: 'system',
    },
    children: [
      {
        path: 'users',
        name: 'Users',
        component: () => import('@/views/system/Users.vue'),
        meta: {
          title: 'User Management',
          breadcrumb: ['System Management', 'User Management'],
        },
      },
      {
        path: 'roles',
        name: 'Roles',
        component: () => import('@/views/system/Roles.vue'),
        meta: {
          title: 'Role Management',
          breadcrumb: ['System Management', 'Role Management'],
        },
      },
      {
        path: 'logs',
        name: 'SystemLogs',
        component: () => import('@/views/system/Logs.vue'),
        meta: {
          title: 'System Logs',
          breadcrumb: ['System Management', 'System Logs'],
        },
      },
    ],
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'NotFound',
    component: () => import('@/views/NotFound.vue'),
    meta: {
      title: '404 Not Found',
    },
  },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior(_to, _from, savedPosition) {
    if (savedPosition) {
      return savedPosition;
    } else {
      return { top: 0 };
    }
  },
});

// Navigation guard
router.beforeEach((to, _from, next) => {
  // Update page title
  const title = to.meta?.title as string;
  if (title) {
    document.title = `${title} | WECON SCADA`;
  }
  
  next();
});

export default router;
