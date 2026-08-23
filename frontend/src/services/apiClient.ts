import {
  User,
  PlateAuthorization,
  PlateHistory,
  AuditLog,
  SqlConnectionConfig,
  DesktopBarrierRecord,
  SystemStats,
  PlateStatus,
  UserRole
} from '../types';
import { ScannerDeviceConfig } from '../types/scanner';

/**
 * API Client for License Plate Whitelist Management.
 * All calls go to the Express backend over HTTP (proxied by Vite in dev).
 * Authenticated with a Bearer token issued at login (stored in localStorage).
 */

const TOKEN_KEY = 'secuplate_token';

export const getToken = (): string | null => localStorage.getItem(TOKEN_KEY);
export const setToken = (token: string): void => localStorage.setItem(TOKEN_KEY, token);
export const clearToken = (): void => localStorage.removeItem(TOKEN_KEY);

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options?.headers as Record<string, string>) || {}),
  };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(path, { ...options, headers });

  if (res.status === 401) {
    clearToken();
    const err: any = new Error('Session expirée ou non authentifiée.');
    err.unauthorized = true;
    throw err;
  }

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const body = await res.json();
      if (body && body.error) message = body.error;
    } catch {
      // ignore body parse errors
    }
    throw new Error(message);
  }
  return res.json();
}

export const api = {
  // --- Auth ---
  async getCurrentUser(): Promise<User> {
    const data = await request<{ user: User }>('/api/auth/me');
    return data.user;
  },

  async login(username: string, password?: string): Promise<{ success: boolean; user?: User; error?: string }> {
    const data = await request<{ success: boolean; token?: string; user?: User; error?: string }>(
      '/api/auth/login',
      { method: 'POST', body: JSON.stringify({ username, password }) }
    );
    if (data.success && data.token) setToken(data.token);
    return data;
  },

  async logout(): Promise<void> {
    try {
      await request('/api/auth/logout', { method: 'POST' });
    } finally {
      clearToken();
    }
  },

  async changePassword(currentPassword: string, newPassword: string): Promise<{ success: boolean; error?: string; message?: string }> {
    return request('/api/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    });
  },

  // --- Plates Whitelist ---
  async getPlates(params?: { search?: string; status?: string }): Promise<PlateAuthorization[]> {
    const qs = new URLSearchParams(
      Object.entries(params || {}).filter(([, v]) => v) as [string, string][]
    ).toString();
    const data = await request<{ plates: PlateAuthorization[] }>(`/api/plates${qs ? `?${qs}` : ''}`);
    return data.plates;
  },

  async getPlateById(id: string): Promise<PlateAuthorization | null> {
    try {
      const data = await request<{ success: boolean; plate?: PlateAuthorization }>(`/api/plates/${id}`);
      return data.success && data.plate ? data.plate : null;
    } catch {
      return null;
    }
  },

  async getPlateHistory(plateId: string): Promise<PlateHistory[]> {
    try {
      const data = await request<{ history: PlateHistory[] }>(`/api/plates/${plateId}/history`);
      return data.history;
    } catch {
      return [];
    }
  },

  async addPlate(data: {
    licensePlate: string;
    owner: string;
    company?: string;
    notes?: string;
    validFrom?: string;
    validUntil?: string | null;
    status?: PlateStatus;
  }): Promise<{ success: boolean; plate?: PlateAuthorization; error?: string; isDuplicate?: boolean; existingPlate?: PlateAuthorization; message?: string }> {
    return request('/api/plates', { method: 'POST', body: JSON.stringify(data) });
  },

  async updatePlate(id: string, data: {
    owner: string;
    company?: string;
    notes?: string;
    validFrom?: string;
    validUntil?: string | null;
    status?: PlateStatus;
  }): Promise<{ success: boolean; plate?: PlateAuthorization; error?: string; message?: string }> {
    return request(`/api/plates/${id}`, { method: 'PUT', body: JSON.stringify(data) });
  },

  async togglePlateStatus(id: string, newStatus: 'ACTIVE' | 'INACTIVE', reason?: string): Promise<{ success: boolean; plate?: PlateAuthorization; error?: string; message?: string }> {
    return request(`/api/plates/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ newStatus, reason }),
    });
  },

  async deletePlatePermanent(id: string, reason?: string): Promise<{ success: boolean; error?: string; message?: string }> {
    return request(`/api/plates/${id}${reason ? `?reason=${encodeURIComponent(reason)}` : ''}`, {
      method: 'DELETE',
    });
  },

  // --- Audit Logs ---
  async getAuditLogs(filter?: { user?: string; action?: string; result?: string; search?: string }): Promise<AuditLog[]> {
    const qs = new URLSearchParams(
      Object.entries(filter || {}).filter(([, v]) => v) as [string, string][]
    ).toString();
    const data = await request<{ logs: AuditLog[] }>(`/api/audit-logs${qs ? `?${qs}` : ''}`);
    return data.logs;
  },

  // --- SQL Integration & Config ---
  async getSqlConfig(): Promise<{ success: boolean; config?: SqlConnectionConfig; error?: string }> {
    return request('/api/sql/config');
  },

  async updateSqlConfig(config: Partial<SqlConnectionConfig>): Promise<{ success: boolean; config?: SqlConnectionConfig; error?: string; message?: string }> {
    return request('/api/sql/config', { method: 'PUT', body: JSON.stringify(config) });
  },

  async testSqlConnection(): Promise<any> {
    return request('/api/sql/test-connection', { method: 'POST' });
  },

  async testSqlQuery(queryTemplate: string, params: any): Promise<any> {
    return request('/api/sql/test-query', {
      method: 'POST',
      body: JSON.stringify({ queryTemplate, params }),
    });
  },

  async getDesktopDbRecords(): Promise<{ success: boolean; records?: DesktopBarrierRecord[]; error?: string }> {
    return request('/api/sql/desktop-records');
  },

  async simulateBarrierScan(plate: string): Promise<any> {
    return request('/api/sql/simulate-barrier', {
      method: 'POST',
      body: JSON.stringify({ plate }),
    });
  },

  async toggleSimulatedSqlFailure(simulate: boolean): Promise<boolean> {
    const data = await request<{ simulateSqlFailure: boolean }>('/api/sql/toggle-failure', {
      method: 'POST',
      body: JSON.stringify({ simulate }),
    });
    return data.simulateSqlFailure;
  },

  // --- User Management ---
  async getUsers(): Promise<User[]> {
    const data = await request<{ users: User[] }>('/api/users');
    return data.users;
  },

  async toggleUserStatus(userId: string): Promise<{ success: boolean; user?: User; error?: string }> {
    return request(`/api/users/${userId}/toggle-status`, { method: 'PATCH' });
  },

  async createUser(userData: {
    username: string;
    fullName: string;
    role: UserRole;
    badgeNumber: string;
    email: string;
  }): Promise<{ success: boolean; user?: User; error?: string }> {
    return request('/api/users', { method: 'POST', body: JSON.stringify(userData) });
  },

  async updateUser(userId: string, data: {
    fullName?: string;
    email?: string;
    badgeNumber?: string;
    role?: UserRole;
  }): Promise<{ success: boolean; user?: User; error?: string; message?: string }> {
    return request(`/api/users/${userId}`, { method: 'PUT', body: JSON.stringify(data) });
  },

  async deleteUser(userId: string): Promise<{ success: boolean; error?: string; message?: string }> {
    return request(`/api/users/${userId}`, { method: 'DELETE' });
  },

  async adminResetPassword(userId: string, newPassword: string): Promise<{ success: boolean; error?: string; message?: string }> {
    return request(`/api/users/${userId}/password`, { method: 'PATCH', body: JSON.stringify({ newPassword }) });
  },

  // --- Scanner Management & Diagnostics ---
  async getScanners(): Promise<ScannerDeviceConfig[]> {
    const data = await request<{ scanners: ScannerDeviceConfig[] }>('/api/scanners');
    return data.scanners;
  },

  async addScanner(config: Omit<ScannerDeviceConfig, 'id' | 'status'>): Promise<{ success: boolean; scanner?: ScannerDeviceConfig; error?: string; message?: string }> {
    return request('/api/scanners', { method: 'POST', body: JSON.stringify(config) });
  },

  async updateScanner(id: string, updates: Partial<ScannerDeviceConfig>): Promise<{ success: boolean; scanner?: ScannerDeviceConfig; error?: string; message?: string }> {
    return request(`/api/scanners/${id}`, { method: 'PUT', body: JSON.stringify(updates) });
  },

  async deleteScanner(id: string): Promise<{ success: boolean; message?: string; error?: string }> {
    return request(`/api/scanners/${id}`, { method: 'DELETE' });
  },

  async setDefaultScanner(id: string): Promise<{ success: boolean; message?: string }> {
    return request(`/api/scanners/${id}/default`, { method: 'POST' });
  },

  async testScannerConnection(id: string): Promise<any> {
    return request(`/api/scanners/${id}/test`, { method: 'POST' });
  },

  // --- Stats ---
  async getStats(): Promise<SystemStats> {
    const data = await request<{ stats: SystemStats }>('/api/stats');
    return data.stats;
  }
};
