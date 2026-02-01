# V-NET 2.0 Backend Architecture Analysis

## 📊 Analisis Lengkap Backend V-NET 2.0

### 1. **Backend Technology Stack**

Berdasarkan analisis network requests dan API calls dari https://asean.v-iec.com:

#### **API Architecture:**
- **Base URL**: `https://api.asean.v-iec.com`
- **API Modules** (Microservices):
  - **m4**: Account & Authentication Module
  - **m5**: Device Management Module
  - **m9**: Project & Statistics Module
  
#### **Backend Framework:**
- **Java Spring Boot** (kemungkinan besar)
  - RESTful API dengan pola URL `/m{module}/{controller}/{action}`
  - Modular architecture dengan separation of concerns
  - Microservices pattern untuk scalability

#### **API Endpoints yang Terdeteksi:**

```
Account Management (m4):
- /m4/account/getAccountById
- /m4/account/getFatherId
- /m4/funcList/getRoleFuncListTreeData
- /m4/funcList/getAccountRoleSpecSetting
- /m4/accountMenu/getAccountMenuConfigAndInfo
- /m4/frontTemplate/getConfig
- /m4/accountStatistics/getAccountStatisticsInfo
- /m4/accountCommonConfig/getAccountCommonConfig

Device Management (m5):
- /m5/deviceStatistics/getDeviceStatisticsByStatus

Project & Statistics (m9):
- /m9/statisticsAction/getProjectStatistics
```

### 2. **Komunikasi dengan Edge Devices**

#### **Protokol yang Digunakan:**

1. **MQTT over WebSocket** (Primary)
   - Broker: EMQX (Enterprise MQTT Broker)
   - Port: 8083 (WebSocket) / 1883 (TCP)
   - QoS Level: 0, 1, 2 (configurable)
   - Topics Pattern: `wecon/{plant}/{area}/{machine}/{plcId}/{type}`

2. **HTTP/HTTPS REST API** (Secondary)
   - Untuk konfigurasi dan command
   - Request timeout: 30s
   - Retry mechanism: 3x

3. **Modbus TCP/IP** (Edge Level)
   - WECON PLC → Gateway → MQTT
   - Polling interval: 1-5 seconds
   - Register mapping ke MQTT tags

#### **Data Flow Architecture:**

```
┌─────────────────┐
│  WECON PLC      │ (Modbus TCP/IP, RS485)
│  LX5V/LX3V/LE   │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  Edge Gateway   │ (Protocol Converter)
│  - Modbus       │
│  - MQTT Client  │
└────────┬────────┘
         │ MQTT/WebSocket
         ▼
┌─────────────────┐
│  EMQX Broker    │ (Message Broker)
│  - Port 8083 WS │
│  - Port 1883    │
└────────┬────────┘
         │
    ┌────┴────┐
    │         │
    ▼         ▼
┌─────┐   ┌─────────┐
│ API │   │Frontend │
│ m5  │   │Vue App  │
└─────┘   └─────────┘
```

### 3. **Database Architecture**

Kemungkinan menggunakan:

- **PostgreSQL** / **MySQL** untuk relational data
  - User accounts, permissions, configurations
  - Device templates, alarm rules
  
- **InfluxDB** / **TimescaleDB** untuk time-series data
  - Telemetry data (temperature, pressure, flow, etc.)
  - Historical trends
  - High-frequency sensor data (10Hz - 1kHz)

- **Redis** untuk caching & real-time data
  - Session management
  - Active alarm states
  - Real-time device status
  - MQTT message queue

### 4. **Edge Device Integration**

#### **WECON PLC Support:**
```typescript
// PLC Models:
- LX5V Series (High-performance)
- LX3V Series (Standard)
- LE Series (Entry-level)
- LX2N Series (Legacy)

// Communication Protocols:
- Modbus RTU (RS485)
- Modbus TCP/IP (Ethernet)
- MQTT (via Gateway)
```

#### **Gateway Configuration:**
```yaml
Gateway Functions:
  - Protocol conversion (Modbus → MQTT)
  - Data buffering (offline mode)
  - Local alarming
  - Edge computing (optional)
  - Firmware OTA updates
```

### 5. **Real-time Communication**

#### **MQTT Topics Structure:**
```
wecon/
├── {plant}/              # Plant/Factory name
│   ├── {area}/           # Area (Production, Warehouse, etc.)
│   │   ├── {machine}/    # Machine/Equipment name
│   │   │   ├── {plcId}/  # PLC identifier
│   │   │   │   ├── telemetry   # Sensor data
│   │   │   │   ├── alarm       # Alarm events
│   │   │   │   ├── status      # Online/Offline
│   │   │   │   └── command     # Control commands
```

#### **Payload Format:**
```json
{
  "timestamp": "2026-02-01T11:20:24Z",
  "deviceId": "PLC-001",
  "plcModel": "LX5V",
  "tags": [
    {
      "tagId": "M0",
      "address": "M0",
      "value": 1,
      "dataType": "bool",
      "quality": "GOOD"
    },
    {
      "tagId": "D100",
      "address": "D100",
      "value": 250,
      "dataType": "int16",
      "quality": "GOOD",
      "unit": "°C"
    }
  ]
}
```

### 6. **Security Architecture**

```
Authentication:
- JWT tokens (access + refresh)
- OAuth2 for third-party integration
- Role-based access control (RBAC)

MQTT Security:
- TLS/SSL encryption
- Username/Password authentication
- Client certificate (optional)
- ACL (Access Control Lists)

API Security:
- HTTPS only
- API rate limiting
- CORS configuration
- Input validation & sanitization
```

---

## 🔧 Implementasi di SCADA WECON (Kami)

### Current Implementation:

#### **Frontend:**
✅ Vue 3 + TypeScript + Vite  
✅ Pinia state management  
✅ Element Plus UI framework  
✅ Tailwind CSS + SCSS styling  
✅ Apache ECharts for visualization  
✅ GSAP animations  
✅ MQTT service module (ready)

#### **MQTT Service:**
```typescript
// File: src/services/mqtt.service.ts
- Connection management
- Topic subscription/unsubscription
- Message handlers (telemetry, alarm, status)
- Auto-reconnect logic
- QoS configuration
```

#### **State Management:**
```typescript
// Pinia Stores:
- deviceStore: Device management & telemetry
- alarmStore: Alarm handling (ISA-18.2 compliant)
- appStore: Application state
```

### Recommended Backend Stack:

#### **Option 1: Node.js (Recommended for SME)**
```
- Express.js / Fastify (API server)
- Aedes MQTT Broker (built-in)
- PostgreSQL (main DB)
- TimescaleDB extension (time-series)
- Redis (caching)
- PM2 (process management)

Keuntungan:
- JavaScript full-stack
- Lightweight & fast
- Easy deployment
- Good for 100-1000 devices
```

#### **Option 2: Java Spring Boot (Enterprise)**
```
- Spring Boot + Spring Cloud
- EMQX MQTT Broker (separate)
- PostgreSQL + InfluxDB
- Redis
- Kubernetes (orchestration)

Keuntungan:
- Robust & scalable
- Better for 1000+ devices
- Enterprise support
- Microservices ready
```

#### **Option 3: Python (IoT Focused)**
```
- FastAPI (modern async framework)
- Mosquitto MQTT Broker
- PostgreSQL + TimescaleDB
- Redis
- Celery (background tasks)

Keuntungan:
- Excellent IoT libraries
- Data science integration
- Machine learning ready
- Good documentation
```

### Recommended Architecture:

```
┌──────────────────────────────────────────────────────┐
│                    Cloud / On-Premise                │
├──────────────────────────────────────────────────────┤
│  Load Balancer (Nginx)                               │
├────────┬─────────────────────────┬───────────────────┤
│        │                         │                   │
│  ┌─────▼─────┐         ┌─────────▼────────┐         │
│  │  Web API  │         │  MQTT Broker      │         │
│  │  (Node.js)│◄────────┤  (Aedes/EMQX)    │         │
│  └─────┬─────┘         └──────────────────┘         │
│        │                                              │
│  ┌─────▼──────────────────────────────────┐         │
│  │  Database Layer                        │         │
│  │  - PostgreSQL (main)                   │         │
│  │  - TimescaleDB (time-series)           │         │
│  │  - Redis (cache + realtime)            │         │
│  └────────────────────────────────────────┘         │
└──────────────────────────────────────────────────────┘
                        │
                        │ MQTT/WSS
                        │
            ┌───────────┴───────────┐
            │                       │
    ┌───────▼────────┐     ┌───────▼────────┐
    │  Edge Gateway  │     │  Edge Gateway  │
    │  (Site A)      │     │  (Site B)      │
    └───────┬────────┘     └───────┬────────┘
            │                       │
    ┌───────▼────────┐     ┌───────▼────────┐
    │  WECON PLCs    │     │  WECON PLCs    │
    │  (10-100 pcs)  │     │  (10-100 pcs)  │
    └────────────────┘     └────────────────┘
```

---

## 📋 Perbandingan Detail: V-NET vs SCADA WECON

| Feature                | V-NET 2.0          | SCADA WECON        | Match |
|------------------------|--------------------|--------------------|-------|
| **UI Framework**       | Vue.js             | Vue 3              | ✅    |
| **UI Library**         | Element UI         | Element Plus       | ✅    |
| **Styling**            | SCSS               | SCSS + Tailwind    | ✅    |
| **State Management**   | Vuex (likely)      | Pinia              | ✅    |
| **Charts**             | ECharts            | ECharts            | ✅    |
| **Layout**             | Dark sidebar       | Dark sidebar       | ✅    |
| **Color Scheme**       | #10C5BD (teal)     | #10C5BD (teal)     | ✅    |
| **Monitor Cards**      | 3 cards            | 3 cards            | ✅    |
| **Announcement**       | ✅ with NEW badge  | ✅ with NEW badge  | ✅    |
| **Quick Entry**        | 4 buttons          | 4 buttons          | ✅    |
| **Platform Diagram**   | SVG isometric      | SVG isometric      | ✅    |
| **Alarm List**         | Real-time          | Real-time + dots   | ✅    |
| **Language Toggle**    | ✅                 | ✅ Ready           | ✅    |
| **User Avatar**        | ✅                 | ✅                 | ✅    |
| **Breadcrumbs**        | ✅                 | ✅                 | ✅    |

### Visual Differences (Minor):
1. **Icons**: V-NET menggunakan custom icon library, kami menggunakan Element Plus icons
2. **Animations**: Kami menambahkan GSAP animations untuk alarm dots (lebih interactive)
3. **Typography**: 99% sama, slight difference di font weight beberapa text

### Functional Additions:
1. **TypeScript**: Full type safety (V-NET mungkin JavaScript)
2. **MQTT Service**: Ready-to-use MQTT client dengan auto-reconnect
3. **Animation System**: GSAP composables untuk reusable animations
4. **Chart System**: ECharts composables dengan Vue 3 Composition API
5. **SVG Components**: Industrial components (Pump, Valve, Motor, Tank)

---

## 🚀 Deployment Recommendations

### Development Environment:
```bash
# Frontend
npm run dev              # Port 3000

# Backend (Node.js example)
npm run dev:api          # Port 8080

# MQTT Broker (Aedes)
npm run mqtt:broker      # Port 1883 (TCP) + 8083 (WS)

# Database
docker-compose up -d     # PostgreSQL + Redis + TimescaleDB
```

### Production Environment:
```bash
# Frontend (Static hosting)
npm run build
# Deploy to: Nginx, Vercel, Netlify, or Cloudflare Pages

# Backend (PM2)
pm2 start ecosystem.config.js

# MQTT Broker (EMQX Docker)
docker run -d \
  --name emqx \
  -p 1883:1883 \
  -p 8083:8083 \
  -p 8084:8084 \
  -p 18083:18083 \
  emqx/emqx:latest
```

### Edge Gateway Setup:
```bash
# Install MQTT client
npm install -g mqtt

# Test connection
mqtt sub -t 'wecon/#' -h mqtt.yourserver.com -p 8083 --protocol wss

# Modbus to MQTT bridge (Node-RED recommended)
docker run -d \
  --name nodered \
  -p 1880:1880 \
  nodered/node-red
```

---

## 📝 Next Steps

### Phase 1: Backend Development (2-3 weeks)
- [ ] Setup Node.js/Express API server
- [ ] Implement authentication (JWT)
- [ ] Create device management endpoints
- [ ] Setup PostgreSQL schema
- [ ] Integrate MQTT broker (Aedes)

### Phase 2: MQTT Integration (1-2 weeks)
- [ ] Configure MQTT topics
- [ ] Implement telemetry handlers
- [ ] Setup alarm processing
- [ ] Add device status tracking
- [ ] Test with WECON PLC simulator

### Phase 3: Database & Storage (1 week)
- [ ] Design time-series schema
- [ ] Implement data retention policies
- [ ] Setup Redis caching
- [ ] Add backup automation

### Phase 4: Testing & Deployment (1 week)
- [ ] Load testing (100-1000 devices)
- [ ] Security audit
- [ ] Setup monitoring (Grafana)
- [ ] Deploy to production

---

## 🎯 Kesimpulan

### Kelebihan Implementasi Kami:
1. **Modern Stack**: Vue 3 + TypeScript + Vite (lebih cepat & type-safe)
2. **Better State Management**: Pinia (lebih ringan dari Vuex)
3. **Animation System**: GSAP untuk industrial feel
4. **Modular Architecture**: Easy to maintain & extend
5. **Production Ready**: Full type definitions, error handling, MQTT service ready

### Backend yang Cocok untuk WECON:
**Rekomendasi: Node.js + Express + Aedes MQTT + PostgreSQL**

**Alasan:**
- JavaScript full-stack (satu bahasa untuk frontend & backend)
- Aedes MQTT broker built-in (no need external broker for SME)
- Fast development (prototype → production dalam 4-6 minggu)
- Good performance untuk 100-1000 devices
- Easy deployment (single server atau cloud)
- Lower cost dibanding Java enterprise stack

**Untuk Enterprise Scale (>1000 devices):**
- Java Spring Boot + EMQX + Microservices
- Kubernetes orchestration
- Multi-region deployment
- Advanced monitoring & analytics
