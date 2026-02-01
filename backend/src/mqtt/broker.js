// ============================================
// SCADA WECON - MQTT Broker (Aedes)
// ============================================

import Aedes from 'aedes';
import { createServer as createTcpServer } from 'net';
import mqtt from 'mqtt';
import { WebSocketServer } from 'ws';

let aedes = null;
let tcpServer = null;
let wsServer = null;
export let mqttClient = null;

export async function createMQTTBroker(httpServer) {
  return new Promise((resolve, reject) => {
    try {
      // Create Aedes broker
      aedes = new Aedes();
      
      // Create TCP server for MQTT
      const MQTT_PORT = parseInt(process.env.MQTT_PORT) || 1883;
      tcpServer = createTcpServer(aedes.handle);
      
      tcpServer.listen(MQTT_PORT, () => {
        console.log(`  📡 MQTT TCP broker listening on port ${MQTT_PORT}`);
      });

      // Create WebSocket server for MQTT over WS
      const MQTT_WS_PORT = parseInt(process.env.MQTT_WS_PORT) || 8083;
      wsServer = new WebSocketServer({ port: MQTT_WS_PORT });
      
      wsServer.on('connection', (ws, req) => {
        const stream = WebSocketServer.createWebSocketStream(ws);
        aedes.handle(stream);
      });
      
      console.log(`  🌐 MQTT WebSocket broker listening on port ${MQTT_WS_PORT}`);

      // Aedes events
      aedes.on('client', (client) => {
        console.log(`  🔗 Client connected: ${client.id}`);
      });

      aedes.on('clientDisconnect', (client) => {
        console.log(`  🔌 Client disconnected: ${client.id}`);
      });

      aedes.on('publish', (packet, client) => {
        if (client && !packet.topic.startsWith('$')) {
          console.log(`  📨 [${client.id}] ${packet.topic}: ${packet.payload.toString().substring(0, 100)}`);
        }
      });

      aedes.on('subscribe', (subscriptions, client) => {
        console.log(`  📥 [${client.id}] Subscribed: ${subscriptions.map(s => s.topic).join(', ')}`);
      });

      // Create internal MQTT client for server to publish/subscribe
      setTimeout(() => {
        mqttClient = mqtt.connect(`mqtt://localhost:${MQTT_PORT}`, {
          clientId: 'scada-server-internal',
          clean: true
        });

        mqttClient.on('connect', () => {
          console.log('  ✅ Internal MQTT client connected');
          
          // Subscribe to all WECON topics
          mqttClient.subscribe('wecon/#', (err) => {
            if (err) {
              console.error('  ❌ Failed to subscribe:', err);
            } else {
              console.log('  📥 Subscribed to wecon/#');
            }
          });
          
          resolve({ aedes, tcpServer, wsServer, mqttClient });
        });

        mqttClient.on('error', (err) => {
          console.error('  ❌ Internal MQTT client error:', err);
        });
      }, 500);

    } catch (error) {
      reject(error);
    }
  });
}

export function publishMessage(topic, payload, options = {}) {
  if (mqttClient && mqttClient.connected) {
    const message = typeof payload === 'object' ? JSON.stringify(payload) : payload;
    mqttClient.publish(topic, message, { qos: 1, ...options });
  }
}

export function getAedes() {
  return aedes;
}
