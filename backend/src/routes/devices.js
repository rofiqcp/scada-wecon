// ============================================
// SCADA WECON - Devices Routes
// ============================================

import express from 'express';
import { db } from '../database.js';
import { authMiddleware } from './auth.js';
import { publishMessage } from '../mqtt/broker.js';

const router = express.Router();

// GET /api/devices - Get all devices
router.get('/', authMiddleware, (req, res) => {
  try {
    const { status, type, search, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    let query = 'SELECT * FROM devices WHERE 1=1';
    const params = [];

    if (status) {
      query += ' AND status = ?';
      params.push(status);
    }

    if (type) {
      query += ' AND type = ?';
      params.push(type);
    }

    if (search) {
      query += ' AND (name LIKE ? OR id LIKE ? OR model LIKE ?)';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    // Get total count
    const countQuery = query.replace('SELECT *', 'SELECT COUNT(*) as total');
    const total = db.prepare(countQuery).get(...params).total;

    // Get paginated results
    query += ' ORDER BY last_seen DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), parseInt(offset));

    const devices = db.prepare(query).all(...params);

    // Get tag count for each device
    const devicesWithTags = devices.map(device => {
      const tagCount = db.prepare('SELECT COUNT(*) as count FROM tags WHERE device_id = ?')
        .get(device.id).count;
      return { ...device, tagCount };
    });

    res.json({
      success: true,
      data: {
        devices: devicesWithTags,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });
  } catch (err) {
    console.error('Get devices error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/devices/stats - Get device statistics
router.get('/stats', authMiddleware, (req, res) => {
  try {
    const stats = {
      total: db.prepare('SELECT COUNT(*) as count FROM devices').get().count,
      online: db.prepare("SELECT COUNT(*) as count FROM devices WHERE status = 'ONLINE'").get().count,
      offline: db.prepare("SELECT COUNT(*) as count FROM devices WHERE status = 'OFFLINE'").get().count,
      warning: db.prepare("SELECT COUNT(*) as count FROM devices WHERE status = 'WARNING'").get().count,
      byType: db.prepare('SELECT type, COUNT(*) as count FROM devices GROUP BY type').all(),
      byModel: db.prepare('SELECT model, COUNT(*) as count FROM devices GROUP BY model').all()
    };

    res.json({ success: true, data: stats });
  } catch (err) {
    console.error('Get device stats error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/devices/:id - Get device by ID
router.get('/:id', authMiddleware, (req, res) => {
  try {
    const device = db.prepare('SELECT * FROM devices WHERE id = ?').get(req.params.id);

    if (!device) {
      return res.status(404).json({ error: 'Device not found' });
    }

    // Get tags for this device
    const tags = db.prepare('SELECT * FROM tags WHERE device_id = ? ORDER BY name').all(device.id);

    // Get recent telemetry
    const recentTelemetry = db.prepare(`
      SELECT * FROM telemetry 
      WHERE device_id = ? 
      ORDER BY timestamp DESC 
      LIMIT 100
    `).all(device.id);

    // Get active alarms
    const activeAlarms = db.prepare(`
      SELECT * FROM alarms 
      WHERE device_id = ? AND status = 'ACTIVE'
      ORDER BY timestamp DESC
    `).all(device.id);

    res.json({
      success: true,
      data: {
        ...device,
        tags,
        recentTelemetry,
        activeAlarms
      }
    });
  } catch (err) {
    console.error('Get device error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/devices - Create new device
router.post('/', authMiddleware, (req, res) => {
  try {
    const { id, name, type, model, ipAddress, port, description, config } = req.body;

    if (!id || !name) {
      return res.status(400).json({ error: 'Device ID and name are required' });
    }

    // Check if device exists
    const existing = db.prepare('SELECT id FROM devices WHERE id = ?').get(id);
    if (existing) {
      return res.status(400).json({ error: 'Device ID already exists' });
    }

    db.prepare(`
      INSERT INTO devices (id, name, type, model, ip_address, port, description, config, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'OFFLINE')
    `).run(
      id,
      name,
      type || 'PLC',
      model || 'Unknown',
      ipAddress,
      port || 502,
      description,
      config ? JSON.stringify(config) : null
    );

    const device = db.prepare('SELECT * FROM devices WHERE id = ?').get(id);

    res.status(201).json({ success: true, data: device });
  } catch (err) {
    console.error('Create device error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// PUT /api/devices/:id - Update device
router.put('/:id', authMiddleware, (req, res) => {
  try {
    const { name, type, model, ipAddress, port, description, config } = req.body;

    const device = db.prepare('SELECT * FROM devices WHERE id = ?').get(req.params.id);
    if (!device) {
      return res.status(404).json({ error: 'Device not found' });
    }

    db.prepare(`
      UPDATE devices 
      SET name = COALESCE(?, name),
          type = COALESCE(?, type),
          model = COALESCE(?, model),
          ip_address = COALESCE(?, ip_address),
          port = COALESCE(?, port),
          description = COALESCE(?, description),
          config = COALESCE(?, config)
      WHERE id = ?
    `).run(
      name, type, model, ipAddress, port, description,
      config ? JSON.stringify(config) : null,
      req.params.id
    );

    const updated = db.prepare('SELECT * FROM devices WHERE id = ?').get(req.params.id);
    res.json({ success: true, data: updated });
  } catch (err) {
    console.error('Update device error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /api/devices/:id - Delete device
router.delete('/:id', authMiddleware, (req, res) => {
  try {
    const device = db.prepare('SELECT * FROM devices WHERE id = ?').get(req.params.id);
    if (!device) {
      return res.status(404).json({ error: 'Device not found' });
    }

    // Delete related data
    db.prepare('DELETE FROM tags WHERE device_id = ?').run(req.params.id);
    db.prepare('DELETE FROM telemetry WHERE device_id = ?').run(req.params.id);
    db.prepare('DELETE FROM alarms WHERE device_id = ?').run(req.params.id);
    db.prepare('DELETE FROM devices WHERE id = ?').run(req.params.id);

    res.json({ success: true, message: 'Device deleted successfully' });
  } catch (err) {
    console.error('Delete device error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/devices/:id/tags - Add tags to device
router.post('/:id/tags', authMiddleware, (req, res) => {
  try {
    const { tags } = req.body;

    if (!Array.isArray(tags)) {
      return res.status(400).json({ error: 'Tags must be an array' });
    }

    const device = db.prepare('SELECT * FROM devices WHERE id = ?').get(req.params.id);
    if (!device) {
      return res.status(404).json({ error: 'Device not found' });
    }

    const insertTag = db.prepare(`
      INSERT OR REPLACE INTO tags 
      (device_id, name, description, data_type, address, unit, scale, offset, alarm_enabled, alarm_high, alarm_low)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const tag of tags) {
      insertTag.run(
        req.params.id,
        tag.name,
        tag.description,
        tag.dataType || 'FLOAT',
        tag.address,
        tag.unit,
        tag.scale || 1,
        tag.offset || 0,
        tag.alarmEnabled ? 1 : 0,
        tag.alarmHigh,
        tag.alarmLow
      );
    }

    const deviceTags = db.prepare('SELECT * FROM tags WHERE device_id = ?').all(req.params.id);
    res.json({ success: true, data: deviceTags });
  } catch (err) {
    console.error('Add tags error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/devices/:id/command - Send command to device
router.post('/:id/command', authMiddleware, (req, res) => {
  try {
    const { command, params } = req.body;

    const device = db.prepare('SELECT * FROM devices WHERE id = ?').get(req.params.id);
    if (!device) {
      return res.status(404).json({ error: 'Device not found' });
    }

    // Publish command to MQTT
    publishMessage(`wecon/${req.params.id}/command`, {
      command,
      params,
      timestamp: new Date().toISOString(),
      userId: req.user.id
    });

    res.json({
      success: true,
      message: 'Command sent successfully',
      data: { command, deviceId: req.params.id }
    });
  } catch (err) {
    console.error('Send command error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

export default router;
