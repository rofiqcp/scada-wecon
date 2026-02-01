<template>
  <svg
    :width="size"
    :height="size"
    viewBox="0 0 64 64"
    xmlns="http://www.w3.org/2000/svg"
    class="scada-pump"
  >
    <!-- Pump Body -->
    <circle
      cx="32"
      cy="32"
      r="24"
      :fill="bodyColor"
      stroke="#303133"
      stroke-width="2"
    />
    
    <!-- Pump Housing -->
    <circle
      cx="32"
      cy="32"
      r="18"
      fill="#E4E7ED"
      stroke="#909399"
      stroke-width="1.5"
    />
    
    <!-- Impeller (animated) -->
    <g ref="impellerRef" :style="{ transformOrigin: '32px 32px' }">
      <path
        d="M32 20 L36 32 L32 44 L28 32 Z"
        :fill="impellerColor"
        stroke="#303133"
        stroke-width="1"
      />
      <path
        d="M20 32 L32 36 L44 32 L32 28 Z"
        :fill="impellerColor"
        stroke="#303133"
        stroke-width="1"
      />
    </g>
    
    <!-- Center Hub -->
    <circle
      cx="32"
      cy="32"
      r="5"
      fill="#606266"
      stroke="#303133"
      stroke-width="1"
    />
    
    <!-- Inlet Pipe -->
    <rect
      x="0"
      y="28"
      width="10"
      height="8"
      :fill="pipeColor"
      stroke="#303133"
      stroke-width="1"
    />
    
    <!-- Outlet Pipe -->
    <rect
      x="54"
      y="28"
      width="10"
      height="8"
      :fill="pipeColor"
      stroke="#303133"
      stroke-width="1"
    />
    
    <!-- Status Indicator -->
    <circle
      v-if="showStatus"
      ref="statusRef"
      cx="52"
      cy="12"
      r="6"
      :fill="statusColor"
      class="status-indicator"
    />
  </svg>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from 'vue';
import gsap from 'gsap';

interface Props {
  size?: number;
  status?: 'running' | 'stopped' | 'alarm' | 'warning';
  speed?: number; // RPM visualization (affects rotation speed)
  showStatus?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  size: 64,
  status: 'stopped',
  speed: 1,
  showStatus: true,
});

const impellerRef = ref<SVGGElement | null>(null);
const statusRef = ref<SVGCircleElement | null>(null);
let rotationTween: gsap.core.Tween | null = null;
let statusTween: gsap.core.Tween | null = null;

const bodyColor = computed(() => {
  switch (props.status) {
    case 'running': return '#E8F5E9';
    case 'alarm': return '#FFEBEE';
    case 'warning': return '#FFF3E0';
    default: return '#F5F7FA';
  }
});

const impellerColor = computed(() => {
  switch (props.status) {
    case 'running': return '#67C23A';
    case 'alarm': return '#F56C6C';
    case 'warning': return '#E6A23C';
    default: return '#909399';
  }
});

const pipeColor = computed(() => '#C0C4CC');

const statusColor = computed(() => {
  switch (props.status) {
    case 'running': return '#67C23A';
    case 'alarm': return '#F56C6C';
    case 'warning': return '#E6A23C';
    default: return '#909399';
  }
});

function startRotation(): void {
  if (!impellerRef.value) return;
  
  const duration = Math.max(0.5, 3 / props.speed);
  
  rotationTween = gsap.to(impellerRef.value, {
    rotation: 360,
    duration,
    repeat: -1,
    ease: 'none',
    transformOrigin: 'center center',
  });
}

function stopRotation(): void {
  if (rotationTween) {
    rotationTween.kill();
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
  stopRotation();
  stopStatusBlink();
  
  if (newStatus === 'running') {
    startRotation();
  } else if (newStatus === 'alarm') {
    startStatusBlink();
  }
}, { immediate: true });

watch(() => props.speed, () => {
  if (props.status === 'running') {
    stopRotation();
    startRotation();
  }
});

onMounted(() => {
  if (props.status === 'running') {
    startRotation();
  } else if (props.status === 'alarm') {
    startStatusBlink();
  }
});

onUnmounted(() => {
  stopRotation();
  stopStatusBlink();
});
</script>

<style scoped>
.scada-pump {
  transition: filter 0.3s ease;
}

.scada-pump:hover {
  filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.2));
}

.status-indicator {
  filter: drop-shadow(0 0 3px currentColor);
}
</style>
