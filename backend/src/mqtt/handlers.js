// ============================================
// SCADA WECON - MQTT Message Handlers
// ============================================

import { mqttClient, publishMessage } from './broker.js';
import { db } from '../database.js';
import { v4 as uuidv4 } from 'uuid';

// Store connected clients info
const connectedDevices = new Map();

export function setupMQTTHandlers() {
  if (!mqttClient) {
    setTimeout(setupMQTTHandlers, 1000);
    return;
  }

  mqttClient.on('message', (topic, message) => {
    try {
      const payload = JSON.parse(message.toString());
      handleMQTTMessage(topic, payload);
    } catch (err) {
      // Non-JSON message, handle as string
      handleMQTTMessage(topic, message.toString());
    }
  });

  console.log('  ✅ MQTT message handlers initialized');
}

function handleMQTTMessage(topic, payload) {
  const topicParts = topic.split('/');
  
  // Topic pattern: wecon/{plant}/{area}/{device}/{type}
  // or: wecon/{deviceId}/{type}
  if (topicParts[0] !== 'wecon') return;

  if (topicParts.length === 3) {
    // Simple topic: wecon/{deviceId}/{type}
    const [, deviceId, msgType] = topicParts;
    processMessage(deviceId, msgType, payload);
  } else if (topicParts.length >= 5) {
    // Full topic: wecon/{plant}/{area}/{device}/{type}
    const [, plant, area, device, msgType] = topicParts;
    const deviceId = `${plant}-${area}-${device}`;
    processMessage(deviceId, msgType, payload, { plant, area, device });
  }
}

function processMessage(deviceId, msgType, payload, metadata = {}) {
  switch (msgType) {
    case 'telemetry':
      handleTelemetry(deviceId, payload);
      break;
    case 'status':
      handleStatus(deviceId, payload);
      break;
    case 'alarm':
      handleAlarm(deviceId, payload);
      break;
    case 'heartbeat':
      handleHeartbeat(deviceId, payload);
      break;
    default:
      console.log(`  ⚠️ Unknown message type: ${msgType}`);
  }
}

function handleTelemetry(deviceId, payload) {
  const { tags, timestamp } = payload;
  
  if (!tags || !Array.isArray(tags)) return;

  const insertTelemetry = db.prepare(`
    INSERT INTO telemetry (device_id, tag_name, value, quality, timestamp)
    VALUES (?, ?, ?, ?, ?)
  `);

  const updateDevice = db.prepare(`
    UPDATE devices SET status = 'ONLINE', last_seen = ? WHERE id = ?
  `);

  const ts = timestamp || new Date().toISOString();

  // Update device status
  updateDevice.run(ts, deviceId);

  // Insert telemetry data
  for (const tag of tags) {
    try {
      insertTelemetry.run(
        deviceId,
        tag.tagId || tag.name,
        tag.value,
        tag.quality || 'GOOD',
        ts
      );

      // Check for alarms
      checkTagAlarm(deviceId, tag);
    } catch (err) {
      // Ignore duplicate or error
    }
  }

  // Keep only last 10000 records per device (data retention)
  db.prepare(`
    DELETE FROM telemetry 
    WHERE device_id = ? AND id NOT IN (
      SELECT id FROM telemetry WHERE device_id = ? ORDER BY timestamp DESC LIMIT 10000
    )
  `).run(deviceId, deviceId);
}

function handleStatus(deviceId, payload) {
  const { status, ip, model, firmware } = payload;
  
  const updateDevice = db.prepare(`
    UPDATE devices 
    SET status = ?, last_seen = ?, 
        ip_address = COALESCE(?, ip_address),
        model = COALESCE(?, model)
    WHERE id = ?
  `);

  updateDevice.run(
    status || 'ONLINE',
    new Date().toISOString(),
    ip,
    model,
    deviceId
  );

  // If device doesn't exist, create it
  const device = db.prepare('SELECT id FROM devices WHERE id = ?').get(deviceId);
  if (!device) {
    db.prepare(`
      INSERT INTO devices (id, name, type, model, status, ip_address, last_seen)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      deviceId,
      payload.name || deviceId,
      payload.type || 'PLC',
      model || 'Unknown',
      status || 'ONLINE',
      ip,
      new Date().toISOString()
    );
  }
}

function handleAlarm(deviceId, payload) {
  const {
    alarmId,
    tagName,
    alarmType,
    priority,
    message,
    value,
    threshold,
    timestamp
  } = payload;

  const id = alarmId || uuidv4();
  const device = db.prepare('SELECT name FROM devices WHERE id = ?').get(deviceId);

  // Check if alarm already exists
  const existing = db.prepare('SELECT id FROM alarms WHERE id = ?').get(id);
  
  if (!existing) {
    db.prepare(`
      INSERT INTO alarms (id, device_id, device_name, tag_name, alarm_type, priority, message, value, threshold, timestamp)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      deviceId,
      device?.name || deviceId,
      tagName,
      alarmType || 'HIGH',
      priority || 'MEDIUM',
      message,
      value,
      threshold,
      timestamp || new Date().toISOString()
    );

    // Publish alarm notification
    publishMessage('scada/alarms/new', {
      id,
      deviceId,
      deviceName: device?.name || deviceId,
      tagName,
      priority,
      message,
      timestamp: timestamp || new Date().toISOString()
    });
  }
}

function handleHeartbeat(deviceId, payload) {
  const updateDevice = db.prepare(`
    UPDATE devices SET status = 'ONLINE', last_seen = ? WHERE id = ?
  `);
  updateDevice.run(new Date().toISOString(), deviceId);
  
  connectedDevices.set(deviceId, {
    lastHeartbeat: Date.now(),
    ...payload
  });
}

function checkTagAlarm(deviceId, tag) {
  const tagConfig = db.prepare(`
    SELECT * FROM tags WHERE device_id = ? AND name = ? AND alarm_enabled = 1
  `).get(deviceId, tag.tagId || tag.name);

  if (!tagConfig) return;

  const value = parseFloat(tag.value);
  let alarmType = null;
  let threshold = null;
  let message = null;

  if (tagConfig.alarm_high !== null && value > tagConfig.alarm_high) {
    alarmType = 'HIGH';
    threshold = tagConfig.alarm_high;
    message = `${tag.tagId || tag.name} value (${value}) exceeds high limit (${threshold})`;
  } else if (tagConfig.alarm_low !== null && value < tagConfig.alarm_low) {
    alarmType = 'LOW';
    threshold = tagConfig.alarm_low;
    message = `${tag.tagId || tag.name} value (${value}) below low limit (${threshold})`;
  }

  if (alarmType) {
    handleAlarm(deviceId, {
      tagName: tag.tagId || tag.name,
      alarmType,
      priority: alarmType === 'HIGH' ? 'HIGH' : 'MEDIUM',
      message,
      value,
      threshold
    });
  }
}

// Check for offline devices periodically
setInterval(() => {
  const threshold = Date.now() - 60000; // 1 minute timeout
  
  db.prepare(`
    UPDATE devices SET status = 'OFFLINE'
    WHERE status = 'ONLINE' 
    AND datetime(last_seen) < datetime(?, 'unixepoch')
  `).run(Math.floor(threshold / 1000));
  
  // Clean up old connected devices
  for (const [deviceId, info] of connectedDevices) {
    if (info.lastHeartbeat < threshold) {
      connectedDevices.delete(deviceId);
    }
  }
}, 30000);

export function getConnectedDevices() {
  return Array.from(connectedDevices.entries());
}
