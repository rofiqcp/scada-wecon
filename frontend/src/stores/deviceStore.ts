// ============================================
// SCADA WECON - Device Store
// Pinia Store for Device Management
// ============================================

import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import type { Device, PLCStatus, TelemetryPayload, PLCTag } from '@/types/scada';
import { getMQTTService } from '@/services/mqtt.service';

export const useDeviceStore = defineStore('devices', () => {
  // ====== State ======
  const devices = ref<Map<string, Device>>(new Map());
  const deviceStatus = ref<Map<string, PLCStatus>>(new Map());
  const deviceTelemetry = ref<Map<string, TelemetryPayload>>(new Map());
  const loading = ref(false);
  const error = ref<string | null>(null);

  // ====== Getters ======
  const deviceList = computed(() => Array.from(devices.value.values()));
  
  const onlineDevices = computed(() => 
    deviceList.value.filter(d => d.status === 'online')
  );
  
  const offlineDevices = computed(() => 
    deviceList.value.filter(d => d.status === 'offline')
  );
  
  const alarmDevices = computed(() => 
    deviceList.value.filter(d => d.status === 'alarm')
  );

  const totalDevices = computed(() => devices.value.size);
  const onlineCount = computed(() => onlineDevices.value.length);
  const offlineCount = computed(() => offlineDevices.value.length);
  const alarmCount = computed(() => alarmDevices.value.length);

  // ====== Actions ======
  
  function addDevice(device: Device): void {
    devices.value.set(device.id, device);
  }

  function updateDevice(id: string, updates: Partial<Device>): void {
    const device = devices.value.get(id);
    if (device) {
      devices.value.set(id, { ...device, ...updates });
    }
  }

  function removeDevice(id: string): void {
    devices.value.delete(id);
    deviceStatus.value.delete(id);
    deviceTelemetry.value.delete(id);
  }

  function updateDeviceStatus(status: PLCStatus): void {
    deviceStatus.value.set(status.plcId, status);
    
    // Update device's overall status
    const device = devices.value.get(status.plcId);
    if (device) {
      const newStatus = status.status === 'ONLINE' ? 'online' : 'offline';
      devices.value.set(status.plcId, { ...device, status: newStatus, lastSeen: status.lastHeartbeat });
    }
  }

  function updateDeviceTelemetry(telemetry: TelemetryPayload): void {
    deviceTelemetry.value.set(telemetry.plcId, telemetry);
    
    // Update device tags
    const device = devices.value.get(telemetry.plcId);
    if (device) {
      devices.value.set(telemetry.plcId, { 
        ...device, 
        tags: telemetry.tags,
        lastSeen: telemetry.timestamp 
      });
    }
  }

  function getDeviceTags(deviceId: string): PLCTag[] {
    const telemetry = deviceTelemetry.value.get(deviceId);
    return telemetry?.tags || [];
  }

  function getTagValue(deviceId: string, tagName: string): number | boolean | string | undefined {
    const tags = getDeviceTags(deviceId);
    const tag = tags.find(t => t.name === tagName);
    return tag?.value;
  }

  // ====== MQTT Integration ======
  
  function initializeMQTT(): void {
    const mqtt = getMQTTService();
    
    // Listen for status updates
    mqtt.onPLCStatus((topic, payload) => {
      updateDeviceStatus(payload);
    });
    
    // Listen for telemetry updates
    mqtt.onTelemetry((topic, payload) => {
      updateDeviceTelemetry(payload);
    });
    
    // Subscribe to all device topics
    mqtt.subscribeToAllDevices();
  }

  // ====== Mock Data for Demo ======
  
  function loadMockDevices(): void {
    const mockDevices: Device[] = [
      {
        id: 'plc01',
        name: 'Conveyor PLC-01',
        type: 'PLC',
        model: 'WECON LX5V',
        plant: 'factoryA',
        area: 'line1',
        machine: 'conveyor01',
        status: 'online',
        ip: '192.168.1.10',
        port: 502,
        lastSeen: new Date().toISOString(),
        alarmCount: 0,
      },
      {
        id: 'plc02',
        name: 'Packaging PLC-02',
        type: 'PLC',
        model: 'WECON LX5V',
        plant: 'factoryA',
        area: 'line1',
        machine: 'packaging01',
        status: 'online',
        ip: '192.168.1.11',
        port: 502,
        lastSeen: new Date().toISOString(),
        alarmCount: 2,
      },
      {
        id: 'plc03',
        name: 'Motor Control PLC-03',
        type: 'PLC',
        model: 'WECON LX3V',
        plant: 'factoryA',
        area: 'line2',
        machine: 'motor01',
        status: 'alarm',
        ip: '192.168.1.12',
        port: 502,
        lastSeen: new Date().toISOString(),
        alarmCount: 5,
      },
      {
        id: 'plc04',
        name: 'Tank Level PLC-04',
        type: 'PLC',
        model: 'WECON LE',
        plant: 'factoryA',
        area: 'tank',
        machine: 'tank01',
        status: 'offline',
        ip: '192.168.1.13',
        port: 502,
        lastSeen: new Date(Date.now() - 3600000).toISOString(),
        alarmCount: 0,
      },
    ];

    mockDevices.forEach(device => addDevice(device));
  }

  return {
    // State
    devices,
    deviceStatus,
    deviceTelemetry,
    loading,
    error,
    
    // Getters
    deviceList,
    onlineDevices,
    offlineDevices,
    alarmDevices,
    totalDevices,
    onlineCount,
    offlineCount,
    alarmCount,
    
    // Actions
    addDevice,
    updateDevice,
    removeDevice,
    updateDeviceStatus,
    updateDeviceTelemetry,
    getDeviceTags,
    getTagValue,
    initializeMQTT,
    loadMockDevices,
  };
});
