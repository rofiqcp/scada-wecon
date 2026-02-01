import { createPinia } from 'pinia';

export const pinia = createPinia();

export * from './appStore';
export * from './deviceStore';
export * from './alarmStore';
