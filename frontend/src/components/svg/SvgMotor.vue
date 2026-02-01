<template>
  <svg
    :width="size"
    :height="size"
    viewBox="0 0 64 64"
    xmlns="http://www.w3.org/2000/svg"
    class="scada-motor"
  >
    <!-- Motor Body -->
    <rect
      x="12"
      y="16"
      width="36"
      height="32"
      rx="4"
      :fill="bodyColor"
      stroke="#303133"
      stroke-width="2"
    />
    
    <!-- Cooling Fins -->
    <g fill="#DCDFE6" stroke="#909399" stroke-width="0.5">
      <rect x="14" y="18" width="2" height="28" />
      <rect x="18" y="18" width="2" height="28" />
      <rect x="22" y="18" width="2" height="28" />
      <rect x="26" y="18" width="2" height="28" />
    </g>
    
    <!-- Fan Cover -->
    <circle
      cx="40"
      cy="32"
      r="10"
      fill="#E4E7ED"
      stroke="#909399"
      stroke-width="1.5"
    />
    
    <!-- Fan Blades (animated) -->
    <g ref="fanRef" :style="{ transformOrigin: '40px 32px' }">
      <path
        d="M40 24 L42 32 L40 40 L38 32 Z"
        :fill="fanColor"
        stroke="#606266"
        stroke-width="0.5"
      />
      <path
        d="M32 32 L40 34 L48 32 L40 30 Z"
        :fill="fanColor"
        stroke="#606266"
        stroke-width="0.5"
      />
      <path
        d="M34.34 26.34 L41 33 L45.66 37.66 L39 31 Z"
        :fill="fanColor"
        stroke="#606266"
        stroke-width="0.5"
      />
      <path
        d="M45.66 26.34 L39 31 L34.34 37.66 L41 33 Z"
        :fill="fanColor"
        stroke="#606266"
        stroke-width="0.5"
      />
    </g>
    
    <!-- Fan Center -->
    <circle
      cx="40"
      cy="32"
      r="3"
      fill="#606266"
      stroke="#303133"
      stroke-width="1"
    />
    
    <!-- Shaft -->
    <rect
      x="48"
      y="30"
      width="14"
      height="4"
      fill="#909399"
      stroke="#303133"
      stroke-width="1"
    />
    
    <!-- Terminal Box -->
    <rect
      x="24"
      y="10"
      width="16"
      height="8"
      rx="1"
      fill="#606266"
      stroke="#303133"
      stroke-width="1"
    />
    
    <!-- Base/Feet -->
    <rect x="14" y="48" width="8" height="6" fill="#606266" stroke="#303133" stroke-width="1" />
    <rect x="38" y="48" width="8" height="6" fill="#606266" stroke="#303133" stroke-width="1" />
    
    <!-- Nameplate -->
    <rect x="30" y="36" width="8" height="6" fill="#FAFAFA" stroke="#909399" stroke-width="0.5" />
    
    <!-- Status Indicator -->
    <circle
      v-if="showStatus"
      ref="statusRef"
      cx="56"
      cy="10"
      r="5"
      :fill="statusColor"
      class="status-indicator"
    />
    
    <!-- Speed Display -->
    <text
      v-if="showSpeed && status === 'running'"
      x="32"
      y="62"
      text-anchor="middle"
      font-size="8"
      fill="#606266"
    >
      {{ speed }} RPM
    </text>
  </svg>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from 'vue';
import gsap from 'gsap';

interface Props {
  size?: number;
  status?: 'running' | 'stopped' | 'alarm' | 'warning' | 'starting' | 'stopping';
  speed?: number;
  showStatus?: boolean;
  showSpeed?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  size: 64,
  status: 'stopped',
  speed: 1500,
  showStatus: true,
  showSpeed: false,
});

const fanRef = ref<SVGGElement | null>(null);
const statusRef = ref<SVGCircleElement | null>(null);
let rotationTween: gsap.core.Tween | null = null;
let statusTween: gsap.core.Tween | null = null;

const bodyColor = computed(() => {
  switch (props.status) {
    case 'running': return '#E8F5E9';
    case 'alarm': return '#FFEBEE';
    case 'warning': return '#FFF3E0';
    case 'starting':
    case 'stopping': return '#E3F2FD';
    default: return '#F5F7FA';
  }
});

const fanColor = computed(() => {
  switch (props.status) {
    case 'running': return '#67C23A';
    case 'alarm': return '#F56C6C';
    case 'warning': return '#E6A23C';
    default: return '#C0C4CC';
  }
});

const statusColor = computed(() => {
  switch (props.status) {
    case 'running': return '#67C23A';
    case 'alarm': return '#F56C6C';
    case 'warning': return '#E6A23C';
    case 'starting':
    case 'stopping': return '#409EFF';
    default: return '#909399';
  }
});

function startRotation(): void {
  if (!fanRef.value) return;
  
  const normalizedSpeed = Math.max(100, Math.min(3600, props.speed));
  const duration = 60 / normalizedSpeed; // Time for one revolution
  
  rotationTween = gsap.to(fanRef.value, {
    rotation: 360,
    duration: Math.max(0.2, duration),
    repeat: -1,
    ease: 'none',
    transformOrigin: 'center center',
  });
}

function stopRotation(immediate = false): void {
  if (rotationTween) {
    if (immediate) {
      rotationTween.kill();
    } else {
      // Slow down animation
      gsap.to(rotationTween, {
        timeScale: 0,
        duration: 2,
        ease: 'power2.out',
        onComplete: () => {
          rotationTween?.kill();
          rotationTween = null;
        },
      });
    }
    rotationTween = null;
  }
}

function startStatusBlink(): void {
  if (!statusRef.value) return;
  
  statusTween = gsap.to(statusRef.value, {
    opacity: 0.3,
    duration: 0.5,
    repeat: -1,
    yoyo: true,
    ease: 'power1.inOut',
  });
}

function stopStatusBlink(): void {
  if (statusTween) {
    statusTween.kill();
    statusTween = null;
  }
  if (statusRef.value) {
    gsap.set(statusRef.value, { opacity: 1 });
  }
}

watch(() => props.status, (newStatus) => {
  stopRotation(true);
  stopStatusBlink();
  
  if (newStatus === 'running') {
    startRotation();
  } else if (newStatus === 'starting' || newStatus === 'stopping') {
    startStatusBlink();
    // Slow rotation during startup/stop
    if (fanRef.value) {
      gsap.to(fanRef.value, {
        rotation: '+=180',
        duration: 2,
        ease: 'power2.inOut',
      });
    }
  } else if (newStatus === 'alarm') {
    startStatusBlink();
  }
}, { immediate: true });

watch(() => props.speed, () => {
  if (props.status === 'running') {
    stopRotation(true);
    startRotation();
  }
});

onMounted(() => {
  if (props.status === 'running') {
    startRotation();
  } else if (props.status === 'alarm' || props.status === 'starting' || props.status === 'stopping') {
    startStatusBlink();
  }
});

onUnmounted(() => {
  stopRotation(true);
  stopStatusBlink();
});
</script>

<style scoped>
.scada-motor {
  transition: filter 0.3s ease;
}

.scada-motor:hover {
  filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.2));
}

.status-indicator {
  filter: drop-shadow(0 0 3px currentColor);
}
</style>
