import { db } from './db';
import { SqlBridgeService } from './sqlBridge';
import { ScannerManagerService } from './scannerManager';
import { User, PlateAuthorization, UserRole, PlateStatus, AuditLog, PlateHistory } from './types';
import { ScannerDeviceConfig } from './scanner.types';

export class ApiHandler {
  // Current active user in session (defaults to security01 for agent ease, or customizable)
  private static activeUserId: string = 'usr_sec01';

  public static getCurrentUser(): User {
    const user = db.users.find(u => u.id === this.activeUserId);
    return user || db.users[1]; // fallback to security01
  }

  public static setActiveUserId(userId: string): void {
    if (db.users.some(u => u.id === userId && u.active)) {
      this.activeUserId = userId;
    }
  }

  public static setCurrentUser(userId: string): User | null {
    const user = db.users.find(u => u.id === userId);
    if (user && user.active) {
      this.setActiveUserId(user.id);
      user.lastLoginAt = new Date().toISOString();
      return user;
    }
    return null;
  }

  public static logAudit(params: {
    user: string;
    role: UserRole;
    action: any;
    targetEntity: any;
    targetId?: string;
    licensePlate?: string;
    result: 'SUCCESS' | 'FAILED';
    details: string;
    errorMessage?: string;
    beforeSnapshot?: any;
    afterSnapshot?: any;
    sqlQueryExecuted?: string;
  }) {
    const log: AuditLog = {
      id: `aud_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      timestamp: new Date().toISOString(),
      user: params.user,
      role: params.role,
      action: params.action,
      targetEntity: params.targetEntity,
      targetId: params.targetId,
      licensePlate: params.licensePlate,
      result: params.result,
      errorMessage: params.errorMessage,
      ipAddress: '192.168.1.104',
      details: params.details,
      beforeSnapshot: params.beforeSnapshot,
      afterSnapshot: params.afterSnapshot,
      sqlQueryExecuted: params.sqlQueryExecuted
    };

    db.auditLogs.unshift(log);
    // Keep max 500 logs in memory
    if (db.auditLogs.length > 500) {
      db.auditLogs.pop();
    }
  }

  public static logPlateHistory(params: {
    plateId: string;
    licensePlate: string;
    action: any;
    performedBy: string;
    userRole: UserRole;
    details: string;
    previousState?: any;
    newState?: any;
    sqlOperationResult: 'SUCCESS' | 'FAILED' | 'SKIPPED';
    sqlMessage?: string;
  }) {
    const hist: PlateHistory = {
      id: `hist_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      plateId: params.plateId,
      licensePlate: params.licensePlate,
      action: params.action,
      timestamp: new Date().toISOString(),
      performedBy: params.performedBy,
      userRole: params.userRole,
      details: params.details,
      previousState: params.previousState,
      newState: params.newState,
      sqlOperationResult: params.sqlOperationResult,
      sqlMessage: params.sqlMessage
    };

    db.history.unshift(hist);
  }

  // --- Handlers ---

  public static async handleLogin(body: { username: string; password?: string }) {
    const res = db.validateCredentials(body.username || '', body.password || '');

    if (!res.success || !res.user) {
      this.logAudit({
        user: body.username || 'unknown',
        role: 'SECURITY_AGENT',
        action: 'LOGIN',
        targetEntity: 'SESSION',
        result: 'FAILED',
        details: `Failed login attempt for '${body.username}'.`,
        errorMessage: res.error
      });
      return { success: false, error: res.error, lockedUntil: res.lockedUntil };
    }

    const session = db.createSession(res.user.id);
    this.setActiveUserId(res.user.id);

    this.logAudit({
      user: res.user.username,
      role: res.user.role,
      action: 'LOGIN',
      targetEntity: 'SESSION',
      result: 'SUCCESS',
      details: `User ${res.user.fullName} (${res.user.username}) successfully authenticated.`
    });

    return { success: true, token: session.token, user: session.user, expiresAt: session.expiresAt };
  }

  public static async logout(token?: string) {
    const user = this.getCurrentUser();
    if (token) db.deleteSession(token);
    this.logAudit({
      user: user.username,
      role: user.role,
      action: 'LOGOUT',
      targetEntity: 'SESSION',
      result: 'SUCCESS',
      details: `User ${user.fullName} (${user.username}) signed out.`
    });
    return { success: true };
  }

  public static async changePassword(body: { currentPassword?: string; newPassword?: string }) {
    const currentUser = this.getCurrentUser();
    const current = (body.currentPassword || '').toString();
    const next = (body.newPassword || '').toString();

    // Verify current password using the same lookup as validateCredentials
    const expected = db.userPasswords[currentUser.username] || db.userPasswords[currentUser.id] || 'Admin@2026!';
    if (!current || current !== expected) {
      this.logAudit({
        user: currentUser.username,
        role: currentUser.role,
        action: 'PASSWORD_CHANGE',
        targetEntity: 'USER',
        targetId: currentUser.id,
        result: 'FAILED',
        details: `Failed password change attempt for '${currentUser.username}'.`,
        errorMessage: 'Incorrect current password'
      });
      return { success: false, error: 'Mot de passe actuel incorrect.' };
    }

    if (next.length < 8) {
      return { success: false, error: 'Le nouveau mot de passe doit contenir au moins 8 caractères.' };
    }
    if (next === current) {
      return { success: false, error: 'Le nouveau mot de passe doit être différent de l\'actuel.' };
    }

    db.userPasswords[currentUser.username] = next;
    db.userPasswords[currentUser.id] = next;

    this.logAudit({
      user: currentUser.username,
      role: currentUser.role,
      action: 'PASSWORD_CHANGE',
      targetEntity: 'USER',
      targetId: currentUser.id,
      result: 'SUCCESS',
      details: `Password changed for user '${currentUser.username}' (${currentUser.fullName}).`
    });

    return { success: true, message: 'Mot de passe modifié avec succès.' };
  }

  public static async getPlates(query: { search?: string; status?: string }) {
    let plates = db.getRefreshedPlates();

    if (query.search) {
      const s = query.search.trim().toUpperCase();
      plates = plates.filter(p => 
        p.licensePlate.toUpperCase().includes(s) ||
        p.owner.toUpperCase().includes(s) ||
        (p.company && p.company.toUpperCase().includes(s)) ||
        (p.notes && p.notes.toUpperCase().includes(s))
      );
    }

    if (query.status && query.status !== 'ALL') {
      plates = plates.filter(p => p.status === query.status);
    }

    return { success: true, count: plates.length, plates };
  }

  public static async getPlateById(id: string) {
    const plate = db.plates.find(p => p.id === id);
    if (!plate) return { success: false, error: 'Plate authorization not found' };
    return { success: true, plate };
  }

  public static async getPlateHistory(plateId: string) {
    const history = db.history.filter(h => h.plateId === plateId);
    return { success: true, history };
  }

  public static async addPlate(data: {
    licensePlate: string;
    owner: string;
    company?: string;
    notes?: string;
    validFrom?: string;
    validUntil?: string | null;
    status?: PlateStatus;
  }) {
    const currentUser = this.getCurrentUser();
    if (currentUser.role === 'VIEWER') {
      return { success: false, error: 'Viewer role has read-only access.' };
    }

    if (!data.licensePlate || !data.licensePlate.trim()) {
      return { success: false, error: 'License plate number is required.' };
    }
    if (!data.owner || !data.owner.trim()) {
      return { success: false, error: 'Owner / Company name is required.' };
    }

    const rawPlate = data.licensePlate.trim();
    const normalized = db.normalizePlate(rawPlate);

    // Duplicate Check
    const existing = db.plates.find(
      p => p.normalizedPlate === normalized || p.licensePlate.toUpperCase() === rawPlate.toUpperCase()
    );

    if (existing) {
      this.logAudit({
        user: currentUser.username,
        role: currentUser.role,
        action: 'ADD_PLATE',
        targetEntity: 'PLATE',
        licensePlate: rawPlate,
        result: 'FAILED',
        details: `Duplicate license plate attempt for '${rawPlate}'. Existing authorization ID: ${existing.id}`,
        errorMessage: 'License plate already registered'
      });

      return {
        success: false,
        isDuplicate: true,
        existingPlate: existing,
        error: `License plate "${rawPlate}" is already registered in the whitelist (Status: ${existing.status}).`
      };
    }

    const id = `plt_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const nowIso = new Date().toISOString();
    const validFrom = data.validFrom || nowIso.split('T')[0];
    const initialStatus = data.status || 'ACTIVE';

    const newPlate: PlateAuthorization = {
      id,
      licensePlate: normalized,
      normalizedPlate: normalized,
      owner: data.owner.trim(),
      company: (data.company || data.owner).trim(),
      notes: (data.notes || '').trim(),
      validFrom,
      validUntil: data.validUntil || null,
      status: initialStatus,
      createdBy: currentUser.username,
      createdAt: nowIso,
      updatedBy: currentUser.username,
      updatedAt: nowIso,
      syncStatus: 'PENDING_SYNC'
    };

    // Calculate immediate status
    newPlate.status = db.calculateStatus(newPlate);

    // SQL Integration Execution
    const sqlRes = await SqlBridgeService.executeAddPlate(newPlate, currentUser.username, currentUser.role);

    db.plates.unshift(newPlate);

    // Record History
    this.logPlateHistory({
      plateId: id,
      licensePlate: normalized,
      action: 'CREATED',
      performedBy: currentUser.username,
      userRole: currentUser.role,
      details: `Created new authorization for ${normalized} (Owner: ${newPlate.owner}, Status: ${newPlate.status}).`,
      newState: newPlate,
      sqlOperationResult: sqlRes.success ? 'SUCCESS' : 'FAILED',
      sqlMessage: sqlRes.message
    });

    // Record Audit
    this.logAudit({
      user: currentUser.username,
      role: currentUser.role,
      action: 'ADD_PLATE',
      targetEntity: 'PLATE',
      targetId: id,
      licensePlate: normalized,
      result: sqlRes.success ? 'SUCCESS' : 'FAILED',
      details: `Added license plate '${normalized}' for '${newPlate.owner}'. SQL Result: ${sqlRes.message}`,
      afterSnapshot: newPlate,
      sqlQueryExecuted: sqlRes.executedQuery,
      errorMessage: sqlRes.success ? undefined : sqlRes.message
    });

    return {
      success: true,
      plate: newPlate,
      sqlResult: sqlRes,
      message: sqlRes.success
        ? `License plate ${normalized} successfully authorized and synchronized with barrier system.`
        : `License plate ${normalized} saved locally, but barrier SQL synchronization failed: ${sqlRes.message}`
    };
  }

  public static async updatePlate(id: string, data: {
    owner: string;
    company?: string;
    notes?: string;
    validFrom?: string;
    validUntil?: string | null;
    status?: PlateStatus;
  }) {
    const currentUser = this.getCurrentUser();
    if (currentUser.role === 'VIEWER') {
      return { success: false, error: 'Viewer role has read-only access.' };
    }

    const plate = db.plates.find(p => p.id === id);
    if (!plate) return { success: false, error: 'License plate record not found' };

    const beforeSnapshot = { ...plate };

    plate.owner = data.owner !== undefined ? data.owner.trim() : plate.owner;
    plate.company = data.company !== undefined ? data.company.trim() : plate.company;
    plate.notes = data.notes !== undefined ? data.notes.trim() : plate.notes;
    plate.validFrom = data.validFrom || plate.validFrom;
    plate.validUntil = data.validUntil !== undefined ? data.validUntil : plate.validUntil;
    if (data.status) {
      plate.status = data.status;
    }

    plate.updatedBy = currentUser.username;
    plate.updatedAt = new Date().toISOString();
    plate.status = db.calculateStatus(plate);

    // SQL Integration Execution
    const sqlRes = await SqlBridgeService.executeUpdatePlate(plate, currentUser.username, currentUser.role);

    // Record History
    this.logPlateHistory({
      plateId: plate.id,
      licensePlate: plate.licensePlate,
      action: 'UPDATED',
      performedBy: currentUser.username,
      userRole: currentUser.role,
      details: `Updated details (Owner: ${plate.owner}, Expiry: ${plate.validUntil || 'None'}, Status: ${plate.status}).`,
      previousState: beforeSnapshot,
      newState: plate,
      sqlOperationResult: sqlRes.success ? 'SUCCESS' : 'FAILED',
      sqlMessage: sqlRes.message
    });

    // Record Audit
    this.logAudit({
      user: currentUser.username,
      role: currentUser.role,
      action: 'UPDATE_PLATE',
      targetEntity: 'PLATE',
      targetId: plate.id,
      licensePlate: plate.licensePlate,
      result: sqlRes.success ? 'SUCCESS' : 'FAILED',
      details: `Modified authorization for '${plate.licensePlate}'.`,
      beforeSnapshot,
      afterSnapshot: plate,
      sqlQueryExecuted: sqlRes.executedQuery,
      errorMessage: sqlRes.success ? undefined : sqlRes.message
    });

    return {
      success: true,
      plate,
      sqlResult: sqlRes,
      message: `License plate ${plate.licensePlate} updated successfully.`
    };
  }

  public static async togglePlateStatus(id: string, newStatus: 'ACTIVE' | 'INACTIVE', reason?: string) {
    const currentUser = this.getCurrentUser();
    if (currentUser.role === 'VIEWER') {
      return { success: false, error: 'Viewer role has read-only access.' };
    }

    const plate = db.plates.find(p => p.id === id);
    if (!plate) return { success: false, error: 'Plate authorization not found' };

    const beforeSnapshot = { ...plate };
    const actionName = newStatus === 'ACTIVE' ? 'ENABLE_PLATE' : 'DISABLE_PLATE';

    const sqlRes = await SqlBridgeService.executeToggleStatus(plate, newStatus, currentUser.username, currentUser.role);

    plate.status = newStatus;
    plate.updatedBy = currentUser.username;
    plate.updatedAt = new Date().toISOString();

    this.logPlateHistory({
      plateId: plate.id,
      licensePlate: plate.licensePlate,
      action: newStatus === 'ACTIVE' ? 'ENABLED' : 'DISABLED',
      performedBy: currentUser.username,
      userRole: currentUser.role,
      details: `${newStatus === 'ACTIVE' ? 'Enabled' : 'Disabled (revoked authorization)'}${reason ? `: ${reason}` : '.'}`,
      previousState: beforeSnapshot,
      newState: plate,
      sqlOperationResult: sqlRes.success ? 'SUCCESS' : 'FAILED',
      sqlMessage: sqlRes.message
    });

    this.logAudit({
      user: currentUser.username,
      role: currentUser.role,
      action: actionName,
      targetEntity: 'PLATE',
      targetId: plate.id,
      licensePlate: plate.licensePlate,
      result: sqlRes.success ? 'SUCCESS' : 'FAILED',
      details: `Changed status of '${plate.licensePlate}' to ${newStatus}.${reason ? ` Reason: ${reason}` : ''}`,
      beforeSnapshot,
      afterSnapshot: plate,
      sqlQueryExecuted: sqlRes.executedQuery,
      errorMessage: sqlRes.success ? undefined : sqlRes.message
    });

    return {
      success: true,
      plate,
      sqlResult: sqlRes,
      message: `License plate ${plate.licensePlate} is now ${newStatus}.`
    };
  }

  public static async deletePlatePermanent(id: string, reason?: string) {
    const currentUser = this.getCurrentUser();
    if (currentUser.role !== 'SUPER_ADMIN') {
      return { success: false, error: 'Permanent deletion is strictly restricted to Administrators. Use Disable instead.' };
    }

    const index = db.plates.findIndex(p => p.id === id);
    if (index === -1) return { success: false, error: 'Plate authorization not found' };

    const plate = db.plates[index];
    const beforeSnapshot = { ...plate };

    // Remove from desktop DB if connected
    const desktopIndex = db.desktopBarrierDb.findIndex(
      r => r.LicensePlate.toUpperCase() === plate.licensePlate.toUpperCase()
    );
    if (desktopIndex >= 0) {
      db.desktopBarrierDb.splice(desktopIndex, 1);
    }

    db.plates.splice(index, 1);

    this.logPlateHistory({
      plateId: id,
      licensePlate: plate.licensePlate,
      action: 'DELETED',
      performedBy: currentUser.username,
      userRole: currentUser.role,
      details: `Permanently removed license plate authorization.${reason ? ` Reason: ${reason}` : ''}`,
      previousState: beforeSnapshot,
      newState: null,
      sqlOperationResult: 'SUCCESS',
      sqlMessage: 'Deleted from barrier table.'
    });

    this.logAudit({
      user: currentUser.username,
      role: currentUser.role,
      action: 'DELETE_PLATE',
      targetEntity: 'PLATE',
      targetId: id,
      licensePlate: plate.licensePlate,
      result: 'SUCCESS',
      details: `Permanently deleted license plate '${plate.licensePlate}' by administrator. Reason: ${reason || 'N/A'}`,
      beforeSnapshot
    });

    return { success: true, message: `License plate ${plate.licensePlate} permanently deleted.` };
  }

  public static async getAuditLogs(filter?: { user?: string; action?: string; result?: string; search?: string }) {
    let logs = [...db.auditLogs];

    if (filter) {
      if (filter.user && filter.user !== 'ALL') {
        logs = logs.filter(l => l.user === filter.user);
      }
      if (filter.action && filter.action !== 'ALL') {
        logs = logs.filter(l => l.action === filter.action);
      }
      if (filter.result && filter.result !== 'ALL') {
        logs = logs.filter(l => l.result === filter.result);
      }
      if (filter.search) {
        const s = filter.search.trim().toUpperCase();
        logs = logs.filter(l => 
          l.details.toUpperCase().includes(s) ||
          (l.licensePlate && l.licensePlate.toUpperCase().includes(s)) ||
          l.user.toUpperCase().includes(s) ||
          (l.errorMessage && l.errorMessage.toUpperCase().includes(s))
        );
      }
    }

    return { success: true, count: logs.length, logs };
  }

  public static async getSqlConfig() {
    const currentUser = this.getCurrentUser();
    if (currentUser.role !== 'SUPER_ADMIN') {
      return { success: false, error: 'Access denied. SQL configuration is restricted to Super Administrators.' };
    }
    return { success: true, config: db.sqlConfig };
  }

  public static async updateSqlConfig(newConfig: any) {
    const currentUser = this.getCurrentUser();
    if (currentUser.role !== 'SUPER_ADMIN') {
      return { success: false, error: 'Access denied. Only Super Administrators can modify SQL configurations.' };
    }

    const before = { ...db.sqlConfig };
    db.sqlConfig = {
      ...db.sqlConfig,
      ...newConfig,
      queries: {
        ...db.sqlConfig.queries,
        ...(newConfig.queries || {})
      }
    };

    this.logAudit({
      user: currentUser.username,
      role: currentUser.role,
      action: 'UPDATE_SQL_CONFIG',
      targetEntity: 'SQL_CONFIG',
      result: 'SUCCESS',
      details: `Updated SQL barrier database configuration (${db.sqlConfig.serverType} @ ${db.sqlConfig.host}:${db.sqlConfig.port}).`,
      beforeSnapshot: before,
      afterSnapshot: db.sqlConfig
    });

    return { success: true, config: db.sqlConfig, message: 'SQL configuration saved successfully.' };
  }

  public static async testSqlConnection() {
    const currentUser = this.getCurrentUser();
    if (currentUser.role !== 'SUPER_ADMIN') {
      return { success: false, error: 'Access denied.' };
    }

    const res = await SqlBridgeService.testConnection();

    this.logAudit({
      user: currentUser.username,
      role: currentUser.role,
      action: 'TEST_SQL_CONNECTION',
      targetEntity: 'SQL_CONFIG',
      result: res.success ? 'SUCCESS' : 'FAILED',
      details: `SQL connection test: ${res.message} (Latency: ${res.latencyMs}ms).`,
      errorMessage: res.success ? undefined : res.message
    });

    return res;
  }

  public static async testSqlQuery(queryTemplate: string, sampleParams: any) {
    const currentUser = this.getCurrentUser();
    if (currentUser.role !== 'SUPER_ADMIN') {
      return { success: false, error: 'Access denied.' };
    }

    const res = await SqlBridgeService.testQuery(queryTemplate, sampleParams);

    this.logAudit({
      user: currentUser.username,
      role: currentUser.role,
      action: 'TEST_SQL_QUERY',
      targetEntity: 'SQL_CONFIG',
      result: res.success ? 'SUCCESS' : 'FAILED',
      details: `Executed test SQL query on license plate '${sampleParams.LicensePlate}'.`,
      sqlQueryExecuted: res.executedSql
    });

    return res;
  }

  public static async getDesktopDbRecords() {
    const currentUser = this.getCurrentUser();
    if (currentUser.role !== 'SUPER_ADMIN') {
      return { success: false, error: 'Access denied.' };
    }
    return { success: true, records: db.desktopBarrierDb };
  }

  public static async simulateBarrierScan(plate: string) {
    const res = SqlBridgeService.simulateBarrierScan(plate);
    const currentUser = this.getCurrentUser();

    this.logAudit({
      user: currentUser.username,
      role: currentUser.role,
      action: 'SIMULATE_BARRIER_EVENT',
      targetEntity: 'BARRIER',
      licensePlate: res.recognizedPlate,
      result: res.barrierDecision === 'OPEN_BARRIER' ? 'SUCCESS' : 'FAILED',
      details: `Barrier Camera Scan: ${res.recognizedPlate} -> ${res.barrierDecision}. Reason: ${res.reason}`,
      errorMessage: res.barrierDecision === 'KEEP_CLOSED' ? res.reason : undefined
    });

    return { success: true, simulation: res };
  }

  public static async toggleSimulatedSqlFailure(simulate: boolean) {
    db.simulateSqlFailure = simulate;
    return { success: true, simulateSqlFailure: db.simulateSqlFailure };
  }

  public static async getUsers() {
    return { success: true, users: db.users };
  }

  public static async toggleUserStatus(userId: string) {
    const currentUser = this.getCurrentUser();
    if (currentUser.role !== 'SUPER_ADMIN') {
      return { success: false, error: 'Only Super Administrators can manage user accounts.' };
    }

    const targetUser = db.users.find(u => u.id === userId);
    if (!targetUser) return { success: false, error: 'User not found' };
    if (targetUser.id === currentUser.id) {
      return { success: false, error: 'You cannot deactivate your own account.' };
    }

    targetUser.active = !targetUser.active;

    this.logAudit({
      user: currentUser.username,
      role: currentUser.role,
      action: 'UPDATE_USER',
      targetEntity: 'USER',
      targetId: targetUser.id,
      result: 'SUCCESS',
      details: `${targetUser.active ? 'Activated' : 'Deactivated'} user account: ${targetUser.username} (${targetUser.fullName}).`
    });

    return { success: true, user: targetUser };
  }

  public static async createUser(userData: {
    username: string;
    fullName: string;
    role: UserRole;
    badgeNumber: string;
    email: string;
  }) {
    const currentUser = this.getCurrentUser();
    if (currentUser.role !== 'SUPER_ADMIN') {
      return { success: false, error: 'Only Super Administrators can create users.' };
    }

    const exists = db.users.find(u => u.username.toLowerCase() === userData.username.toLowerCase());
    if (exists) {
      return { success: false, error: 'Username is already taken.' };
    }

    const newUser: User = {
      id: `usr_${Date.now()}`,
      username: userData.username.trim(),
      fullName: userData.fullName.trim(),
      role: userData.role,
      badgeNumber: userData.badgeNumber.trim(),
      email: userData.email.trim(),
      active: true,
      createdAt: new Date().toISOString()
    };

    db.users.push(newUser);

    this.logAudit({
      user: currentUser.username,
      role: currentUser.role,
      action: 'CREATE_USER',
      targetEntity: 'USER',
      targetId: newUser.id,
      result: 'SUCCESS',
      details: `Created new user account: ${newUser.username} with role ${newUser.role}.`
    });

    return { success: true, user: newUser };
  }

  public static async updateUser(userId: string, data: {
    fullName?: string;
    email?: string;
    badgeNumber?: string;
    role?: UserRole;
  }) {
    const currentUser = this.getCurrentUser();
    if (currentUser.role !== 'SUPER_ADMIN') {
      return { success: false, error: 'Only Super Administrators can edit user accounts.' };
    }

    const targetUser = db.users.find(u => u.id === userId);
    if (!targetUser) return { success: false, error: 'User not found' };

    // Guard: never demote the last active Super Administrator
    if (targetUser.role === 'SUPER_ADMIN' && data.role && data.role !== 'SUPER_ADMIN') {
      const otherAdmins = db.users.filter(u => u.role === 'SUPER_ADMIN' && u.id !== userId && u.active);
      if (otherAdmins.length === 0) {
        return { success: false, error: 'Impossible de rétrograder le dernier Super Admin.' };
      }
    }

    const beforeSnapshot = { ...targetUser };
    if (data.fullName !== undefined) targetUser.fullName = data.fullName.trim();
    if (data.email !== undefined) targetUser.email = data.email.trim();
    if (data.badgeNumber !== undefined) targetUser.badgeNumber = data.badgeNumber.trim();
    if (data.role !== undefined) targetUser.role = data.role;

    this.logAudit({
      user: currentUser.username,
      role: currentUser.role,
      action: 'UPDATE_USER',
      targetEntity: 'USER',
      targetId: targetUser.id,
      result: 'SUCCESS',
      details: `Modified user account: ${targetUser.username} (${targetUser.fullName}, role ${targetUser.role}).`,
      beforeSnapshot,
      afterSnapshot: targetUser
    });

    return { success: true, user: targetUser, message: `Utilisateur @${targetUser.username} mis à jour.` };
  }

  public static async adminResetPassword(userId: string, data: { newPassword?: string }) {
    const currentUser = this.getCurrentUser();
    if (currentUser.role !== 'SUPER_ADMIN') {
      return { success: false, error: 'Only Super Administrators can reset user passwords.' };
    }

    const targetUser = db.users.find(u => u.id === userId);
    if (!targetUser) return { success: false, error: 'User not found' };

    const next = (data.newPassword || '').toString();
    if (next.length < 8) {
      return { success: false, error: 'Le mot de passe doit contenir au moins 8 caractères.' };
    }

    db.userPasswords[targetUser.username] = next;
    db.userPasswords[targetUser.id] = next;

    // Invalidate all sessions of the target user so the new password takes effect
    for (const [token, session] of db.sessions) {
      if (session.userId === targetUser.id) db.sessions.delete(token);
    }

    this.logAudit({
      user: currentUser.username,
      role: currentUser.role,
      action: 'PASSWORD_CHANGE',
      targetEntity: 'USER',
      targetId: targetUser.id,
      result: 'SUCCESS',
      details: `Password reset by ${currentUser.fullName} (${currentUser.username}) for user '${targetUser.username}' (${targetUser.fullName}).`
    });

    return { success: true, message: `Mot de passe de @${targetUser.username} réinitialisé. Ses sessions actives ont été déconnectées.` };
  }

  public static async deleteUser(userId: string) {
    const currentUser = this.getCurrentUser();
    if (currentUser.role !== 'SUPER_ADMIN') {
      return { success: false, error: 'Only Super Administrators can delete user accounts.' };
    }

    if (userId === currentUser.id) {
      return { success: false, error: 'Vous ne pouvez pas supprimer votre propre compte.' };
    }

    const index = db.users.findIndex(u => u.id === userId);
    if (index === -1) return { success: false, error: 'User not found' };

    const targetUser = db.users[index];

    // Guard: never delete the last active Super Administrator
    if (targetUser.role === 'SUPER_ADMIN') {
      const otherAdmins = db.users.filter(u => u.role === 'SUPER_ADMIN' && u.id !== userId && u.active);
      if (otherAdmins.length === 0) {
        return { success: false, error: 'Impossible de supprimer le dernier Super Admin.' };
      }
    }

    // Invalidate all sessions belonging to the deleted user
    for (const [token, session] of db.sessions) {
      if (session.userId === userId) {
        db.sessions.delete(token);
      }
    }

    // Remove credentials (keyed by username and id)
    delete db.userPasswords[targetUser.username];
    delete db.userPasswords[targetUser.id];

    db.users.splice(index, 1);

    this.logAudit({
      user: currentUser.username,
      role: currentUser.role,
      action: 'DELETE_USER',
      targetEntity: 'USER',
      targetId: userId,
      result: 'SUCCESS',
      details: `Permanently deleted user account: ${targetUser.username} (${targetUser.fullName}).`,
      beforeSnapshot: targetUser
    });

    return { success: true, message: `Utilisateur @${targetUser.username} supprimé définitivement.` };
  }

  // --- Scanner Devices Management & Testing ---
  public static async getScanners() {
    return { success: true, scanners: ScannerManagerService.getScanners() };
  }

  public static async addScanner(config: Omit<ScannerDeviceConfig, 'id' | 'status'>) {
    const currentUser = this.getCurrentUser();
    if (currentUser.role !== 'SUPER_ADMIN') {
      return { success: false, error: 'Accès refusé. Seul un Super Administrateur peut ajouter un scanner.' };
    }
    const scanner = ScannerManagerService.addScanner(config);
    this.logAudit({
      user: currentUser.username,
      role: currentUser.role,
      action: 'UPDATE_SQL_CONFIG' as any,
      targetEntity: 'SQL_CONFIG' as any,
      result: 'SUCCESS',
      details: `Ajout du scanner physique : ${scanner.name} (${scanner.brand} ${scanner.model} - ${scanner.protocol}).`
    });
    return { success: true, scanner, message: `Scanner ${scanner.name} configuré avec succès.` };
  }

  public static async updateScanner(id: string, updates: Partial<ScannerDeviceConfig>) {
    const currentUser = this.getCurrentUser();
    if (currentUser.role !== 'SUPER_ADMIN') {
      return { success: false, error: 'Accès refusé. Seul un Super Administrateur peut modifier un scanner.' };
    }
    const scanner = ScannerManagerService.updateScanner(id, updates);
    if (!scanner) return { success: false, error: 'Scanner introuvable' };
    return { success: true, scanner, message: 'Paramètres du scanner mis à jour.' };
  }

  public static async deleteScanner(id: string) {
    const currentUser = this.getCurrentUser();
    if (currentUser.role !== 'SUPER_ADMIN') {
      return { success: false, error: 'Accès refusé.' };
    }
    const ok = ScannerManagerService.deleteScanner(id);
    return { success: ok, message: ok ? 'Scanner supprimé.' : 'Scanner introuvable.' };
  }

  public static async setDefaultScanner(id: string) {
    const ok = ScannerManagerService.setDefaultScanner(id);
    return { success: ok, message: ok ? 'Scanner par défaut mis à jour.' : 'Scanner introuvable.' };
  }

  public static async runScannerDiagnostics(id: string) {
    const currentUser = this.getCurrentUser();
    const result = await ScannerManagerService.runDiagnostics(id);
    this.logAudit({
      user: currentUser.username,
      role: currentUser.role,
      action: 'TEST_SQL_CONNECTION' as any,
      targetEntity: 'SQL_CONFIG' as any,
      result: result.success ? 'SUCCESS' : 'FAILED',
      details: `Test de communication Scanner [${result.device.name}]: ${result.device.lastTestResult?.message}`
    });
    return result;
  }

  public static async getStats() {
    const plates = db.getRefreshedPlates();
    const active = plates.filter(p => p.status === 'ACTIVE').length;
    const inactive = plates.filter(p => p.status === 'INACTIVE').length;
    const expired = plates.filter(p => p.status === 'EXPIRED').length;
    const errors = plates.filter(p => p.syncStatus === 'SYNC_ERROR').length;

    const todayStr = new Date().toISOString().split('T')[0];
    const todayActions = db.auditLogs.filter(l => l.timestamp.startsWith(todayStr)).length;

    return {
      success: true,
      stats: {
        totalPlates: plates.length,
        activePlates: active,
        inactivePlates: inactive,
        expiredPlates: expired,
        syncErrors: errors,
        todayActions,
        desktopDbRecordCount: db.desktopBarrierDb.length,
        sqlStatus: (db.simulateSqlFailure ? 'ERROR' : 'CONNECTED') as 'CONNECTED' | 'DISCONNECTED' | 'ERROR',
        lastSyncTime: new Date().toISOString()
      }
    };
  }
}
