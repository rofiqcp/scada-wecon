// ============================================
// SCADA WECON - API Service
// HTTP client for backend communication
// ============================================

import { ref } from 'vue';
import type { Device, Alarm, User, TelemetryData, DashboardOverview } from '@/types';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api';

// Authentication token storage
const token = ref<string | null>(localStorage.getItem('scada_token'));
const currentUser = ref<User | null>(null);

// Generic API request handler
async function request<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`;
  
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...options.headers,
  };

  if (token.value) {
    (headers as Record<string, string>)['Authorization'] = `Bearer ${token.value}`;
  }

  const response = await fetch(url, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Network error' }));
    throw new Error(error.error || `HTTP ${response.status}`);
  }

  return response.json();
}

// ============================================
// Authentication API
// ============================================

export const authApi = {
  async login(username: string, password: string): Promise<{ token: string; user: User }> {
    const response = await request<{ success: boolean; data: { token: string; user: User } }>(
      '/auth/login',
      {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      }
    );
    
    if (response.success) {
      token.value = response.data.token;
      currentUser.value = response.data.user;
      localStorage.setItem('scada_token', response.data.token);
    }
    
    return response.data;
  },

  async register(data: { username: string; password: string; email?: string; phone?: string }) {
    const response = await request<{ success: boolean; data: { token: string; user: User } }>(
      '/auth/register',
      {
        method: 'POST',
        body: JSON.stringify(data),
      }
    );
    
    if (response.success) {
      token.value = response.data.token;
      currentUser.value = response.data.user;
      localStorage.setItem('scada_token', response.data.token);
    }
    
    return response.data;
  },

  async getCurrentUser(): Promise<User> {
    const response = await request<{ success: boolean; data: User }>('/auth/me');
    currentUser.value = response.data;
    return response.data;
  },

  async changePassword(currentPassword: string, newPassword: string) {
    return request('/auth/password', {
      method: 'PUT',
      body: JSON.stringify({ currentPassword, newPassword }),
    });
  },

  logout() {
    token.value = null;
    currentUser.value = null;
    localStorage.removeItem('scada_token');
  },

  isAuthenticated(): boolean {
    return !!token.value;
  },

  getToken(): string | null {
    return token.value;
  },

  getUser(): User | null {
    return currentUser.value;
  },
};

// ============================================
// Devices API
// ============================================

export const devicesApi = {
  async getAll(params?: {
    status?: string;
    type?: string;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<{ devices: Device[]; pagination: any }> {
    const query = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) query.append(key, String(value));
      });
    }
    const response = await request<{ success: boolean; data: any }>(
      `/devices?${query.toString()}`
    );
    return response.data;
  },

  async getStats() {
    const response = await request<{ success: boolean; data: any }>('/devices/stats');
    return response.data;
  },

  async getById(id: string): Promise<Device> {
    const response = await request<{ success: boolean; data: Device }>(`/devices/${id}`);
    return response.data;
  },

  async create(device: Partial<Device>): Promise<Device> {
    const response = await request<{ success: boolean; data: Device }>('/devices', {
      method: 'POST',
      body: JSON.stringify(device),
    });
    return response.data;
  },

  async update(id: string, device: Partial<Device>): Promise<Device> {
    const response = await request<{ success: boolean; data: Device }>(`/devices/${id}`, {
      method: 'PUT',
      body: JSON.stringify(device),
    });
    return response.data;
  },

  async delete(id: string) {
    return request(`/devices/${id}`, { method: 'DELETE' });
  },

  async addTags(deviceId: string, tags: any[]) {
    const response = await request<{ success: boolean; data: any[] }>(
      `/devices/${deviceId}/tags`,
      {
        method: 'POST',
        body: JSON.stringify({ tags }),
      }
    );
    return response.data;
  },

  async sendCommand(deviceId: string, command: string, params?: any) {
    return request(`/devices/${deviceId}/command`, {
      method: 'POST',
      body: JSON.stringify({ command, params }),
    });
  },
};

// ============================================
// Alarms API
// ============================================

export const alarmsApi = {
  async getAll(params?: {
    status?: string;
    priority?: string;
    deviceId?: string;
    startDate?: string;
    endDate?: string;
    page?: number;
    limit?: number;
  }): Promise<{ alarms: Alarm[]; pagination: any }> {
    const query = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) query.append(key, String(value));
      });
    }
    const response = await request<{ success: boolean; data: any }>(
      `/alarms?${query.toString()}`
    );
    return response.data;
  },

  async getActive(): Promise<Alarm[]> {
    const response = await request<{ success: boolean; data: Alarm[] }>('/alarms/active');
    return response.data;
  },

  async getStats() {
    const response = await request<{ success: boolean; data: any }>('/alarms/stats');
    return response.data;
  },

  async getById(id: string): Promise<Alarm> {
    const response = await request<{ success: boolean; data: Alarm }>(`/alarms/${id}`);
    return response.data;
  },

  async acknowledge(id: string): Promise<Alarm> {
    const response = await request<{ success: boolean; data: Alarm }>(
      `/alarms/${id}/acknowledge`,
      { method: 'PUT' }
    );
    return response.data;
  },

  async resolve(id: string, notes?: string): Promise<Alarm> {
    const response = await request<{ success: boolean; data: Alarm }>(
      `/alarms/${id}/resolve`,
      {
        method: 'PUT',
        body: JSON.stringify({ notes }),
      }
    );
    return response.data;
  },

  async acknowledgeAll() {
    return request('/alarms/acknowledge-all', { method: 'PUT' });
  },

  async delete(id: string) {
    return request(`/alarms/${id}`, { method: 'DELETE' });
  },

  async clearResolved() {
    return request('/alarms/clear-resolved', { method: 'POST' });
  },
};

// ============================================
// Telemetry API
// ============================================

export const telemetryApi = {
  async get(params?: {
    deviceId?: string;
    tagName?: string;
    startTime?: string;
    endTime?: string;
    limit?: number;
  }): Promise<TelemetryData[]> {
    const query = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) query.append(key, String(value));
      });
    }
    const response = await request<{ success: boolean; data: TelemetryData[] }>(
      `/telemetry?${query.toString()}`
    );
    return response.data;
  },

  async getLatest(deviceId?: string): Promise<Record<string, any>> {
    const query = deviceId ? `?deviceId=${deviceId}` : '';
    const response = await request<{ success: boolean; data: Record<string, any> }>(
      `/telemetry/latest${query}`
    );
    return response.data;
  },

  async getDeviceTelemetry(
    deviceId: string,
    params?: {
      tagName?: string;
      startTime?: string;
      endTime?: string;
      limit?: number;
    }
  ): Promise<TelemetryData[]> {
    const query = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) query.append(key, String(value));
      });
    }
    const response = await request<{ success: boolean; data: TelemetryData[] }>(
      `/telemetry/device/${deviceId}?${query.toString()}`
    );
    return response.data;
  },

  async getTagHistory(
    deviceId: string,
    tagName: string,
    params?: {
      startTime?: string;
      endTime?: string;
      interval?: string;
      aggregation?: string;
    }
  ) {
    const query = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) query.append(key, String(value));
      });
    }
    const response = await request<{ success: boolean; data: any }>(
      `/telemetry/history?deviceId=${deviceId}&tagName=${tagName}&${query.toString()}`
    );
    return response.data;
  },

  async deleteDeviceTelemetry(deviceId: string, before?: string) {
    const query = before ? `?before=${before}` : '';
    return request(`/telemetry/device/${deviceId}${query}`, { method: 'DELETE' });
  },
};

// ============================================
// Dashboard API
// ============================================

export const dashboardApi = {
  async getOverview(): Promise<DashboardOverview> {
    const response = await request<{ success: boolean; data: DashboardOverview }>(
      '/dashboard/overview'
    );
    return response.data;
  },

  async getWidgets() {
    const response = await request<{ success: boolean; data: any }>('/dashboard/widgets');
    return response.data;
  },

  async getSystem() {
    const response = await request<{ success: boolean; data: any }>('/dashboard/system');
    return response.data;
  },

  async getLive() {
    const response = await request<{ success: boolean; data: any }>('/dashboard/live');
    return response.data;
  },

  async getAnnouncements() {
    const response = await request<{ success: boolean; data: any[] }>('/dashboard/announcements');
    return response.data;
  },

  async createAnnouncement(data: { title: string; content: string; type?: string; expiresAt?: string }) {
    const response = await request<{ success: boolean; data: any }>(
      '/dashboard/announcements',
      {
        method: 'POST',
        body: JSON.stringify(data),
      }
    );
    return response.data;
  },

  async deleteAnnouncement(id: number) {
    return request(`/dashboard/announcements/${id}`, { method: 'DELETE' });
  },
};

// ============================================
// Health Check
// ============================================

export async function checkBackendHealth(): Promise<boolean> {
  try {
    const response = await fetch(`${API_BASE_URL.replace('/api', '')}/health`);
    return response.ok;
  } catch {
    return false;
  }
}

// Export all APIs
export default {
  auth: authApi,
  devices: devicesApi,
  alarms: alarmsApi,
  telemetry: telemetryApi,
  dashboard: dashboardApi,
  checkHealth: checkBackendHealth,
};
