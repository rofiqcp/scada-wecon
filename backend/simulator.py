#!/usr/bin/env python3
"""
============================================
WECON V-Box MQTT Simulator
Simulates WECON V-Box edge devices sending data to SCADA backend
============================================

This simulator creates virtual WECON V-Box devices that:
1. Send periodic telemetry data (temperature, pressure, flow, level)
2. Send heartbeat/status updates
3. Generate alarms when values exceed thresholds
4. Support PLC tag simulation with realistic data patterns

Usage:
    python simulator.py                    # Run with defaults
    python simulator.py --devices 5        # Run with 5 simulated devices
    python simulator.py --interval 2       # Send data every 2 seconds
    python simulator.py --broker localhost # Specify MQTT broker
"""

import json
import random
import time
import math
import argparse
import signal
import sys
from datetime import datetime
from dataclasses import dataclass, asdict
from typing import List, Dict, Optional
import threading

try:
    import paho.mqtt.client as mqtt
except ImportError:
    print("❌ paho-mqtt not installed. Installing...")
    import subprocess
    subprocess.check_call([sys.executable, "-m", "pip", "install", "paho-mqtt"])
    import paho.mqtt.client as mqtt


# ============================================
# Data Models
# ============================================

@dataclass
class Tag:
    """Represents a PLC tag/variable"""
    tagId: str
    name: str
    value: float
    unit: str
    min_val: float
    max_val: float
    alarm_low: Optional[float] = None
    alarm_high: Optional[float] = None
    quality: str = "GOOD"
    
    def to_dict(self):
        return {
            "tagId": self.tagId,
            "name": self.name,
            "value": round(self.value, 2),
            "unit": self.unit,
            "quality": self.quality
        }


@dataclass
class VBoxDevice:
    """Represents a WECON V-Box device"""
    device_id: str
    name: str
    model: str
    ip_address: str
    tags: List[Tag]
    status: str = "ONLINE"
    plant: str = "PLANT1"
    area: str = "AREA1"
    
    def __post_init__(self):
        self.connected = False
        self.last_heartbeat = None


# ============================================
# Tag Templates for Different Machine Types
# ============================================

TAG_TEMPLATES = {
    "pump": [
        {"tagId": "PUMP_STATUS", "name": "Pump Status", "unit": "", "min": 0, "max": 1, "alarm_low": None, "alarm_high": None},
        {"tagId": "PUMP_SPEED", "name": "Pump Speed", "unit": "RPM", "min": 0, "max": 3000, "alarm_low": 100, "alarm_high": 2800},
        {"tagId": "PUMP_FLOW", "name": "Flow Rate", "unit": "m³/h", "min": 0, "max": 500, "alarm_low": 10, "alarm_high": 450},
        {"tagId": "PUMP_PRESSURE", "name": "Discharge Pressure", "unit": "bar", "min": 0, "max": 10, "alarm_low": 0.5, "alarm_high": 9},
        {"tagId": "PUMP_TEMP", "name": "Motor Temperature", "unit": "°C", "min": 20, "max": 100, "alarm_low": None, "alarm_high": 85},
        {"tagId": "PUMP_CURRENT", "name": "Motor Current", "unit": "A", "min": 0, "max": 50, "alarm_low": None, "alarm_high": 45},
        {"tagId": "PUMP_VIBRATION", "name": "Vibration", "unit": "mm/s", "min": 0, "max": 20, "alarm_low": None, "alarm_high": 15},
    ],
    "tank": [
        {"tagId": "TANK_LEVEL", "name": "Tank Level", "unit": "%", "min": 0, "max": 100, "alarm_low": 10, "alarm_high": 95},
        {"tagId": "TANK_TEMP", "name": "Tank Temperature", "unit": "°C", "min": 15, "max": 80, "alarm_low": None, "alarm_high": 70},
        {"tagId": "TANK_PRESSURE", "name": "Tank Pressure", "unit": "kPa", "min": 0, "max": 500, "alarm_low": 50, "alarm_high": 450},
        {"tagId": "TANK_PH", "name": "pH Level", "unit": "pH", "min": 0, "max": 14, "alarm_low": 5, "alarm_high": 9},
        {"tagId": "INLET_VALVE", "name": "Inlet Valve Position", "unit": "%", "min": 0, "max": 100, "alarm_low": None, "alarm_high": None},
        {"tagId": "OUTLET_VALVE", "name": "Outlet Valve Position", "unit": "%", "min": 0, "max": 100, "alarm_low": None, "alarm_high": None},
    ],
    "motor": [
        {"tagId": "MOTOR_STATUS", "name": "Motor Status", "unit": "", "min": 0, "max": 1, "alarm_low": None, "alarm_high": None},
        {"tagId": "MOTOR_SPEED", "name": "Motor Speed", "unit": "RPM", "min": 0, "max": 1800, "alarm_low": 100, "alarm_high": 1750},
        {"tagId": "MOTOR_CURRENT", "name": "Motor Current", "unit": "A", "min": 0, "max": 100, "alarm_low": None, "alarm_high": 90},
        {"tagId": "MOTOR_VOLTAGE", "name": "Motor Voltage", "unit": "V", "min": 350, "max": 420, "alarm_low": 360, "alarm_high": 410},
        {"tagId": "MOTOR_POWER", "name": "Motor Power", "unit": "kW", "min": 0, "max": 75, "alarm_low": None, "alarm_high": 70},
        {"tagId": "MOTOR_TEMP", "name": "Winding Temperature", "unit": "°C", "min": 20, "max": 150, "alarm_low": None, "alarm_high": 130},
        {"tagId": "MOTOR_PF", "name": "Power Factor", "unit": "", "min": 0.5, "max": 1.0, "alarm_low": 0.7, "alarm_high": None},
    ],
    "compressor": [
        {"tagId": "COMP_STATUS", "name": "Compressor Status", "unit": "", "min": 0, "max": 1, "alarm_low": None, "alarm_high": None},
        {"tagId": "COMP_DISCHARGE_P", "name": "Discharge Pressure", "unit": "bar", "min": 0, "max": 15, "alarm_low": 2, "alarm_high": 12},
        {"tagId": "COMP_SUCTION_P", "name": "Suction Pressure", "unit": "bar", "min": 0, "max": 5, "alarm_low": 0.5, "alarm_high": 4},
        {"tagId": "COMP_TEMP", "name": "Discharge Temperature", "unit": "°C", "min": 30, "max": 150, "alarm_low": None, "alarm_high": 120},
        {"tagId": "COMP_OIL_P", "name": "Oil Pressure", "unit": "bar", "min": 0, "max": 8, "alarm_low": 2, "alarm_high": 7},
        {"tagId": "COMP_OIL_TEMP", "name": "Oil Temperature", "unit": "°C", "min": 30, "max": 80, "alarm_low": None, "alarm_high": 70},
        {"tagId": "COMP_HOURS", "name": "Running Hours", "unit": "h", "min": 0, "max": 99999, "alarm_low": None, "alarm_high": None},
    ],
    "conveyor": [
        {"tagId": "CONV_STATUS", "name": "Conveyor Status", "unit": "", "min": 0, "max": 1, "alarm_low": None, "alarm_high": None},
        {"tagId": "CONV_SPEED", "name": "Belt Speed", "unit": "m/min", "min": 0, "max": 60, "alarm_low": 5, "alarm_high": 55},
        {"tagId": "CONV_LOAD", "name": "Belt Load", "unit": "%", "min": 0, "max": 100, "alarm_low": None, "alarm_high": 90},
        {"tagId": "CONV_TENSION", "name": "Belt Tension", "unit": "kN", "min": 0, "max": 50, "alarm_low": 5, "alarm_high": 45},
        {"tagId": "CONV_MOTOR_TEMP", "name": "Motor Temperature", "unit": "°C", "min": 20, "max": 100, "alarm_low": None, "alarm_high": 85},
        {"tagId": "CONV_ITEMS", "name": "Items Count", "unit": "pcs", "min": 0, "max": 99999, "alarm_low": None, "alarm_high": None},
    ]
}


# ============================================
# Value Simulator - Generates realistic data patterns
# ============================================

class ValueSimulator:
    """Generates realistic value patterns for industrial equipment"""
    
    def __init__(self):
        self.time_offset = random.random() * 1000
        self.noise_scale = 0.05
        self.trend = 0
        
    def get_value(self, tag: Tag, elapsed_time: float) -> float:
        """Generate a realistic value based on tag type and time"""
        t = elapsed_time + self.time_offset
        
        # Base value in middle of range
        range_val = tag.max_val - tag.min_val
        base = tag.min_val + range_val * 0.5
        
        # Add sinusoidal pattern (simulates process cycles)
        cycle_period = random.uniform(30, 120)  # 30-120 seconds
        cycle_amplitude = range_val * 0.15
        value = base + cycle_amplitude * math.sin(2 * math.pi * t / cycle_period)
        
        # Add noise
        noise = random.gauss(0, range_val * self.noise_scale)
        value += noise
        
        # Add slow drift/trend
        self.trend += random.gauss(0, 0.01)
        self.trend = max(-0.1, min(0.1, self.trend))  # Clamp trend
        value += range_val * self.trend
        
        # Occasionally inject anomalies (5% chance)
        if random.random() < 0.05:
            if random.random() < 0.5:
                # Spike up
                value += range_val * random.uniform(0.1, 0.3)
            else:
                # Spike down
                value -= range_val * random.uniform(0.1, 0.3)
        
        # Clamp to valid range
        value = max(tag.min_val, min(tag.max_val, value))
        
        return round(value, 2)
    
    def get_status_value(self, tag: Tag) -> float:
        """Generate status value (0 or 1) with occasional changes"""
        # 98% chance to stay on, 2% chance to toggle
        if hasattr(self, 'last_status'):
            if random.random() < 0.98:
                return self.last_status
        self.last_status = 1 if random.random() > 0.1 else 0
        return self.last_status


# ============================================
# Main Simulator Class
# ============================================

class WeconVBoxSimulator:
    """Main simulator class that manages multiple V-Box devices"""
    
    def __init__(self, broker: str = "localhost", port: int = 1883, 
                 ws_port: int = 8083, num_devices: int = 4, interval: float = 5.0):
        self.broker = broker
        self.port = port
        self.ws_port = ws_port
        self.num_devices = num_devices
        self.interval = interval
        self.devices: List[VBoxDevice] = []
        self.value_simulators: Dict[str, Dict[str, ValueSimulator]] = {}
        self.running = False
        self.client = None
        self.start_time = time.time()
        
        # Initialize devices
        self._create_devices()
        
    def _create_devices(self):
        """Create simulated V-Box devices with tags"""
        machine_types = list(TAG_TEMPLATES.keys())
        
        device_configs = [
            {"id": "PLC-001", "name": "Pump Station 1", "type": "pump", "plant": "PLANT1", "area": "UTILITY"},
            {"id": "PLC-002", "name": "Storage Tank A", "type": "tank", "plant": "PLANT1", "area": "STORAGE"},
            {"id": "PLC-003", "name": "Motor Control 1", "type": "motor", "plant": "PLANT1", "area": "PROCESS"},
            {"id": "VBOX-001", "name": "Air Compressor", "type": "compressor", "plant": "PLANT1", "area": "UTILITY"},
            {"id": "PLC-004", "name": "Conveyor Line 1", "type": "conveyor", "plant": "PLANT1", "area": "PACKAGING"},
            {"id": "PLC-005", "name": "Pump Station 2", "type": "pump", "plant": "PLANT2", "area": "UTILITY"},
            {"id": "PLC-006", "name": "Storage Tank B", "type": "tank", "plant": "PLANT2", "area": "STORAGE"},
            {"id": "VBOX-002", "name": "Process Motor 2", "type": "motor", "plant": "PLANT2", "area": "PROCESS"},
        ]
        
        for i in range(min(self.num_devices, len(device_configs))):
            config = device_configs[i]
            machine_type = config["type"]
            
            # Create tags from template
            tags = []
            tag_templates = TAG_TEMPLATES[machine_type]
            for template in tag_templates:
                tag = Tag(
                    tagId=f"{config['id']}_{template['tagId']}",
                    name=template["name"],
                    value=0,
                    unit=template["unit"],
                    min_val=template["min"],
                    max_val=template["max"],
                    alarm_low=template["alarm_low"],
                    alarm_high=template["alarm_high"]
                )
                tags.append(tag)
            
            device = VBoxDevice(
                device_id=config["id"],
                name=config["name"],
                model=f"WECON V-Box V2.{random.randint(0, 5)}",
                ip_address=f"192.168.1.{100 + i}",
                tags=tags,
                plant=config["plant"],
                area=config["area"]
            )
            self.devices.append(device)
            
            # Initialize value simulators for each tag
            self.value_simulators[device.device_id] = {}
            for tag in tags:
                self.value_simulators[device.device_id][tag.tagId] = ValueSimulator()
                
        print(f"✅ Created {len(self.devices)} simulated V-Box devices")
        
    def _on_connect(self, client, userdata, flags, rc, properties=None):
        """MQTT connect callback"""
        if rc == 0:
            print(f"✅ Connected to MQTT broker at {self.broker}:{self.port}")
            # Subscribe to command topics
            for device in self.devices:
                client.subscribe(f"wecon/{device.device_id}/command")
                client.subscribe(f"scada/{device.device_id}/command")
        else:
            print(f"❌ Failed to connect, return code: {rc}")
            
    def _on_disconnect(self, client, userdata, rc, properties=None):
        """MQTT disconnect callback"""
        print(f"⚠️ Disconnected from MQTT broker (rc={rc})")
        
    def _on_message(self, client, userdata, msg):
        """Handle incoming MQTT messages (commands from SCADA)"""
        try:
            payload = json.loads(msg.payload.decode())
            device_id = msg.topic.split('/')[1]
            command = payload.get('command')
            
            print(f"📥 Received command for {device_id}: {command}")
            
            # Handle commands
            if command == 'restart':
                print(f"  🔄 Restarting device {device_id}")
            elif command == 'write_tag':
                tag_id = payload.get('tagId')
                value = payload.get('value')
                print(f"  ✏️ Writing {value} to tag {tag_id}")
            elif command == 'read_tags':
                self._send_telemetry(next(d for d in self.devices if d.device_id == device_id))
                
        except Exception as e:
            print(f"❌ Error handling message: {e}")
            
    def connect(self):
        """Connect to MQTT broker"""
        self.client = mqtt.Client(mqtt.CallbackAPIVersion.VERSION2, client_id=f"wecon-simulator-{random.randint(1000, 9999)}")
        self.client.on_connect = self._on_connect
        self.client.on_disconnect = self._on_disconnect
        self.client.on_message = self._on_message
        
        try:
            print(f"🔌 Connecting to MQTT broker at {self.broker}:{self.port}...")
            self.client.connect(self.broker, self.port, 60)
            self.client.loop_start()
            return True
        except Exception as e:
            print(f"❌ Failed to connect to MQTT broker: {e}")
            return False
            
    def _send_telemetry(self, device: VBoxDevice):
        """Send telemetry data for a device"""
        elapsed = time.time() - self.start_time
        
        # Update tag values
        tag_data = []
        alarms = []
        
        for tag in device.tags:
            simulator = self.value_simulators[device.device_id][tag.tagId]
            
            # Generate value based on tag type
            if "STATUS" in tag.tagId:
                tag.value = simulator.get_status_value(tag)
            else:
                tag.value = simulator.get_value(tag, elapsed)
            
            # Check for alarms
            if tag.alarm_high is not None and tag.value > tag.alarm_high:
                tag.quality = "ALARM_HIGH"
                alarms.append({
                    "tagName": tag.tagId,
                    "alarmType": "HIGH",
                    "priority": "HIGH",
                    "message": f"{tag.name} exceeded high limit ({tag.alarm_high} {tag.unit})",
                    "value": tag.value,
                    "threshold": tag.alarm_high
                })
            elif tag.alarm_low is not None and tag.value < tag.alarm_low:
                tag.quality = "ALARM_LOW"
                alarms.append({
                    "tagName": tag.tagId,
                    "alarmType": "LOW",
                    "priority": "MEDIUM",
                    "message": f"{tag.name} below low limit ({tag.alarm_low} {tag.unit})",
                    "value": tag.value,
                    "threshold": tag.alarm_low
                })
            else:
                tag.quality = "GOOD"
                
            tag_data.append(tag.to_dict())
        
        # Publish telemetry
        telemetry_payload = {
            "tags": tag_data,
            "timestamp": datetime.now().isoformat()
        }
        
        topic = f"wecon/{device.device_id}/telemetry"
        self.client.publish(topic, json.dumps(telemetry_payload), qos=1)
        
        # Publish alarms if any
        for alarm in alarms:
            alarm_topic = f"wecon/{device.device_id}/alarm"
            self.client.publish(alarm_topic, json.dumps(alarm), qos=1)
            
    def _send_status(self, device: VBoxDevice):
        """Send device status/heartbeat"""
        status_payload = {
            "status": device.status,
            "ip": device.ip_address,
            "model": device.model,
            "name": device.name,
            "timestamp": datetime.now().isoformat()
        }
        
        topic = f"wecon/{device.device_id}/status"
        self.client.publish(topic, json.dumps(status_payload), qos=1)
        
    def _send_heartbeat(self, device: VBoxDevice):
        """Send heartbeat"""
        heartbeat_payload = {
            "uptime": int(time.time() - self.start_time),
            "memory": random.randint(30, 70),
            "cpu": random.randint(10, 50),
            "timestamp": datetime.now().isoformat()
        }
        
        topic = f"wecon/{device.device_id}/heartbeat"
        self.client.publish(topic, json.dumps(heartbeat_payload), qos=0)
        
    def run(self):
        """Main simulation loop"""
        self.running = True
        iteration = 0
        
        print("")
        print("╔══════════════════════════════════════════════════╗")
        print("║      WECON V-Box Simulator Running               ║")
        print("╠══════════════════════════════════════════════════╣")
        print(f"║  📡 Devices: {len(self.devices):<36} ║")
        print(f"║  ⏱️  Interval: {self.interval}s{' ' * 32}║")
        print(f"║  🔌 Broker: {self.broker}:{self.port}{' ' * 23}║")
        print("╠══════════════════════════════════════════════════╣")
        print("║  Press Ctrl+C to stop                            ║")
        print("╚══════════════════════════════════════════════════╝")
        print("")
        
        try:
            while self.running:
                for device in self.devices:
                    # Send telemetry every interval
                    self._send_telemetry(device)
                    
                    # Send heartbeat every 10 iterations
                    if iteration % 10 == 0:
                        self._send_heartbeat(device)
                        
                    # Send status every 20 iterations
                    if iteration % 20 == 0:
                        self._send_status(device)
                
                # Log progress
                timestamp = datetime.now().strftime("%H:%M:%S")
                tag_count = sum(len(d.tags) for d in self.devices)
                print(f"[{timestamp}] 📤 Sent telemetry: {len(self.devices)} devices, {tag_count} tags")
                
                iteration += 1
                time.sleep(self.interval)
                
        except KeyboardInterrupt:
            print("\n🛑 Stopping simulator...")
            
    def stop(self):
        """Stop the simulator"""
        self.running = False
        if self.client:
            self.client.loop_stop()
            self.client.disconnect()
        print("✅ Simulator stopped")


# ============================================
# CLI Entry Point
# ============================================

def main():
    parser = argparse.ArgumentParser(
        description="WECON V-Box MQTT Simulator",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
Examples:
  python simulator.py                          # Run with defaults
  python simulator.py --devices 8              # Simulate 8 devices
  python simulator.py --interval 2             # Send data every 2 seconds
  python simulator.py --broker 192.168.1.100   # Connect to remote broker
  python simulator.py --port 1884              # Use custom MQTT port
        """
    )
    
    parser.add_argument(
        "--broker", "-b",
        default="localhost",
        help="MQTT broker hostname (default: localhost)"
    )
    parser.add_argument(
        "--port", "-p",
        type=int,
        default=1883,
        help="MQTT broker port (default: 1883)"
    )
    parser.add_argument(
        "--devices", "-d",
        type=int,
        default=4,
        help="Number of devices to simulate (default: 4, max: 8)"
    )
    parser.add_argument(
        "--interval", "-i",
        type=float,
        default=5.0,
        help="Data send interval in seconds (default: 5.0)"
    )
    parser.add_argument(
        "--verbose", "-v",
        action="store_true",
        help="Enable verbose output"
    )
    
    args = parser.parse_args()
    
    print("")
    print("╔══════════════════════════════════════════════════╗")
    print("║        WECON V-Box MQTT Simulator                ║")
    print("║        Simulating Edge Device Communication      ║")
    print("╚══════════════════════════════════════════════════╝")
    print("")
    
    # Create and run simulator
    simulator = WeconVBoxSimulator(
        broker=args.broker,
        port=args.port,
        num_devices=args.devices,
        interval=args.interval
    )
    
    # Handle signals
    def signal_handler(sig, frame):
        simulator.stop()
        sys.exit(0)
        
    signal.signal(signal.SIGINT, signal_handler)
    signal.signal(signal.SIGTERM, signal_handler)
    
    # Connect and run
    if simulator.connect():
        time.sleep(1)  # Wait for connection
        simulator.run()
    else:
        print("❌ Could not connect to MQTT broker")
        print("   Make sure the SCADA backend is running!")
        sys.exit(1)


if __name__ == "__main__":
    main()
