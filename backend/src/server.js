// ============================================
// SCADA WECON Backend - Main Server
// Node.js + Express + Aedes MQTT Broker
// ============================================

import express from 'express';
import cors from 'cors';
import { createServer } from 'http';
import { WebSocketServer } from 'ws';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import fs from 'fs';

// Import modules
import { initDatabase, db } from './database.js';
import { createMQTTBroker, mqttClient } from './mqtt/broker.js';
import { setupMQTTHandlers } from './mqtt/handlers.js';
import authRoutes from './routes/auth.js';
import deviceRoutes from './routes/devices.js';
import alarmRoutes from './routes/alarms.js';
import telemetryRoutes from './routes/telemetry.js';
import dashboardRoutes from './routes/dashboard.js';

// Load environment variables
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Ensure data directory exists
const dataDir = join(__dirname, '..', 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

// Initialize Express
const app = express();
const httpServer = createServer(app);

// Middleware
app.use(cors({
  origin: ['http://localhost:3000', 'http://localhost:5173', 'http://127.0.0.1:3000'],
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request logging
app.use((req, res, next) => {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] ${req.method} ${req.url}`);
  next();
});

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    mqtt: mqttClient?.connected ? 'connected' : 'disconnected'
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/devices', deviceRoutes);
app.use('/api/alarms', alarmRoutes);
app.use('/api/telemetry', telemetryRoutes);
app.use('/api/dashboard', dashboardRoutes);

// Error handler
app.use((err, req, res, next) => {
  console.error('Error:', err.message);
  res.status(err.status || 500).json({
    error: err.message || 'Internal Server Error'
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Not Found' });
});

// Initialize and start server
async function startServer() {
  try {
    // Initialize database
    console.log('📦 Initializing database...');
    initDatabase();
    
    // Create MQTT broker
    console.log('🔌 Starting MQTT broker...');
    const mqttBroker = await createMQTTBroker(httpServer);
    
    // Setup MQTT message handlers
    setupMQTTHandlers();
    
    // Start HTTP server
    const PORT = process.env.PORT || 8080;
    httpServer.listen(PORT, () => {
      console.log('');
      console.log('╔══════════════════════════════════════════════════╗');
      console.log('║         SCADA WECON Backend Server               ║');
      console.log('╠══════════════════════════════════════════════════╣');
      console.log(`║  🌐 HTTP API:    http://localhost:${PORT}           ║`);
      console.log(`║  🔌 MQTT TCP:    mqtt://localhost:${process.env.MQTT_PORT || 1883}          ║`);
      console.log(`║  🔌 MQTT WS:     ws://localhost:${process.env.MQTT_WS_PORT || 8083}            ║`);
      console.log('╠══════════════════════════════════════════════════╣');
      console.log('║  📊 Ready to receive WECON V-Box data            ║');
      console.log('╚══════════════════════════════════════════════════╝');
      console.log('');
    });
    
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
}

// Handle shutdown gracefully
process.on('SIGINT', () => {
  console.log('\n🛑 Shutting down server...');
  httpServer.close(() => {
    console.log('✅ Server closed');
    process.exit(0);
  });
});

startServer();
