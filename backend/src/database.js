// ============================================
// SCADA WECON - Database Module (SQLite)
// ============================================

import Database from 'better-sqlite3';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Ensure data directory exists
const dataDir = join(__dirname, '..', 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = join(dataDir, 'scada.db');
export const db = new Database(dbPath);

// Enable foreign keys
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

export function initDatabase() {
  // Users table
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      email TEXT,
      role TEXT DEFAULT 'operator',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      last_login DATETIME
    )
  `);

  // Devices table (WECON PLCs/V-Box)
  db.exec(`
    CREATE TABLE IF NOT EXISTS devices (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'PLC',
      model TEXT,
      plant TEXT,
      area TEXT,
      ip_address TEXT,
      port INTEGER DEFAULT 502,
      protocol TEXT DEFAULT 'modbus',
      status TEXT DEFAULT 'OFFLINE',
      last_seen DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      config TEXT
    )
  `);

  // Tags/Variables table
  db.exec(`
    CREATE TABLE IF NOT EXISTS tags (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      device_id TEXT NOT NULL,
      name TEXT NOT NULL,
      address TEXT NOT NULL,
      data_type TEXT DEFAULT 'int16',
      description TEXT,
      unit TEXT,
      scale_factor REAL DEFAULT 1.0,
      offset REAL DEFAULT 0,
      min_value REAL,
      max_value REAL,
      alarm_enabled INTEGER DEFAULT 0,
      alarm_high REAL,
      alarm_low REAL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (device_id) REFERENCES devices(id)
    )
  `);

  // Telemetry table (time-series data)
  db.exec(`
    CREATE TABLE IF NOT EXISTS telemetry (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      device_id TEXT NOT NULL,
      tag_name TEXT NOT NULL,
      value REAL NOT NULL,
      quality TEXT DEFAULT 'GOOD',
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (device_id) REFERENCES devices(id)
    )
  `);

  // Create index for faster queries
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_telemetry_device_time 
    ON telemetry(device_id, timestamp DESC)
  `);

  // Alarms table
  db.exec(`
    CREATE TABLE IF NOT EXISTS alarms (
      id TEXT PRIMARY KEY,
      device_id TEXT NOT NULL,
      device_name TEXT,
      tag_name TEXT,
      alarm_type TEXT NOT NULL,
      priority TEXT DEFAULT 'MEDIUM',
      message TEXT NOT NULL,
      value REAL,
      threshold REAL,
      status TEXT DEFAULT 'ACTIVE',
      acknowledged INTEGER DEFAULT 0,
      acknowledged_by TEXT,
      acknowledged_at DATETIME,
      cleared INTEGER DEFAULT 0,
      cleared_at DATETIME,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (device_id) REFERENCES devices(id)
    )
  `);

  // Create index for alarms
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_alarms_status_time 
    ON alarms(status, timestamp DESC)
  `);

  // Announcements table
  db.exec(`
    CREATE TABLE IF NOT EXISTS announcements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      content TEXT,
      type TEXT DEFAULT 'info',
      is_new INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Update logs table
  db.exec(`
    CREATE TABLE IF NOT EXISTS update_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      version TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT,
      is_new INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Insert default admin user
  const adminExists = db.prepare('SELECT id FROM users WHERE username = ?').get('admin');
  if (!adminExists) {
    // Using bcryptjs hash of 'admin123' - pre-computed for sync operation
    const hashedPassword = '$2a$10$sJnyC2eF/FEhTikHC.XysetuTx7yxWezYpoemXc1CME8ubeXvggl.';
    db.prepare(`
      INSERT INTO users (username, password, email, role)
      VALUES (?, ?, ?, ?)
    `).run('admin', hashedPassword, 'admin@wecon.local', 'admin');
  }

  // Insert sample devices
  const devicesExist = db.prepare('SELECT COUNT(*) as count FROM devices').get();
  if (devicesExist.count === 0) {
    const insertDevice = db.prepare(`
      INSERT INTO devices (id, name, type, model, plant, area, ip_address, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    insertDevice.run('PLC-001', 'Main PLC', 'PLC', 'LX5V-1616MT', 'Plant-A', 'Production', '192.168.1.100', 'ONLINE');
    insertDevice.run('PLC-002', 'Pump Control', 'PLC', 'LX3V-0806MT', 'Plant-A', 'Utilities', '192.168.1.101', 'ONLINE');
    insertDevice.run('PLC-003', 'Motor Drive', 'PLC', 'LX5V-2424MT', 'Plant-A', 'Assembly', '192.168.1.102', 'OFFLINE');
    insertDevice.run('VBOX-001', 'V-Box Gateway', 'Gateway', 'V-BOX', 'Plant-A', 'Control Room', '192.168.1.200', 'ONLINE');
  }

  // Insert sample tags
  const tagsExist = db.prepare('SELECT COUNT(*) as count FROM tags').get();
  if (tagsExist.count === 0) {
    const insertTag = db.prepare(`
      INSERT INTO tags (device_id, name, address, data_type, description, unit, alarm_enabled, alarm_high, alarm_low)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    // PLC-001 tags
    insertTag.run('PLC-001', 'Temperature', 'D100', 'int16', 'Process Temperature', '°C', 1, 80, 10);
    insertTag.run('PLC-001', 'Pressure', 'D102', 'int16', 'Process Pressure', 'bar', 1, 10, 0.5);
    insertTag.run('PLC-001', 'FlowRate', 'D104', 'int16', 'Flow Rate', 'm³/h', 1, 100, 5);
    insertTag.run('PLC-001', 'Level', 'D106', 'int16', 'Tank Level', '%', 1, 95, 5);
    
    // PLC-002 tags
    insertTag.run('PLC-002', 'Pump1_Running', 'M0', 'bool', 'Pump 1 Running Status', '', 0, null, null);
    insertTag.run('PLC-002', 'Pump2_Running', 'M1', 'bool', 'Pump 2 Running Status', '', 0, null, null);
    insertTag.run('PLC-002', 'Pump1_Speed', 'D200', 'int16', 'Pump 1 Speed', 'RPM', 1, 3000, 0);
    insertTag.run('PLC-002', 'Pump2_Speed', 'D202', 'int16', 'Pump 2 Speed', 'RPM', 1, 3000, 0);
  }

  // Insert sample announcements
  const announcementsExist = db.prepare('SELECT COUNT(*) as count FROM announcements').get();
  if (announcementsExist.count === 0) {
    const insertAnnouncement = db.prepare(`
      INSERT INTO announcements (title, content, type, is_new, created_at)
      VALUES (?, ?, ?, ?, ?)
    `);
    
    insertAnnouncement.run('V-NET System Optimization & Upgrade', 'System performance improvements and bug fixes', 'info', 1, '2025-11-12 09:31:48');
    insertAnnouncement.run('V-NET System Optimization & Upgrade', 'New features added for device management', 'info', 0, '2025-09-22 16:27:07');
    insertAnnouncement.run('V-NET System Optimization & Upgrade', 'Security updates applied', 'info', 0, '2025-08-08 08:37:15');
    insertAnnouncement.run('V-NET System Optimization & Upgrade', 'Database optimization completed', 'info', 0, '2025-07-17 09:59:46');
    insertAnnouncement.run('V-NET System Optimization&Upgrade', 'System maintenance completed', 'info', 0, '2025-07-01 09:58:18');
  }

  // Insert sample update logs
  const updateLogsExist = db.prepare('SELECT COUNT(*) as count FROM update_logs').get();
  if (updateLogsExist.count === 0) {
    const insertUpdateLog = db.prepare(`
      INSERT INTO update_logs (version, title, description, is_new, created_at)
      VALUES (?, ?, ?, ?, ?)
    `);
    
    insertUpdateLog.run('v3.4.0', 'Version update: [v3.4.0] Account multi-device login list', 'Support the allocation of equipment monitoring points', 1, '2025-11-13');
    insertUpdateLog.run('v3.1.7', 'Version update: [v3.1.7] Support for allocating device monitoring points', 'Engineer account improvements', 0, '2025-09-25');
    insertUpdateLog.run('v3.1.6', 'Version update: [v3.1.6] Device template supports displaying synced device list', 'Customer center search improvements', 0, '2025-08-26');
    insertUpdateLog.run('v3.1.3', 'Version update: [v3.1.3] Edge computing function optimization', 'Performance improvements', 0, '2025-07-17');
  }

  console.log('✅ Database initialized successfully');
}

export default db;
