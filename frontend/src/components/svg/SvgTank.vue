<template>
  <svg
    :width="width"
    :height="height"
    viewBox="0 0 80 100"
    xmlns="http://www.w3.org/2000/svg"
    class="scada-tank"
  >
    <!-- Tank Body -->
    <rect
      x="10"
      y="15"
      width="60"
      height="70"
      rx="4"
      fill="#E4E7ED"
      stroke="#303133"
      stroke-width="2"
    />
    
    <!-- Level Indicator Background -->
    <rect
      x="15"
      y="20"
      width="50"
      height="60"
      fill="#FAFAFA"
      stroke="#DCDFE6"
      stroke-width="1"
    />
    
    <!-- Liquid Level (animated) -->
    <rect
      ref="levelRef"
      x="15"
      :y="liquidY"
      width="50"
      :height="liquidHeight"
      :fill="liquidGradient"
      class="liquid-level"
    />
    
    <!-- Gradient Definition -->
    <defs>
      <linearGradient :id="`liquid-${uid}`" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" :stop-color="liquidColorLight" />
        <stop offset="100%" :stop-color="liquidColor" />
      </linearGradient>
      
      <!-- Wave Pattern -->
      <pattern :id="`wave-${uid}`" x="0" y="0" width="40" height="10" patternUnits="userSpaceOnUse">
        <path
          d="M0 5 Q10 0 20 5 T40 5"
          fill="none"
          :stroke="liquidColorLight"
          stroke-width="2"
          opacity="0.5"
        />
      </pattern>
    </defs>
    
    <!-- Wave Effect on Top of Liquid -->
    <rect
      v-if="level > 5"
      x="15"
      :y="liquidY - 3"
      width="50"
      height="6"
      :fill="`url(#wave-${uid})`"
      class="wave-effect"
    />
    
    <!-- Scale Markings -->
    <g fill="none" stroke="#909399" stroke-width="0.5">
      <line x1="68" y1="20" x2="72" y2="20" />
      <line x1="68" y1="35" x2="72" y2="35" />
      <line x1="68" y1="50" x2="72" y2="50" />
      <line x1="68" y1="65" x2="72" y2="65" />
      <line x1="68" y1="80" x2="72" y2="80" />
    </g>
    
    <!-- Scale Labels -->
    <g font-size="6" fill="#909399" text-anchor="start">
      <text x="74" y="22">100%</text>
      <text x="74" y="37">75%</text>
      <text x="74" y="52">50%</text>
      <text x="74" y="67">25%</text>
      <text x="74" y="82">0%</text>
    </g>
    
    <!-- Tank Top -->
    <ellipse
      cx="40"
      cy="15"
      rx="30"
      ry="6"
      fill="#DCDFE6"
      stroke="#303133"
      stroke-width="2"
    />
    
    <!-- Tank Bottom -->
    <ellipse
      cx="40"
      cy="85"
      rx="30"
      ry="6"
      fill="#C0C4CC"
      stroke="#303133"
      stroke-width="2"
    />
    
    <!-- Inlet Pipe -->
    <rect x="35" y="2" width="10" height="13" fill="#909399" stroke="#303133" stroke-width="1" />
    
    <!-- Outlet Pipe -->
    <rect x="35" y="85" width="10" height="12" fill="#909399" stroke="#303133" stroke-width="1" />
    
    <!-- Level Display -->
    <rect x="20" y="40" width="40" height="20" rx="2" fill="rgba(0,0,0,0.7)" />
    <text
      x="40"
      y="54"
      text-anchor="middle"
      font-size="12"
      font-weight="600"
      fill="#00FF88"
    >
      {{ level.toFixed(1) }}%
    </text>
    
    <!-- High Level Alarm Indicator -->
    <circle
      v-if="level >= highAlarmLevel"
      ref="highAlarmRef"
      cx="8"
      cy="25"
      r="4"
      fill="#F56C6C"
      class="alarm-indicator"
    />
    
    <!-- Low Level Alarm Indicator -->
    <circle
      v-if="level <= lowAlarmLevel"
      ref="lowAlarmRef"
      cx="8"
      cy="75"
      r="4"
      fill="#E6A23C"
      class="alarm-indicator"
    />
    
    <!-- Status Indicator -->
    <circle
      v-if="showStatus"
      cx="72"
      cy="8"
      r="5"
      :fill="statusColor"
      class="status-indicator"
    />
  </svg>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from 'vue';
import gsap from 'gsap';

interface Props {
  width?: number;
  height?: number;
  level?: number; // 0-100
  liquidType?: 'water' | 'oil' | 'chemical' | 'custom';
  customColor?: string;
  highAlarmLevel?: number;
  lowAlarmLevel?: number;
  showStatus?: boolean;
  status?: 'normal' | 'filling' | 'draining' | 'alarm';
}

const props = withDefaults(defineProps<Props>(), {
  width: 80,
  height: 100,
  level: 50,
  liquidType: 'water',
  highAlarmLevel: 90,
  lowAlarmLevel: 10,
  showStatus: true,
  status: 'normal',
});

const uid = Math.random().toString(36).slice(2, 9);
const levelRef = ref<SVGRectElement | null>(null);
const highAlarmRef = ref<SVGCircleElement | null>(null);
const lowAlarmRef = ref<SVGCircleElement | null>(null);
let alarmTween: gsap.core.Tween | null = null;

const liquidColor = computed(() => {
  if (props.customColor) return props.customColor;
  
  switch (props.liquidType) {
    case 'water': return '#4FC3F7';
    case 'oil': return '#8D6E63';
    case 'chemical': return '#AED581';
    default: return '#4FC3F7';
  }
});

const liquidColorLight = computed(() => {
  if (props.customColor) return props.customColor;
  
  switch (props.liquidType) {
    case 'water': return '#81D4FA';
    case 'oil': return '#A1887F';
    case 'chemical': return '#C5E1A5';
    default: return '#81D4FA';
  }
});

const liquidGradient = computed(() => `url(#liquid-${uid})`);

const liquidHeight = computed(() => {
  const maxHeight = 60;
  return (props.level / 100) * maxHeight;
});

const liquidY = computed(() => {
  const baseY = 20;
  const maxHeight = 60;
  return baseY + maxHeight - liquidHeight.value;
});

const statusColor = computed(() => {
  if (props.level >= props.highAlarmLevel || props.level <= props.lowAlarmLevel) {
    return '#F56C6C';
  }
  switch (props.status) {
    case 'filling': return '#409EFF';
    case 'draining': return '#E6A23C';
    case 'alarm': return '#F56C6C';
    default: return '#67C23A';
  }
});

function startAlarmBlink(element: SVGCircleElement | null): void {
  if (!element) return;
  
  alarmTween = gsap.to(element, {
    opacity: 0.3,
    duration: 0.5,
    repeat: -1,
    yoyo: true,
    ease: 'power1.inOut',
  });
}

function stopAlarmBlink(): void {
  if (alarmTween) {
    alarmTween.kill();
    alarmTween = null;
  }
}

watch(() => props.level, (newLevel) => {
  stopAlarmBlink();
  
  if (newLevel >= props.highAlarmLevel) {
    startAlarmBlink(highAlarmRef.value);
  } else if (newLevel <= props.lowAlarmLevel) {
    startAlarmBlink(lowAlarmRef.value);
  }
});

onMounted(() => {
  if (props.level >= props.highAlarmLevel) {
    startAlarmBlink(highAlarmRef.value);
  } else if (props.level <= props.lowAlarmLevel) {
    startAlarmBlink(lowAlarmRef.value);
  }
});

onUnmounted(() => {
  stopAlarmBlink();
});
</script>

<style scoped>
.scada-tank {
  transition: filter 0.3s ease;
}

.scada-tank:hover {
  filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.2));
}

.liquid-level {
  transition: height 0.5s ease, y 0.5s ease;
}

.wave-effect {
  animation: waveMove 2s linear infinite;
}

@keyframes waveMove {
  0% { transform: translateX(0); }
  100% { transform: translateX(-40px); }
}

.alarm-indicator {
  filter: drop-shadow(0 0 4px currentColor);
}

.status-indicator {
  filter: drop-shadow(0 0 3px currentColor);
}
</style>
