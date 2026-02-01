// ============================================
// SCADA WECON - Alarm Store
// Pinia Store for Alarm Management
// ISA-18.2 Compliant
// ============================================

import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import type { AlarmPayload, AlarmPriority, AlarmState } from '@/types/scada';
import { getMQTTService } from '@/services/mqtt.service';

export const useAlarmStore = defineStore('alarms', () => {
  // ====== State ======
  const alarms = ref<Map<string, AlarmPayload>>(new Map());
  const alarmHistory = ref<AlarmPayload[]>([]);
  const maxHistorySize = 1000;
  const loading = ref(false);

  // ====== Getters ======
  const alarmList = computed(() => 
    Array.from(alarms.value.values())
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
  );

  const activeAlarms = computed(() => 
    alarmList.value.filter(a => a.state === 'ACTIVE')
  );

  const unacknowledgedAlarms = computed(() => 
    alarmList.value.filter(a => !a.ack && a.state === 'ACTIVE')
  );

  const criticalAlarms = computed(() => 
    activeAlarms.value.filter(a => a.priority === 'CRITICAL')
  );

  const highAlarms = computed(() => 
    activeAlarms.value.filter(a => a.priority === 'HIGH')
  );

  const mediumAlarms = computed(() => 
    activeAlarms.value.filter(a => a.priority === 'MEDIUM')
  );

  const lowAlarms = computed(() => 
    activeAlarms.value.filter(a => a.priority === 'LOW')
  );

  const totalActiveAlarms = computed(() => activeAlarms.value.length);
  const totalUnacknowledged = computed(() => unacknowledgedAlarms.value.length);

  // Today's alarms
  const todayAlarms = computed(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return alarmHistory.value.filter(a => new Date(a.timestamp) >= today).length;
  });

  // This month's alarms
  const monthAlarms = computed(() => {
    const firstDay = new Date();
    firstDay.setDate(1);
    firstDay.setHours(0, 0, 0, 0);
    return alarmHistory.value.filter(a => new Date(a.timestamp) >= firstDay).length;
  });

  // Alarms by device
  const alarmsByDevice = computed(() => {
    const byDevice = new Map<string, AlarmPayload[]>();
    alarmList.value.forEach(alarm => {
      const deviceAlarms = byDevice.get(alarm.plcId) || [];
      deviceAlarms.push(alarm);
      byDevice.set(alarm.plcId, deviceAlarms);
    });
    return byDevice;
  });

  // ====== Actions ======

  function addAlarm(alarm: AlarmPayload): void {
    // Add to active alarms
    alarms.value.set(alarm.alarmId, alarm);
    
    // Add to history
    alarmHistory.value.unshift(alarm);
    
    // Trim history if too large
    if (alarmHistory.value.length > maxHistorySize) {
      alarmHistory.value = alarmHistory.value.slice(0, maxHistorySize);
    }
  }

  function updateAlarm(alarmId: string, updates: Partial<AlarmPayload>): void {
    const alarm = alarms.value.get(alarmId);
    if (alarm) {
      const updated = { ...alarm, ...updates };
      alarms.value.set(alarmId, updated);
      
      // If cleared, move to history only
      if (updates.state === 'CLEARED') {
        setTimeout(() => {
          alarms.value.delete(alarmId);
        }, 5000); // Keep visible for 5 seconds before removing
      }
    }
  }

  function acknowledgeAlarm(alarmId: string, operator?: string): void {
    updateAlarm(alarmId, {
      ack: true,
      ackedBy: operator || 'SYSTEM',
      ackedAt: new Date().toISOString(),
      state: 'ACKNOWLEDGED',
    });
  }

  function acknowledgeAll(operator?: string): void {
    unacknowledgedAlarms.value.forEach(alarm => {
      acknowledgeAlarm(alarm.alarmId, operator);
    });
  }

  function clearAlarm(alarmId: string): void {
    updateAlarm(alarmId, { state: 'CLEARED' });
  }

  function removeAlarm(alarmId: string): void {
    alarms.value.delete(alarmId);
  }

  function getAlarmsByPriority(priority: AlarmPriority): AlarmPayload[] {
    return activeAlarms.value.filter(a => a.priority === priority);
  }

  function getAlarmsByDevice(deviceId: string): AlarmPayload[] {
    return alarmsByDevice.value.get(deviceId) || [];
  }

  // ====== MQTT Integration ======

  function initializeMQTT(): void {
    const mqtt = getMQTTService();
    
    mqtt.onAlarm((topic, payload) => {
      if (payload.state === 'ACTIVE') {
        addAlarm(payload);
      } else if (payload.state === 'CLEARED') {
        clearAlarm(payload.alarmId);
      }
    });
    
    // Subscribe to all alarms
    mqtt.subscribeToAlarms();
  }

  // ====== Mock Data for Demo ======

  function loadMockAlarms(): void {
    const now = Date.now();
    const mockAlarms: AlarmPayload[] = [];
    
    // Generate sample alarms
    for (let i = 1; i <= 15; i++) {
      const priorities: AlarmPriority[] = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'];
      const priority = priorities[i % 4];
      
      mockAlarms.push({
        alarmId: `ALM-${String(i).padStart(4, '0')}`,
        plcId: `plc0${(i % 4) + 1}`,
        tag: {
          name: `监控点${i}`,
          address: `HR4000${i}`,
        },
        value: 90 + Math.random() * 20,
        limit: 90,
        limitType: 'HIGH',
        priority,
        state: 'ACTIVE',
        ack: false,
        timestamp: new Date(now - i * 10000).toISOString(),
        message: `设备${i}: 监控点${i}数值过高`,
        area: `line${(i % 3) + 1}`,
        machine: `machine${i}`,
      });
    }

    mockAlarms.forEach(alarm => addAlarm(alarm));
  }

  // Calculate yesterday comparison
  const yesterdayComparison = computed(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    
    const yesterdayEnd = new Date(today);
    
    const yesterdayAlarms = alarmHistory.value.filter(a => {
      const date = new Date(a.timestamp);
      return date >= yesterday && date < yesterdayEnd;
    }).length;

    if (yesterdayAlarms === 0) return null;
    
    const diff = todayAlarms.value - yesterdayAlarms;
    return (diff / yesterdayAlarms) * 100;
  });

  return {
    // State
    alarms,
    alarmHistory,
    loading,
    
    // Getters
    alarmList,
    activeAlarms,
    unacknowledgedAlarms,
    criticalAlarms,
    highAlarms,
    mediumAlarms,
    lowAlarms,
    totalActiveAlarms,
    totalUnacknowledged,
    todayAlarms,
    monthAlarms,
    alarmsByDevice,
    yesterdayComparison,
    
    // Actions
    addAlarm,
    updateAlarm,
    acknowledgeAlarm,
    acknowledgeAll,
    clearAlarm,
    removeAlarm,
    getAlarmsByPriority,
    getAlarmsByDevice,
    initializeMQTT,
    loadMockAlarms,
  };
});
