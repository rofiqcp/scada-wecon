// ============================================
// SCADA WECON - TypeScript Type Definitions
// Industrial Standard Payload Types for WECON PLC
// ============================================

// ====== System Information ======
export interface PLCSystem {
  vendor: 'WECON' | string;
  plcModel: 'LX5V' | 'LX3V' | 'LE' | string;
  protocol: 'ModbusTCP' | 'ModbusRTU' | string;
  stationId: number;
}

// ====== Quality Code (Industrial Standard) ======
export type QualityCode = 'GOOD' | 'BAD' | 'UNCERTAIN';

// ====== Data Types ======
export type PLCDataType = 'BOOL' | 'INT16' | 'UINT16' | 'INT32' | 'UINT32' | 'FLOAT32' | 'STRING';

// ====== Tag Definition ======
export interface PLCTag {
  name: string;
  address: string;  // e.g., "HR40001", "C0001", "X0005"
  datatype: PLCDataType;
  unit?: string;
  scale?: number;
  value: number | boolean | string;
  description?: string;
}

// ====== Telemetry Payload (Register/Analog) ======
export interface TelemetryPayload {
  system?: PLCSystem;
  plcId: string;
  timestamp: string;  // ISO-8601 UTC
  quality: QualityCode;
  scanTimeMs?: number;
  tags: PLCTag[];
}

// ====== Digital Payload (Coil/Discrete) ======
export interface DigitalPayload {
  plcId: string;
  timestamp: string;
  quality: QualityCode;
  tags: PLCTag[];
}

// ====== PLC Status (Health Monitor) ======
export interface PLCStatus {
  plcId: string;
  status: 'ONLINE' | 'OFFLINE' | 'UNKNOWN';
  cpuUsage?: number;
  memoryUsage?: number;
  communication: 'OK' | 'ERROR' | 'TIMEOUT';
  lastHeartbeat: string;
  ip?: string;
  port?: number;
}

// ====== Alarm Priority (ISA-18.2 Standard) ======
export type AlarmPriority = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'INFO';

// ====== Alarm State ======
export type AlarmState = 'ACTIVE' | 'CLEARED' | 'ACKNOWLEDGED' | 'SHELVED';

// ====== Alarm Payload ======
export interface AlarmPayload {
  alarmId: string;
  plcId: string;
  tag: {
    name: string;
    address: string;
  };
  value: number;
  limit: number;
  limitType?: 'HIGH' | 'LOW' | 'HIHI' | 'LOLO';
  priority: AlarmPriority;
  state: AlarmState;
  ack: boolean;
  ackedBy?: string;
  ackedAt?: string;
  timestamp: string;
  message?: string;
  area?: string;
  machine?: string;
}

// ====== Command Payload (SCADA → PLC) ======
export interface CommandPayload {
  commandId: string;
  source: 'SCADA' | 'HMI' | 'API';
  plcId: string;
  timestamp: string;
  operator?: string;
  write: {
    address: string;
    datatype: PLCDataType;
    value: number | boolean | string;
  };
}

// ====== Device Model ======
export interface Device {
  id: string;
  name: string;
  type: 'PLC' | 'HMI' | 'Gateway' | 'Sensor';
  model?: string;
  plant: string;
  area: string;
  machine: string;
  status: 'online' | 'offline' | 'alarm' | 'warning';
  ip?: string;
  port?: number;
  lastSeen?: string;
  tags?: PLCTag[];
  alarmCount?: number;
}

// ====== Monitor Center Stats ======
export interface MonitorStats {
  totalUsers: number;
  totalDevices: number;
  onlineDevices: number;
  offlineDevices: number;
  scadaProjects: number;
  totalAlarms: number;
  alarmDevices: number;
}

// ====== Realtime Overview ======
export interface RealtimeOverview {
  todayAlarms: number;
  monthAlarms: number;
  yesterdayComparison: number | null;
  alarmTrend: AlarmTrendPoint[];
}

export interface AlarmTrendPoint {
  time: string;
  count: number;
}

// ====== Announcement ======
export interface Announcement {
  id: string;
  title: string;
  content?: string;
  date: string;
  isNew?: boolean;
  type: 'notice' | 'update' | 'maintenance';
}

// ====== MQTT Topics ======
export const MQTT_TOPICS = {
  TELEMETRY: 'wecon/+/+/+/+/telemetry',
  STATUS: 'wecon/+/+/+/+/status',
  ALARM: 'wecon/+/+/+/+/alarm',
  COMMAND: 'wecon/+/+/+/+/command',
  
  // Specific patterns
  ALL_ALARMS: 'wecon/#/alarm',
  ALL_STATUS: 'wecon/#/status',
} as const;

// ====== Chart Data Types ======
export interface ChartDataPoint {
  time: string | number;
  value: number;
  name?: string;
}

export interface SeriesData {
  name: string;
  data: ChartDataPoint[];
  color?: string;
}

// ====== Navigation Menu Item ======
export interface MenuItem {
  id: string;
  name: string;
  icon: string;
  path?: string;
  children?: MenuItem[];
  badge?: number;
}

// ====== User Profile ======
export interface UserProfile {
  id: string;
  username: string;
  email?: string;
  role: 'admin' | 'engineer' | 'operator' | 'viewer';
  avatar?: string;
  lastLogin?: string;
}

// ====== User (API Response) ======
export interface User {
  id: number;
  username: string;
  email?: string;
  role: string;
  phone?: string;
  lastLogin?: string;
  created_at?: string;
}

// ====== Alarm (API Response) ======
export interface Alarm {
  id: string;
  device_id: string;
  device_name?: string;
  tag_name: string;
  alarm_type: string;
  priority: AlarmPriority;
  status: 'ACTIVE' | 'ACKNOWLEDGED' | 'RESOLVED';
  message: string;
  value?: number;
  threshold?: number;
  timestamp: string;
  acknowledged_by?: string;
  acknowledged_at?: string;
  resolved_by?: string;
  resolved_at?: string;
  notes?: string;
}

// ====== Telemetry Data (API Response) ======
export interface TelemetryData {
  id: number;
  device_id: string;
  tag_name: string;
  value: string;
  quality: string;
  timestamp: string;
}

// ====== Dashboard Overview ======
export interface DashboardOverview {
  devices: {
    total: number;
    online: number;
    offline: number;
    warning: number;
  };
  alarms: {
    total: number;
    active: number;
    critical: number;
    high: number;
    today: number;
  };
  tags: {
    total: number;
    withAlarms: number;
  };
  telemetry: {
    total: number;
    today: number;
    lastHour: number;
  };
  announcements: any[];
  recentAlarms: Alarm[];
  deviceList: Device[];
}

// ====== Quick Entry Item ======
export interface QuickEntryItem {
  id: string;
  name: string;
  icon: string;
  action: string;
  color?: string;
}
