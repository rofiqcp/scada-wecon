<template>
  <div class="not-found-container">
    <el-empty description="404 - Page Not Found">
      <template #image>
        <el-icon :size="120" color="#909399"><WarningFilled /></el-icon>
      </template>
      <el-button type="primary" @click="goHome">Back to Home</el-button>
    </el-empty>
  </div>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router';
import { WarningFilled } from '@element-plus/icons-vue';

const router = useRouter();

const goHome = () => {
  router.push('/overview');
};
</script>

<style scoped lang="scss">
.not-found-container {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
  background: #f5f7fa;
}
</style>
