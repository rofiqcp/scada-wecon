// ============================================
// SCADA WECON - MQTT Service Module
// Industrial MQTT over WebSocket using mqtt.js
// Broker: EMQX
// ============================================

import mqtt from 'mqtt';
import type { MqttClient, IClientOptions, IClientPublishOptions } from 'mqtt';
import type { TelemetryPayload, AlarmPayload, PLCStatus, CommandPayload } from '@/types/scada';

// ====== MQTT Configuration ======
export interface MQTTConfig {
  brokerUrl: string;
  clientId: string;
  username?: string;
  password?: string;
  keepalive?: number;
  clean?: boolean;
  reconnectPeriod?: number;
  connectTimeout?: number;
}

// ====== Connection Status ======
export type ConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'error';

// ====== Message Handlers ======
export type TelemetryHandler = (topic: string, payload: TelemetryPayload) => void;
export type AlarmHandler = (topic: string, payload: AlarmPayload) => void;
export type StatusHandler = (topic: string, payload: PLCStatus) => void;

// ====== MQTT Service Class ======
export class MQTTService {
  private client: MqttClient | null = null;
  private config: MQTTConfig;
  private status: ConnectionStatus = 'disconnected';
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 10;
  
  // Event handlers
  private telemetryHandlers: TelemetryHandler[] = [];
  private alarmHandlers: AlarmHandler[] = [];
  private statusHandlers: StatusHandler[] = [];
  private statusChangeHandlers: ((status: ConnectionStatus) => void)[] = [];
  
  // Subscribed topics
  private subscribedTopics: Set<string> = new Set();

  constructor(config: MQTTConfig) {
    this.config = {
      keepalive: 60,
      clean: true,
      reconnectPeriod: 5000,
      connectTimeout: 30000,
      ...config,
    };
  }

  // ====== Connection Methods ======
  
  async connect(): Promise<void> {
    if (this.client?.connected) {
      console.warn('[MQTT] Already connected');
      return;
    }

    this.setStatus('connecting');

    const options: IClientOptions = {
      clientId: this.config.clientId,
      keepalive: this.config.keepalive,
      clean: this.config.clean,
      reconnectPeriod: this.config.reconnectPeriod,
      connectTimeout: this.config.connectTimeout,
      username: this.config.username,
      password: this.config.password,
      // WebSocket specific options for browser
      protocol: 'wss',
      protocolVersion: 5,
    };

    return new Promise((resolve, reject) => {
      try {
        this.client = mqtt.connect(this.config.brokerUrl, options);
        
        this.client.on('connect', () => {
          console.log('[MQTT] Connected to broker:', this.config.brokerUrl);
          this.setStatus('connected');
          this.reconnectAttempts = 0;
          
          // Re-subscribe to all topics after reconnect
          this.resubscribeAll();
          resolve();
        });

        this.client.on('message', (topic: string, message: Buffer) => {
          this.handleMessage(topic, message);
        });

        this.client.on('error', (error: Error) => {
          console.error('[MQTT] Connection error:', error);
          this.setStatus('error');
          reject(error);
        });

        this.client.on('close', () => {
          console.log('[MQTT] Connection closed');
          this.setStatus('disconnected');
        });

        this.client.on('reconnect', () => {
          this.reconnectAttempts++;
          console.log(`[MQTT] Reconnecting... Attempt ${this.reconnectAttempts}`);
          this.setStatus('connecting');
          
          if (this.reconnectAttempts >= this.maxReconnectAttempts) {
            console.error('[MQTT] Max reconnect attempts reached');
            this.disconnect();
          }
        });

        this.client.on('offline', () => {
          console.log('[MQTT] Client offline');
          this.setStatus('disconnected');
        });

      } catch (error) {
        console.error('[MQTT] Failed to connect:', error);
        this.setStatus('error');
        reject(error);
      }
    });
  }

  disconnect(): void {
    if (this.client) {
      this.client.end(true);
      this.client = null;
      this.setStatus('disconnected');
      this.subscribedTopics.clear();
      console.log('[MQTT] Disconnected');
    }
  }

  // ====== Status Management ======
  
  private setStatus(status: ConnectionStatus): void {
    this.status = status;
    this.statusChangeHandlers.forEach(handler => handler(status));
  }

  getStatus(): ConnectionStatus {
    return this.status;
  }

  isConnected(): boolean {
    return this.client?.connected ?? false;
  }

  onStatusChange(handler: (status: ConnectionStatus) => void): () => void {
    this.statusChangeHandlers.push(handler);
    return () => {
      this.statusChangeHandlers = this.statusChangeHandlers.filter(h => h !== handler);
    };
  }

  // ====== Subscribe Methods ======
  
  subscribe(topic: string): void {
    if (!this.client?.connected) {
      console.warn('[MQTT] Cannot subscribe - not connected');
      this.subscribedTopics.add(topic); // Queue for later
      return;
    }

    this.client.subscribe(topic, { qos: 1 }, (error) => {
      if (error) {
        console.error(`[MQTT] Subscribe error for ${topic}:`, error);
      } else {
        console.log(`[MQTT] Subscribed to: ${topic}`);
        this.subscribedTopics.add(topic);
      }
    });
  }

  unsubscribe(topic: string): void {
    if (!this.client?.connected) {
      this.subscribedTopics.delete(topic);
      return;
    }

    this.client.unsubscribe(topic, (error) => {
      if (error) {
        console.error(`[MQTT] Unsubscribe error for ${topic}:`, error);
      } else {
        console.log(`[MQTT] Unsubscribed from: ${topic}`);
        this.subscribedTopics.delete(topic);
      }
    });
  }

  private resubscribeAll(): void {
    this.subscribedTopics.forEach(topic => {
      this.client?.subscribe(topic, { qos: 1 });
    });
  }

  // ====== SCADA-Specific Subscribe Methods ======
  
  subscribeToTelemetry(plant?: string, area?: string, machine?: string, plcId?: string): void {
    const topic = this.buildTopic('telemetry', plant, area, machine, plcId);
    this.subscribe(topic);
  }

  subscribeToAlarms(plant?: string, area?: string, machine?: string, plcId?: string): void {
    const topic = this.buildTopic('alarm', plant, area, machine, plcId);
    this.subscribe(topic);
  }

  subscribeToStatus(plant?: string, area?: string, machine?: string, plcId?: string): void {
    const topic = this.buildTopic('status', plant, area, machine, plcId);
    this.subscribe(topic);
  }

  subscribeToAllDevices(): void {
    this.subscribe('wecon/+/+/+/+/telemetry');
    this.subscribe('wecon/+/+/+/+/status');
    this.subscribe('wecon/+/+/+/+/alarm');
  }

  private buildTopic(
    type: 'telemetry' | 'status' | 'alarm' | 'command',
    plant = '+',
    area = '+',
    machine = '+',
    plcId = '+'
  ): string {
    return `wecon/${plant}/${area}/${machine}/${plcId}/${type}`;
  }

  // ====== Publish Methods ======
  
  publish(topic: string, payload: unknown, options?: IClientPublishOptions): void {
    if (!this.client?.connected) {
      console.warn('[MQTT] Cannot publish - not connected');
      return;
    }

    const message = typeof payload === 'string' ? payload : JSON.stringify(payload);
    
    this.client.publish(topic, message, { qos: 1, ...options }, (error) => {
      if (error) {
        console.error(`[MQTT] Publish error:`, error);
      }
    });
  }

  // Send command to PLC
  sendCommand(command: CommandPayload): void {
    const { plcId } = command;
    // Extract topic from plcId or use default pattern
    const topic = `wecon/factory/line1/machine1/${plcId}/command`;
    this.publish(topic, command);
    console.log(`[MQTT] Command sent to ${plcId}:`, command);
  }

  // ====== Message Handlers ======
  
  private handleMessage(topic: string, message: Buffer): void {
    try {
      const payload = JSON.parse(message.toString());
      
      // Route message based on topic type
      if (topic.endsWith('/telemetry')) {
        this.telemetryHandlers.forEach(handler => handler(topic, payload as TelemetryPayload));
      } else if (topic.endsWith('/alarm')) {
        this.alarmHandlers.forEach(handler => handler(topic, payload as AlarmPayload));
      } else if (topic.endsWith('/status')) {
        this.statusHandlers.forEach(handler => handler(topic, payload as PLCStatus));
      }
    } catch (error) {
      console.error('[MQTT] Message parse error:', error);
    }
  }

  // ====== Event Registration ======
  
  onTelemetry(handler: TelemetryHandler): () => void {
    this.telemetryHandlers.push(handler);
    return () => {
      this.telemetryHandlers = this.telemetryHandlers.filter(h => h !== handler);
    };
  }

  onAlarm(handler: AlarmHandler): () => void {
    this.alarmHandlers.push(handler);
    return () => {
      this.alarmHandlers = this.alarmHandlers.filter(h => h !== handler);
    };
  }

  onPLCStatus(handler: StatusHandler): () => void {
    this.statusHandlers.push(handler);
    return () => {
      this.statusHandlers = this.statusHandlers.filter(h => h !== handler);
    };
  }
}

// ====== Singleton Instance ======
let mqttInstance: MQTTService | null = null;

export function getMQTTService(): MQTTService {
  if (!mqttInstance) {
    // Default EMQX configuration
    mqttInstance = new MQTTService({
      brokerUrl: import.meta.env.VITE_MQTT_BROKER_URL || 'wss://broker.emqx.io:8084/mqtt',
      clientId: `scada_wecon_${Date.now()}_${Math.random().toString(16).slice(2, 8)}`,
      username: import.meta.env.VITE_MQTT_USERNAME || undefined,
      password: import.meta.env.VITE_MQTT_PASSWORD || undefined,
    });
  }
  return mqttInstance;
}

export function initMQTTService(config: MQTTConfig): MQTTService {
  mqttInstance = new MQTTService(config);
  return mqttInstance;
}

export default MQTTService;
