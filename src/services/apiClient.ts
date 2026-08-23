import { ApiHandler } from '../server/apiRouter';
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
 * Modern API Client for License Plate Whitelist Management
 * Communicates with server endpoints and handles error states cleanly.
 */
export const api = {
  // --- Auth ---
  async getCurrentUser(): Promise<User> {
    try {
      const res = await fetch('/api/auth/me');
      if (res.ok) {
        const data = await res.json();
        return data.user;
      }
    } catch {
      // fallback
    }
    return ApiHandler.getCurrentUser();
  },

  async login(username: string, password?: string): Promise<{ success: boolean; user?: User; error?: string }> {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      if (res.ok) return await res.json();
    } catch {
      // fallback
    }
    return ApiHandler.handleLogin({ username, password });
  },

  async switchUser(userId: string): Promise<User | null> {
    return ApiHandler.setCurrentUser(userId);
  },

  // --- Plates Whitelist ---
  async getPlates(params?: { search?: string; status?: string }): Promise<PlateAuthorization[]> {
    try {
      const qs = new URLSearchParams(params as any).toString();
      const res = await fetch(`/api/plates?${qs}`);
      if (res.ok) {
        const data = await res.json();
        return data.plates;
      }
    } catch {
      // fallback
    }
    const res = await ApiHandler.getPlates(params || {});
    return res.plates;
  },

  async getPlateById(id: string): Promise<PlateAuthorization | null> {
    const res = await ApiHandler.getPlateById(id);
    return res.success ? (res.plate as PlateAuthorization) : null;
  },

  async getPlateHistory(plateId: string): Promise<PlateHistory[]> {
    const res = await ApiHandler.getPlateHistory(plateId);
    return res.success ? res.history : [];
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
    return ApiHandler.addPlate(data);
  },

  async updatePlate(id: string, data: {
    owner: string;
    company?: string;
    notes?: string;
    validFrom?: string;
    validUntil?: string | null;
    status?: PlateStatus;
  }): Promise<{ success: boolean; plate?: PlateAuthorization; error?: string; message?: string }> {
    return ApiHandler.updatePlate(id, data);
  },

  async togglePlateStatus(id: string, newStatus: 'ACTIVE' | 'INACTIVE', reason?: string): Promise<{ success: boolean; plate?: PlateAuthorization; error?: string; message?: string }> {
    return ApiHandler.togglePlateStatus(id, newStatus, reason);
  },

  async deletePlatePermanent(id: string, reason?: string): Promise<{ success: boolean; error?: string; message?: string }> {
    return ApiHandler.deletePlatePermanent(id, reason);
  },

  // --- Audit Logs ---
  async getAuditLogs(filter?: { user?: string; action?: string; result?: string; search?: string }): Promise<AuditLog[]> {
    const res = await ApiHandler.getAuditLogs(filter);
    return res.logs;
  },

  // --- SQL Integration & Config ---
  async getSqlConfig(): Promise<{ success: boolean; config?: SqlConnectionConfig; error?: string }> {
    return ApiHandler.getSqlConfig();
  },

  async updateSqlConfig(config: Partial<SqlConnectionConfig>): Promise<{ success: boolean; config?: SqlConnectionConfig; error?: string; message?: string }> {
    return ApiHandler.updateSqlConfig(config);
  },

  async testSqlConnection(): Promise<any> {
    return ApiHandler.testSqlConnection();
  },

  async testSqlQuery(queryTemplate: string, params: any): Promise<any> {
    return ApiHandler.testSqlQuery(queryTemplate, params);
  },

  async getDesktopDbRecords(): Promise<{ success: boolean; records?: DesktopBarrierRecord[]; error?: string }> {
    return ApiHandler.getDesktopDbRecords();
  },

  async simulateBarrierScan(plate: string): Promise<any> {
    return ApiHandler.simulateBarrierScan(plate);
  },

  async toggleSimulatedSqlFailure(simulate: boolean): Promise<boolean> {
    const res = await ApiHandler.toggleSimulatedSqlFailure(simulate);
    return res.simulateSqlFailure;
  },

  // --- User Management ---
  async getUsers(): Promise<User[]> {
    const res = await ApiHandler.getUsers();
    return res.users;
  },

  async toggleUserStatus(userId: string): Promise<{ success: boolean; user?: User; error?: string }> {
    return ApiHandler.toggleUserStatus(userId);
  },

  async createUser(userData: {
    username: string;
    fullName: string;
    role: UserRole;
    badgeNumber: string;
    email: string;
  }): Promise<{ success: boolean; user?: User; error?: string }> {
    return ApiHandler.createUser(userData);
  },

  // --- Scanner Management & Diagnostics ---
  async getScanners(): Promise<ScannerDeviceConfig[]> {
    const res = await ApiHandler.getScanners();
    return res.scanners;
  },

  async addScanner(config: Omit<ScannerDeviceConfig, 'id' | 'status'>): Promise<{ success: boolean; scanner?: ScannerDeviceConfig; error?: string; message?: string }> {
    return ApiHandler.addScanner(config);
  },

  async updateScanner(id: string, updates: Partial<ScannerDeviceConfig>): Promise<{ success: boolean; scanner?: ScannerDeviceConfig; error?: string; message?: string }> {
    return ApiHandler.updateScanner(id, updates);
  },

  async deleteScanner(id: string): Promise<{ success: boolean; message?: string; error?: string }> {
    return ApiHandler.deleteScanner(id);
  },

  async setDefaultScanner(id: string): Promise<{ success: boolean; message?: string }> {
    return ApiHandler.setDefaultScanner(id);
  },

  async testScannerConnection(id: string): Promise<any> {
    return ApiHandler.runScannerDiagnostics(id);
  },

  // --- Stats ---
  async getStats(): Promise<SystemStats> {
    const res = await ApiHandler.getStats();
    return res.stats;
  }
};
