// ============================================
// SCADA WECON - Dashboard Routes
// ============================================

import express from 'express';
import { db } from '../database.js';
import { authMiddleware } from './auth.js';

const router = express.Router();

// GET /api/dashboard/overview - Get overview statistics
router.get('/overview', authMiddleware, (req, res) => {
  try {
    // Device statistics
    const deviceStats = {
      total: db.prepare('SELECT COUNT(*) as count FROM devices').get().count,
      online: db.prepare("SELECT COUNT(*) as count FROM devices WHERE status = 'ONLINE'").get().count,
      offline: db.prepare("SELECT COUNT(*) as count FROM devices WHERE status = 'OFFLINE'").get().count,
      warning: db.prepare("SELECT COUNT(*) as count FROM devices WHERE status = 'WARNING'").get().count
    };

    // Alarm statistics
    const alarmStats = {
      total: db.prepare('SELECT COUNT(*) as count FROM alarms').get().count,
      active: db.prepare("SELECT COUNT(*) as count FROM alarms WHERE status = 'ACTIVE'").get().count,
      critical: db.prepare("SELECT COUNT(*) as count FROM alarms WHERE priority = 'CRITICAL' AND status = 'ACTIVE'").get().count,
      high: db.prepare("SELECT COUNT(*) as count FROM alarms WHERE priority = 'HIGH' AND status = 'ACTIVE'").get().count,
      today: db.prepare("SELECT COUNT(*) as count FROM alarms WHERE date(timestamp) = date('now')").get().count
    };

    // Tag statistics
    const tagStats = {
      total: db.prepare('SELECT COUNT(*) as count FROM tags').get().count,
      withAlarms: db.prepare('SELECT COUNT(*) as count FROM tags WHERE alarm_enabled = 1').get().count
    };

    // Telemetry statistics
    const telemetryStats = {
      total: db.prepare('SELECT COUNT(*) as count FROM telemetry').get().count,
      today: db.prepare("SELECT COUNT(*) as count FROM telemetry WHERE date(timestamp) = date('now')").get().count,
      lastHour: db.prepare("SELECT COUNT(*) as count FROM telemetry WHERE timestamp >= datetime('now', '-1 hour')").get().count
    };

    // Get announcements
    const announcements = db.prepare(`
      SELECT * FROM announcements 
      WHERE active = 1 
      AND (expires_at IS NULL OR expires_at > datetime('now'))
      ORDER BY created_at DESC
      LIMIT 5
    `).all();

    // Recent alarms
    const recentAlarms = db.prepare(`
      SELECT * FROM alarms 
      ORDER BY timestamp DESC 
      LIMIT 10
    `).all();

    // Device list with status
    const devices = db.prepare(`
      SELECT id, name, type, model, status, last_seen, ip_address 
      FROM devices 
      ORDER BY 
        CASE status 
          WHEN 'OFFLINE' THEN 1 
          WHEN 'WARNING' THEN 2 
          WHEN 'ONLINE' THEN 3 
        END,
        last_seen DESC
    `).all();

    res.json({
      success: true,
      data: {
        devices: deviceStats,
        alarms: alarmStats,
        tags: tagStats,
        telemetry: telemetryStats,
        announcements,
        recentAlarms,
        deviceList: devices
      }
    });
  } catch (err) {
    console.error('Get dashboard overview error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/dashboard/widgets - Get dashboard widget data
router.get('/widgets', authMiddleware, (req, res) => {
  try {
    // Devices by type
    const devicesByType = db.prepare(`
      SELECT type, COUNT(*) as count 
      FROM devices 
      GROUP BY type
    `).all();

    // Alarms by priority (active only)
    const alarmsByPriority = db.prepare(`
      SELECT priority, COUNT(*) as count 
      FROM alarms 
      WHERE status = 'ACTIVE'
      GROUP BY priority
    `).all();

    // Alarms trend (last 7 days)
    const alarmsTrend = db.prepare(`
      SELECT date(timestamp) as date, COUNT(*) as count
      FROM alarms
      WHERE timestamp >= date('now', '-7 days')
      GROUP BY date(timestamp)
      ORDER BY date ASC
    `).all();

    // Device status timeline
    const deviceStatusHistory = db.prepare(`
      SELECT 
        strftime('%H:00', timestamp) as hour,
        SUM(CASE WHEN quality = 'GOOD' THEN 1 ELSE 0 END) as good,
        SUM(CASE WHEN quality != 'GOOD' THEN 1 ELSE 0 END) as bad
      FROM telemetry
      WHERE timestamp >= datetime('now', '-24 hours')
      GROUP BY strftime('%H', timestamp)
      ORDER BY hour ASC
    `).all();

    // Top devices by telemetry count
    const topDevices = db.prepare(`
      SELECT device_id, COUNT(*) as count
      FROM telemetry
      WHERE timestamp >= datetime('now', '-24 hours')
      GROUP BY device_id
      ORDER BY count DESC
      LIMIT 10
    `).all();

    res.json({
      success: true,
      data: {
        devicesByType,
        alarmsByPriority,
        alarmsTrend,
        deviceStatusHistory,
        topDevices
      }
    });
  } catch (err) {
    console.error('Get widgets error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/dashboard/system - Get system status
router.get('/system', authMiddleware, (req, res) => {
  try {
    const memUsage = process.memoryUsage();
    const uptime = process.uptime();

    // Database size
    const dbSize = db.prepare("SELECT page_count * page_size as size FROM pragma_page_count(), pragma_page_size()").get();

    // Table row counts
    const tables = {
      devices: db.prepare('SELECT COUNT(*) as count FROM devices').get().count,
      tags: db.prepare('SELECT COUNT(*) as count FROM tags').get().count,
      telemetry: db.prepare('SELECT COUNT(*) as count FROM telemetry').get().count,
      alarms: db.prepare('SELECT COUNT(*) as count FROM alarms').get().count,
      users: db.prepare('SELECT COUNT(*) as count FROM users').get().count
    };

    res.json({
      success: true,
      data: {
        server: {
          uptime: Math.floor(uptime),
          uptimeFormatted: formatUptime(uptime),
          memory: {
            heapUsed: Math.round(memUsage.heapUsed / 1024 / 1024),
            heapTotal: Math.round(memUsage.heapTotal / 1024 / 1024),
            rss: Math.round(memUsage.rss / 1024 / 1024)
          },
          nodeVersion: process.version
        },
        database: {
          size: Math.round((dbSize?.size || 0) / 1024),
          tables
        },
        mqtt: {
          connected: true,
          tcpPort: process.env.MQTT_PORT || 1883,
          wsPort: process.env.MQTT_WS_PORT || 8083
        }
      }
    });
  } catch (err) {
    console.error('Get system status error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/dashboard/live - Get live data for real-time dashboard
router.get('/live', authMiddleware, (req, res) => {
  try {
    // Get all online devices with their latest tag values
    const devices = db.prepare(`
      SELECT d.*, 
        (SELECT COUNT(*) FROM tags WHERE device_id = d.id) as tag_count
      FROM devices d
      WHERE status = 'ONLINE'
    `).all();

    // Get latest telemetry for each device
    const liveData = devices.map(device => {
      const latestTags = db.prepare(`
        SELECT t1.tag_name, t1.value, t1.quality, t1.timestamp
        FROM telemetry t1
        INNER JOIN (
          SELECT tag_name, MAX(timestamp) as max_ts
          FROM telemetry
          WHERE device_id = ?
          GROUP BY tag_name
        ) t2 ON t1.tag_name = t2.tag_name AND t1.timestamp = t2.max_ts
        WHERE t1.device_id = ?
      `).all(device.id, device.id);

      return {
        ...device,
        tags: latestTags.reduce((acc, tag) => {
          acc[tag.tag_name] = {
            value: tag.value,
            quality: tag.quality,
            timestamp: tag.timestamp
          };
          return acc;
        }, {})
      };
    });

    // Active alarms
    const activeAlarms = db.prepare(`
      SELECT * FROM alarms 
      WHERE status = 'ACTIVE'
      ORDER BY 
        CASE priority 
          WHEN 'CRITICAL' THEN 1 
          WHEN 'HIGH' THEN 2 
          WHEN 'MEDIUM' THEN 3 
          WHEN 'LOW' THEN 4 
        END,
        timestamp DESC
      LIMIT 20
    `).all();

    res.json({
      success: true,
      data: {
        devices: liveData,
        activeAlarms,
        timestamp: new Date().toISOString()
      }
    });
  } catch (err) {
    console.error('Get live data error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/dashboard/announcements - Get announcements
router.get('/announcements', authMiddleware, (req, res) => {
  try {
    const announcements = db.prepare(`
      SELECT * FROM announcements 
      WHERE active = 1 
      AND (expires_at IS NULL OR expires_at > datetime('now'))
      ORDER BY created_at DESC
    `).all();

    res.json({ success: true, data: announcements });
  } catch (err) {
    console.error('Get announcements error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/dashboard/announcements - Create announcement
router.post('/announcements', authMiddleware, (req, res) => {
  try {
    const { title, content, type = 'info', expiresAt } = req.body;

    if (!title || !content) {
      return res.status(400).json({ error: 'Title and content are required' });
    }

    const result = db.prepare(`
      INSERT INTO announcements (title, content, type, expires_at)
      VALUES (?, ?, ?, ?)
    `).run(title, content, type, expiresAt);

    const announcement = db.prepare('SELECT * FROM announcements WHERE id = ?')
      .get(result.lastInsertRowid);

    res.status(201).json({ success: true, data: announcement });
  } catch (err) {
    console.error('Create announcement error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /api/dashboard/announcements/:id - Delete announcement
router.delete('/announcements/:id', authMiddleware, (req, res) => {
  try {
    const result = db.prepare('DELETE FROM announcements WHERE id = ?')
      .run(req.params.id);

    if (result.changes === 0) {
      return res.status(404).json({ error: 'Announcement not found' });
    }

    res.json({ success: true, message: 'Announcement deleted' });
  } catch (err) {
    console.error('Delete announcement error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Helper function to format uptime
function formatUptime(seconds) {
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);

  const parts = [];
  if (days > 0) parts.push(`${days}d`);
  if (hours > 0) parts.push(`${hours}h`);
  if (minutes > 0) parts.push(`${minutes}m`);
  if (secs > 0) parts.push(`${secs}s`);

  return parts.join(' ') || '0s';
}

export default router;
