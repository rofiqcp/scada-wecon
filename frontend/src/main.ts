import { createApp } from 'vue';
import { createPinia } from 'pinia';
import ElementPlus from 'element-plus';
import 'element-plus/dist/index.css';
import * as ElementPlusIconsVue from '@element-plus/icons-vue';

import App from './App.vue';
import router from './router';

// Import global styles
import './styles/index.scss';

// Create app instance
const app = createApp(App);

// Register Element Plus Icons
for (const [key, component] of Object.entries(ElementPlusIconsVue)) {
  app.component(key, component);
}

// Use plugins
app.use(createPinia());
app.use(router);
app.use(ElementPlus, {
  size: 'default',
  zIndex: 3000,
});

// Global error handler
app.config.errorHandler = (err, instance, info) => {
  console.error('Global error:', err);
  console.error('Component:', instance);
  console.error('Info:', info);
};

// Mount app
app.mount('#app');