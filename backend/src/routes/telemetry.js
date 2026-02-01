// ============================================
// SCADA WECON - Telemetry Routes
// ============================================

import express from 'express';
import { db } from '../database.js';
import { authMiddleware } from './auth.js';

const router = express.Router();

// GET /api/telemetry - Get telemetry data
router.get('/', authMiddleware, (req, res) => {
  try {
    const {
      deviceId,
      tagName,
      startTime,
      endTime,
      interval = '1m', // 1m, 5m, 15m, 1h, 1d
      aggregation = 'avg', // avg, min, max, sum, count
      limit = 1000
    } = req.query;

    let query = 'SELECT * FROM telemetry WHERE 1=1';
    const params = [];

    if (deviceId) {
      query += ' AND device_id = ?';
      params.push(deviceId);
    }

    if (tagName) {
      query += ' AND tag_name = ?';
      params.push(tagName);
    }

    if (startTime) {
      query += ' AND timestamp >= ?';
      params.push(startTime);
    }

    if (endTime) {
      query += ' AND timestamp <= ?';
      params.push(endTime);
    }

    query += ' ORDER BY timestamp DESC LIMIT ?';
    params.push(parseInt(limit));

    const telemetry = db.prepare(query).all(...params);

    res.json({
      success: true,
      data: telemetry
    });
  } catch (err) {
    console.error('Get telemetry error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/telemetry/latest - Get latest values for all tags
router.get('/latest', authMiddleware, (req, res) => {
  try {
    const { deviceId } = req.query;

    let query = `
      SELECT t1.* 
      FROM telemetry t1
      INNER JOIN (
        SELECT device_id, tag_name, MAX(timestamp) as max_ts
        FROM telemetry
    `;
    
    const params = [];
    
    if (deviceId) {
      query += ' WHERE device_id = ?';
      params.push(deviceId);
    }
    
    query += `
        GROUP BY device_id, tag_name
      ) t2 ON t1.device_id = t2.device_id 
           AND t1.tag_name = t2.tag_name 
           AND t1.timestamp = t2.max_ts
      ORDER BY t1.device_id, t1.tag_name
    `;

    const latest = db.prepare(query).all(...params);

    // Group by device
    const grouped = latest.reduce((acc, row) => {
      if (!acc[row.device_id]) {
        acc[row.device_id] = {};
      }
      acc[row.device_id][row.tag_name] = {
        value: row.value,
        quality: row.quality,
        timestamp: row.timestamp
      };
      return acc;
    }, {});

    res.json({
      success: true,
      data: grouped
    });
  } catch (err) {
    console.error('Get latest telemetry error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/telemetry/device/:deviceId - Get telemetry for specific device
router.get('/device/:deviceId', authMiddleware, (req, res) => {
  try {
    const { startTime, endTime, tagName, limit = 500 } = req.query;

    let query = 'SELECT * FROM telemetry WHERE device_id = ?';
    const params = [req.params.deviceId];

    if (tagName) {
      query += ' AND tag_name = ?';
      params.push(tagName);
    }

    if (startTime) {
      query += ' AND timestamp >= ?';
      params.push(startTime);
    }

    if (endTime) {
      query += ' AND timestamp <= ?';
      params.push(endTime);
    }

    query += ' ORDER BY timestamp DESC LIMIT ?';
    params.push(parseInt(limit));

    const telemetry = db.prepare(query).all(...params);

    res.json({ success: true, data: telemetry });
  } catch (err) {
    console.error('Get device telemetry error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/telemetry/tag/:deviceId/:tagName - Get telemetry for specific tag
router.get('/tag/:deviceId/:tagName', authMiddleware, (req, res) => {
  try {
    const { startTime, endTime, limit = 1000 } = req.query;

    let query = 'SELECT * FROM telemetry WHERE device_id = ? AND tag_name = ?';
    const params = [req.params.deviceId, req.params.tagName];

    if (startTime) {
      query += ' AND timestamp >= ?';
      params.push(startTime);
    }

    if (endTime) {
      query += ' AND timestamp <= ?';
      params.push(endTime);
    }

    query += ' ORDER BY timestamp DESC LIMIT ?';
    params.push(parseInt(limit));

    const telemetry = db.prepare(query).all(...params);

    // Calculate statistics
    const values = telemetry.map(t => parseFloat(t.value)).filter(v => !isNaN(v));
    const stats = values.length > 0 ? {
      min: Math.min(...values),
      max: Math.max(...values),
      avg: values.reduce((a, b) => a + b, 0) / values.length,
      count: values.length,
      first: telemetry[telemetry.length - 1],
      last: telemetry[0]
    } : null;

    res.json({
      success: true,
      data: {
        telemetry,
        stats
      }
    });
  } catch (err) {
    console.error('Get tag telemetry error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/telemetry/history - Get historical data with aggregation
router.get('/history', authMiddleware, (req, res) => {
  try {
    const {
      deviceId,
      tagName,
      startTime,
      endTime,
      interval = '1h', // 1m, 5m, 15m, 1h, 1d
      aggregation = 'avg'
    } = req.query;

    if (!deviceId || !tagName) {
      return res.status(400).json({ error: 'deviceId and tagName are required' });
    }

    // Get raw data
    let query = 'SELECT * FROM telemetry WHERE device_id = ? AND tag_name = ?';
    const params = [deviceId, tagName];

    if (startTime) {
      query += ' AND timestamp >= ?';
      params.push(startTime);
    }

    if (endTime) {
      query += ' AND timestamp <= ?';
      params.push(endTime);
    }

    query += ' ORDER BY timestamp ASC';

    const rawData = db.prepare(query).all(...params);

    // Parse interval
    const intervalMs = parseInterval(interval);
    
    // Aggregate data
    const aggregated = aggregateData(rawData, intervalMs, aggregation);

    res.json({
      success: true,
      data: {
        deviceId,
        tagName,
        interval,
        aggregation,
        points: aggregated
      }
    });
  } catch (err) {
    console.error('Get history error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/telemetry/realtime - SSE endpoint for real-time data
router.get('/realtime', authMiddleware, (req, res) => {
  const { deviceId } = req.query;

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  // Send initial data
  const latest = getLatestTelemetry(deviceId);
  res.write(`data: ${JSON.stringify({ type: 'initial', data: latest })}\n\n`);

  // Poll for new data every 2 seconds
  const interval = setInterval(() => {
    const data = getLatestTelemetry(deviceId);
    res.write(`data: ${JSON.stringify({ type: 'update', data })}\n\n`);
  }, 2000);

  req.on('close', () => {
    clearInterval(interval);
  });
});

// DELETE /api/telemetry/device/:deviceId - Delete telemetry for device
router.delete('/device/:deviceId', authMiddleware, (req, res) => {
  try {
    const { before } = req.query;

    let query = 'DELETE FROM telemetry WHERE device_id = ?';
    const params = [req.params.deviceId];

    if (before) {
      query += ' AND timestamp < ?';
      params.push(before);
    }

    const result = db.prepare(query).run(...params);

    res.json({
      success: true,
      message: `${result.changes} telemetry records deleted`
    });
  } catch (err) {
    console.error('Delete telemetry error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Helper function to get latest telemetry
function getLatestTelemetry(deviceId) {
  let query = `
    SELECT t1.* 
    FROM telemetry t1
    INNER JOIN (
      SELECT device_id, tag_name, MAX(timestamp) as max_ts
      FROM telemetry
  `;
  
  const params = [];
  
  if (deviceId) {
    query += ' WHERE device_id = ?';
    params.push(deviceId);
  }
  
  query += `
      GROUP BY device_id, tag_name
    ) t2 ON t1.device_id = t2.device_id 
         AND t1.tag_name = t2.tag_name 
         AND t1.timestamp = t2.max_ts
  `;

  return db.prepare(query).all(...params);
}

// Helper function to parse interval string
function parseInterval(interval) {
  const match = interval.match(/^(\d+)([smhd])$/);
  if (!match) return 60000; // default 1 minute

  const value = parseInt(match[1]);
  const unit = match[2];

  switch (unit) {
    case 's': return value * 1000;
    case 'm': return value * 60000;
    case 'h': return value * 3600000;
    case 'd': return value * 86400000;
    default: return 60000;
  }
}

// Helper function to aggregate data
function aggregateData(data, intervalMs, aggregation) {
  if (data.length === 0) return [];

  const buckets = new Map();

  for (const point of data) {
    const ts = new Date(point.timestamp).getTime();
    const bucketKey = Math.floor(ts / intervalMs) * intervalMs;

    if (!buckets.has(bucketKey)) {
      buckets.set(bucketKey, []);
    }
    buckets.get(bucketKey).push(parseFloat(point.value));
  }

  const result = [];
  for (const [timestamp, values] of buckets) {
    let value;
    switch (aggregation) {
      case 'min':
        value = Math.min(...values);
        break;
      case 'max':
        value = Math.max(...values);
        break;
      case 'sum':
        value = values.reduce((a, b) => a + b, 0);
        break;
      case 'count':
        value = values.length;
        break;
      case 'avg':
      default:
        value = values.reduce((a, b) => a + b, 0) / values.length;
    }

    result.push({
      timestamp: new Date(timestamp).toISOString(),
      value: Math.round(value * 100) / 100
    });
  }

  return result.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
}

export default router;
