<template>
  <svg
    :width="size"
    :height="size"
    viewBox="0 0 64 64"
    xmlns="http://www.w3.org/2000/svg"
    class="scada-valve"
  >
    <!-- Valve Body -->
    <rect
      x="8"
      y="24"
      width="48"
      height="16"
      rx="2"
      :fill="bodyColor"
      stroke="#303133"
      stroke-width="2"
    />
    
    <!-- Left Flange -->
    <rect
      x="4"
      y="22"
      width="8"
      height="20"
      rx="1"
      fill="#606266"
      stroke="#303133"
      stroke-width="1"
    />
    
    <!-- Right Flange -->
    <rect
      x="52"
      y="22"
      width="8"
      height="20"
      rx="1"
      fill="#606266"
      stroke="#303133"
      stroke-width="1"
    />
    
    <!-- Stem -->
    <rect
      x="30"
      y="8"
      width="4"
      height="18"
      fill="#909399"
      stroke="#303133"
      stroke-width="1"
    />
    
    <!-- Handwheel -->
    <g ref="handwheelRef" :style="{ transformOrigin: '32px 10px' }">
      <circle
        cx="32"
        cy="10"
        r="8"
        fill="none"
        stroke="#303133"
        stroke-width="2"
      />
      <line x1="24" y1="10" x2="40" y2="10" stroke="#303133" stroke-width="2" />
      <line x1="32" y1="2" x2="32" y2="18" stroke="#303133" stroke-width="2" />
      <circle cx="32" cy="10" r="3" fill="#606266" />
    </g>
    
    <!-- Flow Indicator (inside valve) -->
    <rect
      v-if="isOpen"
      x="20"
      y="30"
      width="24"
      height="4"
      :fill="flowColor"
      class="flow-indicator"
    />
    
    <!-- Closed Indicator -->
    <line
      v-if="!isOpen"
      x1="20"
      y1="32"
      x2="44"
      y2="32"
      stroke="#F56C6C"
      stroke-width="4"
      stroke-linecap="round"
    />
    
    <!-- Position Text -->
    <text
      x="32"
      y="58"
      text-anchor="middle"
      font-size="10"
      :fill="textColor"
      font-weight="500"
    >
      {{ isOpen ? 'OPEN' : 'CLOSED' }}
    </text>
    
    <!-- Status Indicator -->
    <circle
      v-if="showStatus"
      ref="statusRef"
      cx="56"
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
  size?: number;
  status?: 'open' | 'closed' | 'opening' | 'closing' | 'fault';
  position?: number; // 0-100 for modulating valves
  showStatus?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  size: 64,
  status: 'closed',
  position: 0,
  showStatus: true,
});

const emit = defineEmits<{
  (e: 'toggle'): void;
}>();

const handwheelRef = ref<SVGGElement | null>(null);
const statusRef = ref<SVGCircleElement | null>(null);
let statusTween: gsap.core.Tween | null = null;

const isOpen = computed(() => 
  props.status === 'open' || props.status === 'opening' || props.position > 50
);

const bodyColor = computed(() => {
  switch (props.status) {
    case 'open': return '#E8F5E9';
    case 'closed': return '#FFEBEE';
    case 'opening':
    case 'closing': return '#FFF3E0';
    case 'fault': return '#FFCDD2';
    default: return '#F5F7FA';
  }
});

const flowColor = computed(() => '#4FC3F7');

const textColor = computed(() => {
  if (props.status === 'fault') return '#F56C6C';
  return isOpen.value ? '#67C23A' : '#F56C6C';
});

const statusColor = computed(() => {
  switch (props.status) {
    case 'open': return '#67C23A';
    case 'closed': return '#909399';
    case 'opening':
    case 'closing': return '#E6A23C';
    case 'fault': return '#F56C6C';
    default: return '#909399';
  }
});

function animateHandwheel(toOpen: boolean): void {
  if (!handwheelRef.value) return;
  
  gsap.to(handwheelRef.value, {
    rotation: toOpen ? 0 : 90,
    duration: 0.5,
    ease: 'power2.inOut',
    transformOrigin: 'center center',
  });
}

function startStatusBlink(): void {
  if (!statusRef.value) return;
  
  statusTween = gsap.to(statusRef.value, {
    opacity: 0.3,
    duration: 0.3,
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

watch(() => props.status, (newStatus, oldStatus) => {
  stopStatusBlink();
  
  if (newStatus === 'open' && oldStatus !== 'open') {
    animateHandwheel(true);
  } else if (newStatus === 'closed' && oldStatus !== 'closed') {
    animateHandwheel(false);
  } else if (newStatus === 'opening' || newStatus === 'closing') {
    startStatusBlink();
  } else if (newStatus === 'fault') {
    startStatusBlink();
  }
}, { immediate: false });

onMounted(() => {
  if (props.status === 'open') {
    gsap.set(handwheelRef.value, { rotation: 0 });
  } else {
    gsap.set(handwheelRef.value, { rotation: 90 });
  }
  
  if (props.status === 'opening' || props.status === 'closing' || props.status === 'fault') {
    startStatusBlink();
  }
});

onUnmounted(() => {
  stopStatusBlink();
});
</script>

<style scoped>
.scada-valve {
  cursor: pointer;
  transition: filter 0.3s ease;
}

.scada-valve:hover {
  filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.2));
}

.flow-indicator {
  animation: flowPulse 1s ease-in-out infinite;
}

@keyframes flowPulse {
  0%, 100% { opacity: 0.6; }
  50% { opacity: 1; }
}

.status-indicator {
  filter: drop-shadow(0 0 3px currentColor);
}
</style>
