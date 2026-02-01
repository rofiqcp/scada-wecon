<template>
  <div class="platform-diagram">
    <svg viewBox="0 0 600 350" xmlns="http://www.w3.org/2000/svg">
      <!-- Background Grid -->
      <defs>
        <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#EBEEF5" stroke-width="0.5"/>
        </pattern>
        
        <!-- Gradient Definitions -->
        <linearGradient id="cloudGradient" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#E3F2FD"/>
          <stop offset="100%" stop-color="#BBDEFB"/>
        </linearGradient>
        
        <linearGradient id="serverGradient" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#E8F5E9"/>
          <stop offset="100%" stop-color="#C8E6C9"/>
        </linearGradient>
        
        <linearGradient id="deviceGradient" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#FFF3E0"/>
          <stop offset="100%" stop-color="#FFE0B2"/>
        </linearGradient>
      </defs>
      
      <rect width="100%" height="100%" fill="url(#grid)"/>
      
      <!-- Cloud Platform (Top) -->
      <g transform="translate(230, 20)">
        <!-- Cloud Shape -->
        <ellipse cx="70" cy="35" rx="70" ry="30" fill="url(#cloudGradient)" stroke="#42A5F5" stroke-width="2"/>
        <text x="70" y="40" text-anchor="middle" font-size="12" fill="#1565C0" font-weight="500">Cloud Platform</text>
        
        <!-- V-NET Label -->
        <rect x="30" y="50" width="80" height="20" rx="4" fill="#10C5BD"/>
        <text x="70" y="64" text-anchor="middle" font-size="10" fill="white" font-weight="500">V-NET2.0</text>
      </g>
      
      <!-- Connection Lines from Cloud to Services -->
      <path d="M300 80 L300 110" stroke="#10C5BD" stroke-width="2" stroke-dasharray="5,5">
        <animate attributeName="stroke-dashoffset" from="10" to="0" dur="1s" repeatCount="indefinite"/>
      </path>
      
      <!-- Services Layer -->
      <g transform="translate(50, 110)">
        <!-- SCADA Server -->
        <g transform="translate(0, 0)">
          <rect x="0" y="0" width="100" height="60" rx="6" fill="url(#serverGradient)" stroke="#66BB6A" stroke-width="1.5"/>
          <text x="50" y="25" text-anchor="middle" font-size="10" fill="#2E7D32" font-weight="500">SCADA</text>
          <text x="50" y="40" text-anchor="middle" font-size="9" fill="#558B2F">Server</text>
          <circle cx="85" cy="12" r="5" fill="#4CAF50">
            <animate attributeName="opacity" values="1;0.5;1" dur="2s" repeatCount="indefinite"/>
          </circle>
        </g>
        
        <!-- Web HMI -->
        <g transform="translate(120, 0)">
          <rect x="0" y="0" width="100" height="60" rx="6" fill="url(#serverGradient)" stroke="#66BB6A" stroke-width="1.5"/>
          <text x="50" y="25" text-anchor="middle" font-size="10" fill="#2E7D32" font-weight="500">Web HMI</text>
          <text x="50" y="40" text-anchor="middle" font-size="9" fill="#558B2F">Visualization</text>
          <circle cx="85" cy="12" r="5" fill="#4CAF50">
            <animate attributeName="opacity" values="1;0.5;1" dur="2s" repeatCount="indefinite" begin="0.3s"/>
          </circle>
        </g>
        
        <!-- Third Party API -->
        <g transform="translate(240, 0)">
          <rect x="0" y="0" width="100" height="60" rx="6" fill="#E3F2FD" stroke="#42A5F5" stroke-width="1.5"/>
          <text x="50" y="25" text-anchor="middle" font-size="10" fill="#1565C0" font-weight="500">Third Party</text>
          <text x="50" y="40" text-anchor="middle" font-size="9" fill="#1976D2">API Interface</text>
        </g>
        
        <!-- Data Analysis -->
        <g transform="translate(360, 0)">
          <rect x="0" y="0" width="100" height="60" rx="6" fill="#F3E5F5" stroke="#AB47BC" stroke-width="1.5"/>
          <text x="50" y="25" text-anchor="middle" font-size="10" fill="#7B1FA2" font-weight="500">Data Analysis</text>
          <text x="50" y="40" text-anchor="middle" font-size="9" fill="#8E24AA">& Reports</text>
        </g>
        
        <!-- Monitoring Center -->
        <g transform="translate(480, 0)">
          <rect x="0" y="0" width="100" height="60" rx="6" fill="#E8EAF6" stroke="#5C6BC0" stroke-width="1.5"/>
          <text x="50" y="25" text-anchor="middle" font-size="10" fill="#303F9F" font-weight="500">Monitoring</text>
          <text x="50" y="40" text-anchor="middle" font-size="9" fill="#3949AB">Center</text>
        </g>
      </g>
      
      <!-- Connection Lines to Gateway Layer -->
      <g stroke="#10C5BD" stroke-width="1.5" fill="none">
        <path d="M100 170 L100 200 L200 220" stroke-dasharray="4,4">
          <animate attributeName="stroke-dashoffset" from="8" to="0" dur="1.5s" repeatCount="indefinite"/>
        </path>
        <path d="M170 170 L200 200 L300 220"/>
        <path d="M300 170 L300 220"/>
        <path d="M410 170 L410 200 L400 220"/>
        <path d="M530 170 L530 200 L500 220"/>
      </g>
      
      <!-- Gateway/Edge Layer -->
      <g transform="translate(100, 220)">
        <!-- Gateway 1 -->
        <g transform="translate(0, 0)" class="gateway">
          <rect x="0" y="0" width="80" height="45" rx="4" fill="url(#deviceGradient)" stroke="#FFA726" stroke-width="1.5"/>
          <text x="40" y="18" text-anchor="middle" font-size="9" fill="#E65100" font-weight="500">Gateway</text>
          <text x="40" y="32" text-anchor="middle" font-size="8" fill="#F57C00">MQTT</text>
        </g>
        
        <!-- Gateway 2 -->
        <g transform="translate(100, 0)" class="gateway">
          <rect x="0" y="0" width="80" height="45" rx="4" fill="url(#deviceGradient)" stroke="#FFA726" stroke-width="1.5"/>
          <text x="40" y="18" text-anchor="middle" font-size="9" fill="#E65100" font-weight="500">Edge</text>
          <text x="40" y="32" text-anchor="middle" font-size="8" fill="#F57C00">Computing</text>
        </g>
        
        <!-- Gateway 3 -->
        <g transform="translate(200, 0)" class="gateway">
          <rect x="0" y="0" width="80" height="45" rx="4" fill="url(#deviceGradient)" stroke="#FFA726" stroke-width="1.5"/>
          <text x="40" y="18" text-anchor="middle" font-size="9" fill="#E65100" font-weight="500">Protocol</text>
          <text x="40" y="32" text-anchor="middle" font-size="8" fill="#F57C00">Converter</text>
        </g>
        
        <!-- Gateway 4 -->
        <g transform="translate(300, 0)" class="gateway">
          <rect x="0" y="0" width="80" height="45" rx="4" fill="url(#deviceGradient)" stroke="#FFA726" stroke-width="1.5"/>
          <text x="40" y="18" text-anchor="middle" font-size="9" fill="#E65100" font-weight="500">Data</text>
          <text x="40" y="32" text-anchor="middle" font-size="8" fill="#F57C00">Collector</text>
        </g>
      </g>
      
      <!-- Connection Lines to PLC Layer -->
      <g stroke="#909399" stroke-width="1" fill="none">
        <path d="M140 265 L140 285"/>
        <path d="M240 265 L240 285"/>
        <path d="M340 265 L340 285"/>
        <path d="M440 265 L440 285"/>
      </g>
      
      <!-- PLC/Device Layer -->
      <g transform="translate(70, 285)">
        <!-- PLC 1 -->
        <g transform="translate(0, 0)" class="plc">
          <rect x="0" y="0" width="60" height="50" rx="3" fill="#ECEFF1" stroke="#607D8B" stroke-width="1.5"/>
          <rect x="5" y="5" width="50" height="8" fill="#78909C"/>
          <circle cx="12" cy="9" r="2" fill="#4CAF50">
            <animate attributeName="opacity" values="1;0.3;1" dur="1s" repeatCount="indefinite"/>
          </circle>
          <circle cx="20" cy="9" r="2" fill="#FFC107"/>
          <text x="30" y="35" text-anchor="middle" font-size="8" fill="#455A64">WECON</text>
          <text x="30" y="45" text-anchor="middle" font-size="7" fill="#607D8B">PLC-01</text>
        </g>
        
        <!-- PLC 2 -->
        <g transform="translate(80, 0)" class="plc">
          <rect x="0" y="0" width="60" height="50" rx="3" fill="#ECEFF1" stroke="#607D8B" stroke-width="1.5"/>
          <rect x="5" y="5" width="50" height="8" fill="#78909C"/>
          <circle cx="12" cy="9" r="2" fill="#4CAF50">
            <animate attributeName="opacity" values="1;0.3;1" dur="1s" repeatCount="indefinite" begin="0.2s"/>
          </circle>
          <circle cx="20" cy="9" r="2" fill="#FFC107"/>
          <text x="30" y="35" text-anchor="middle" font-size="8" fill="#455A64">WECON</text>
          <text x="30" y="45" text-anchor="middle" font-size="7" fill="#607D8B">PLC-02</text>
        </g>
        
        <!-- Sensor -->
        <g transform="translate(160, 5)" class="sensor">
          <ellipse cx="25" cy="20" rx="25" ry="20" fill="#E1F5FE" stroke="#03A9F4" stroke-width="1.5"/>
          <text x="25" y="24" text-anchor="middle" font-size="8" fill="#0277BD">Sensor</text>
        </g>
        
        <!-- PLC 3 -->
        <g transform="translate(230, 0)" class="plc">
          <rect x="0" y="0" width="60" height="50" rx="3" fill="#ECEFF1" stroke="#607D8B" stroke-width="1.5"/>
          <rect x="5" y="5" width="50" height="8" fill="#78909C"/>
          <circle cx="12" cy="9" r="2" fill="#F44336">
            <animate attributeName="opacity" values="1;0.3;1" dur="0.5s" repeatCount="indefinite"/>
          </circle>
          <circle cx="20" cy="9" r="2" fill="#FFC107"/>
          <text x="30" y="35" text-anchor="middle" font-size="8" fill="#455A64">WECON</text>
          <text x="30" y="45" text-anchor="middle" font-size="7" fill="#607D8B">PLC-03</text>
        </g>
        
        <!-- Motor -->
        <g transform="translate(310, 0)" class="motor">
          <rect x="0" y="5" width="55" height="40" rx="3" fill="#FBE9E7" stroke="#FF5722" stroke-width="1.5"/>
          <circle cx="42" cy="25" r="12" fill="#FFCCBC" stroke="#FF8A65" stroke-width="1"/>
          <g ref="motorFanRef" style="transform-origin: 352px 310px;">
            <line x1="42" y1="15" x2="42" y2="35" stroke="#FF5722" stroke-width="2"/>
            <line x1="32" y1="25" x2="52" y2="25" stroke="#FF5722" stroke-width="2"/>
          </g>
          <text x="18" y="30" font-size="7" fill="#BF360C">M</text>
        </g>
        
        <!-- HMI -->
        <g transform="translate(385, 0)" class="hmi">
          <rect x="0" y="0" width="65" height="50" rx="3" fill="#E8EAF6" stroke="#3F51B5" stroke-width="1.5"/>
          <rect x="5" y="5" width="55" height="35" fill="#C5CAE9"/>
          <rect x="8" y="8" width="49" height="29" fill="#E8EAF6"/>
          <text x="32" y="26" text-anchor="middle" font-size="8" fill="#1A237E">HMI</text>
          <circle cx="32" cy="45" r="3" fill="#7986CB"/>
        </g>
        
        <!-- PLC 4 -->
        <g transform="translate(470, 0)" class="plc">
          <rect x="0" y="0" width="60" height="50" rx="3" fill="#ECEFF1" stroke="#607D8B" stroke-width="1.5"/>
          <rect x="5" y="5" width="50" height="8" fill="#78909C"/>
          <circle cx="12" cy="9" r="2" fill="#9E9E9E"/>
          <circle cx="20" cy="9" r="2" fill="#9E9E9E"/>
          <text x="30" y="35" text-anchor="middle" font-size="8" fill="#455A64">WECON</text>
          <text x="30" y="45" text-anchor="middle" font-size="7" fill="#9E9E9E">Offline</text>
        </g>
      </g>
      
      <!-- Legend -->
      <g transform="translate(20, 320)">
        <circle cx="5" cy="5" r="4" fill="#4CAF50"/>
        <text x="15" y="8" font-size="8" fill="#606266">Online</text>
        
        <circle cx="60" cy="5" r="4" fill="#F44336"/>
        <text x="70" y="8" font-size="8" fill="#606266">Alarm</text>
        
        <circle cx="110" cy="5" r="4" fill="#9E9E9E"/>
        <text x="120" y="8" font-size="8" fill="#606266">Offline</text>
      </g>
    </svg>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue';
import gsap from 'gsap';

const motorFanRef = ref<SVGGElement | null>(null);
let motorTween: gsap.core.Tween | null = null;

onMounted(() => {
  // Animate motor fan rotation
  const motorFan = document.querySelector('.motor g');
  if (motorFan) {
    motorTween = gsap.to(motorFan, {
      rotation: 360,
      duration: 2,
      repeat: -1,
      ease: 'none',
      transformOrigin: 'center center',
    });
  }
});

onUnmounted(() => {
  if (motorTween) {
    motorTween.kill();
  }
});
</script>

<style scoped>
.platform-diagram {
  width: 100%;
  height: 100%;
  
  svg {
    width: 100%;
    height: auto;
    max-height: 350px;
  }
}

.gateway,
.plc,
.sensor,
.motor,
.hmi {
  cursor: pointer;
  transition: transform 0.2s ease;
}

.gateway:hover,
.plc:hover,
.sensor:hover,
.motor:hover,
.hmi:hover {
  transform: scale(1.05);
}
</style>
