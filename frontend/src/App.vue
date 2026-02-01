<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue';
import { useAppStore } from '@/stores';
import MainLayout from '@/layouts/MainLayout.vue';

const appStore = useAppStore();

// Handle visibility change for MQTT reconnection
const handleVisibilityChange = () => {
  if (document.visibilityState === 'visible') {
    // Page became visible, could reconnect MQTT here
    console.log('Page visible - checking connection status');
  }
};

onMounted(() => {
  // Initialize app state
  appStore.setLoading(false);
  
  // Add visibility change listener
  document.addEventListener('visibilitychange', handleVisibilityChange);
});

onUnmounted(() => {
  document.removeEventListener('visibilitychange', handleVisibilityChange);
});
</script>

<template>
  <el-config-provider :locale="undefined" :size="'default'">
    <MainLayout>
      <router-view v-slot="{ Component, route }">
        <transition name="fade" mode="out-in">
          <keep-alive :include="['Overview']">
            <component :is="Component" :key="route.path" />
          </keep-alive>
        </transition>
      </router-view>
    </MainLayout>
  </el-config-provider>
</template>

<style>
/* Page transition */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

/* Slide transition */
.slide-enter-active,
.slide-leave-active {
  transition: transform 0.3s ease, opacity 0.3s ease;
}

.slide-enter-from {
  transform: translateX(20px);
  opacity: 0;
}

.slide-leave-to {
  transform: translateX(-20px);
  opacity: 0;
}
</style>
