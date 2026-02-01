// ============================================
// SCADA WECON - Alarms Routes
// ============================================

import express from 'express';
import { db } from '../database.js';
import { authMiddleware } from './auth.js';
import { publishMessage } from '../mqtt/broker.js';

const router = express.Router();

// GET /api/alarms - Get all alarms
router.get('/', authMiddleware, (req, res) => {
  try {
    const { 
      status, 
      priority, 
      deviceId, 
      startDate, 
      endDate, 
      page = 1, 
      limit = 50 
    } = req.query;
    const offset = (page - 1) * limit;

    let query = 'SELECT * FROM alarms WHERE 1=1';
    const params = [];

    if (status) {
      query += ' AND status = ?';
      params.push(status);
    }

    if (priority) {
      query += ' AND priority = ?';
      params.push(priority);
    }

    if (deviceId) {
      query += ' AND device_id = ?';
      params.push(deviceId);
    }

    if (startDate) {
      query += ' AND timestamp >= ?';
      params.push(startDate);
    }

    if (endDate) {
      query += ' AND timestamp <= ?';
      params.push(endDate);
    }

    // Get total count
    const countQuery = query.replace('SELECT *', 'SELECT COUNT(*) as total');
    const total = db.prepare(countQuery).get(...params).total;

    // Get paginated results
    query += ' ORDER BY timestamp DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), parseInt(offset));

    const alarms = db.prepare(query).all(...params);

    res.json({
      success: true,
      data: {
        alarms,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });
  } catch (err) {
    console.error('Get alarms error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/alarms/active - Get active alarms
router.get('/active', authMiddleware, (req, res) => {
  try {
    const alarms = db.prepare(`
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
    `).all();

    res.json({ success: true, data: alarms });
  } catch (err) {
    console.error('Get active alarms error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/alarms/stats - Get alarm statistics
router.get('/stats', authMiddleware, (req, res) => {
  try {
    const stats = {
      total: db.prepare('SELECT COUNT(*) as count FROM alarms').get().count,
      active: db.prepare("SELECT COUNT(*) as count FROM alarms WHERE status = 'ACTIVE'").get().count,
      acknowledged: db.prepare("SELECT COUNT(*) as count FROM alarms WHERE status = 'ACKNOWLEDGED'").get().count,
      resolved: db.prepare("SELECT COUNT(*) as count FROM alarms WHERE status = 'RESOLVED'").get().count,
      byPriority: {
        critical: db.prepare("SELECT COUNT(*) as count FROM alarms WHERE priority = 'CRITICAL' AND status = 'ACTIVE'").get().count,
        high: db.prepare("SELECT COUNT(*) as count FROM alarms WHERE priority = 'HIGH' AND status = 'ACTIVE'").get().count,
        medium: db.prepare("SELECT COUNT(*) as count FROM alarms WHERE priority = 'MEDIUM' AND status = 'ACTIVE'").get().count,
        low: db.prepare("SELECT COUNT(*) as count FROM alarms WHERE priority = 'LOW' AND status = 'ACTIVE'").get().count
      },
      today: db.prepare(`
        SELECT COUNT(*) as count FROM alarms 
        WHERE date(timestamp) = date('now')
      `).get().count,
      thisWeek: db.prepare(`
        SELECT COUNT(*) as count FROM alarms 
        WHERE timestamp >= date('now', '-7 days')
      `).get().count
    };

    res.json({ success: true, data: stats });
  } catch (err) {
    console.error('Get alarm stats error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/alarms/:id - Get alarm by ID
router.get('/:id', authMiddleware, (req, res) => {
  try {
    const alarm = db.prepare('SELECT * FROM alarms WHERE id = ?').get(req.params.id);

    if (!alarm) {
      return res.status(404).json({ error: 'Alarm not found' });
    }

    res.json({ success: true, data: alarm });
  } catch (err) {
    console.error('Get alarm error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// PUT /api/alarms/:id/acknowledge - Acknowledge alarm
router.put('/:id/acknowledge', authMiddleware, (req, res) => {
  try {
    const alarm = db.prepare('SELECT * FROM alarms WHERE id = ?').get(req.params.id);

    if (!alarm) {
      return res.status(404).json({ error: 'Alarm not found' });
    }

    if (alarm.status !== 'ACTIVE') {
      return res.status(400).json({ error: 'Alarm is not active' });
    }

    db.prepare(`
      UPDATE alarms 
      SET status = 'ACKNOWLEDGED', 
          acknowledged_by = ?, 
          acknowledged_at = ?
      WHERE id = ?
    `).run(req.user.username, new Date().toISOString(), req.params.id);

    const updated = db.prepare('SELECT * FROM alarms WHERE id = ?').get(req.params.id);

    // Publish alarm update
    publishMessage('scada/alarms/acknowledged', {
      id: req.params.id,
      acknowledgedBy: req.user.username,
      timestamp: new Date().toISOString()
    });

    res.json({ success: true, data: updated });
  } catch (err) {
    console.error('Acknowledge alarm error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// PUT /api/alarms/:id/resolve - Resolve alarm
router.put('/:id/resolve', authMiddleware, (req, res) => {
  try {
    const { notes } = req.body;
    const alarm = db.prepare('SELECT * FROM alarms WHERE id = ?').get(req.params.id);

    if (!alarm) {
      return res.status(404).json({ error: 'Alarm not found' });
    }

    if (alarm.status === 'RESOLVED') {
      return res.status(400).json({ error: 'Alarm is already resolved' });
    }

    db.prepare(`
      UPDATE alarms 
      SET status = 'RESOLVED', 
          resolved_by = ?, 
          resolved_at = ?,
          notes = ?
      WHERE id = ?
    `).run(req.user.username, new Date().toISOString(), notes, req.params.id);

    const updated = db.prepare('SELECT * FROM alarms WHERE id = ?').get(req.params.id);

    // Publish alarm update
    publishMessage('scada/alarms/resolved', {
      id: req.params.id,
      resolvedBy: req.user.username,
      timestamp: new Date().toISOString()
    });

    res.json({ success: true, data: updated });
  } catch (err) {
    console.error('Resolve alarm error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// PUT /api/alarms/acknowledge-all - Acknowledge all active alarms
router.put('/acknowledge-all', authMiddleware, (req, res) => {
  try {
    const result = db.prepare(`
      UPDATE alarms 
      SET status = 'ACKNOWLEDGED', 
          acknowledged_by = ?, 
          acknowledged_at = ?
      WHERE status = 'ACTIVE'
    `).run(req.user.username, new Date().toISOString());

    // Publish bulk acknowledgement
    publishMessage('scada/alarms/bulk-acknowledged', {
      count: result.changes,
      acknowledgedBy: req.user.username,
      timestamp: new Date().toISOString()
    });

    res.json({
      success: true,
      message: `${result.changes} alarms acknowledged`
    });
  } catch (err) {
    console.error('Acknowledge all alarms error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /api/alarms/:id - Delete alarm
router.delete('/:id', authMiddleware, (req, res) => {
  try {
    const alarm = db.prepare('SELECT * FROM alarms WHERE id = ?').get(req.params.id);

    if (!alarm) {
      return res.status(404).json({ error: 'Alarm not found' });
    }

    db.prepare('DELETE FROM alarms WHERE id = ?').run(req.params.id);

    res.json({ success: true, message: 'Alarm deleted successfully' });
  } catch (err) {
    console.error('Delete alarm error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/alarms/clear-resolved - Clear all resolved alarms
router.post('/clear-resolved', authMiddleware, (req, res) => {
  try {
    const result = db.prepare("DELETE FROM alarms WHERE status = 'RESOLVED'").run();

    res.json({
      success: true,
      message: `${result.changes} resolved alarms cleared`
    });
  } catch (err) {
    console.error('Clear resolved alarms error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

export default router;
