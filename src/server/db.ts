import {
  User,
  PlateAuthorization,
  PlateHistory,
  AuditLog,
  SqlConnectionConfig,
  DesktopBarrierRecord,
  NormalizationConfig,
  PlateStatus
} from '../types';

export class AppDatabase {
  public users: User[] = [];
  public userPasswords: Record<string, string> = {};
  public sessions: Map<string, { token: string; userId: string; expiresAt: string; issuedAt: string }> = new Map();
  public plates: PlateAuthorization[] = [];
  public history: PlateHistory[] = [];
  public auditLogs: AuditLog[] = [];
  public sqlConfig: SqlConnectionConfig;
  public normalizationConfig: NormalizationConfig;
  
  // Separate Desktop Barrier DB Storage
  public desktopBarrierDb: DesktopBarrierRecord[] = [];
  
  // Mock SQL latency and connection state
  public simulateNetworkDelayMs: number = 60;
  public simulateSqlFailure: boolean = false;

  constructor() {
    this.normalizationConfig = {
      uppercase: true,
      stripExtraSpaces: true,
      stripHyphens: false,
      allowedRegex: '^[A-Z0-9 -]{3,15}$',
      description: 'Standard Alphanumeric with optional spaces and hyphens'
    };

    this.sqlConfig = {
      serverType: 'MSSQL',
      host: '192.168.10.45',
      port: 1433,
      database: 'BarrierControlDB',
      username: 'barrier_web_service',
      password: '••••••••••••',
      useSsl: false,
      connectionTimeoutMs: 5000,
      verifyAfterOperation: true,
      enabled: true,
      lastConnectionTest: {
        timestamp: new Date().toISOString(),
        success: true,
        message: 'Successfully connected to SQL Server (MSSQL 15.0 - BarrierControlDB)',
        latencyMs: 38
      },
      queries: {
        checkPlateQuery: `SELECT LicensePlate, OwnerName, IsActive, ValidUntil FROM BarrierWhitelist WHERE LicensePlate = @LicensePlate;`,
        addPlateQuery: `INSERT INTO BarrierWhitelist (LicensePlate, OwnerName, ValidFrom, ValidUntil, IsActive, Notes, LastUpdated) VALUES (@LicensePlate, @Owner, @StartDate, @ExpirationDate, @Active, @Description, CURRENT_TIMESTAMP);`,
        updatePlateQuery: `UPDATE BarrierWhitelist SET OwnerName = @Owner, ValidFrom = @StartDate, ValidUntil = @ExpirationDate, IsActive = @Active, Notes = @Description, LastUpdated = CURRENT_TIMESTAMP WHERE LicensePlate = @LicensePlate;`,
        disablePlateQuery: `UPDATE BarrierWhitelist SET IsActive = 0, LastUpdated = CURRENT_TIMESTAMP WHERE LicensePlate = @LicensePlate;`,
        enablePlateQuery: `UPDATE BarrierWhitelist SET IsActive = 1, LastUpdated = CURRENT_TIMESTAMP WHERE LicensePlate = @LicensePlate;`,
        deletePlateQuery: `DELETE FROM BarrierWhitelist WHERE LicensePlate = @LicensePlate;`,
        verifyPlateQuery: `SELECT IsActive, ValidUntil FROM BarrierWhitelist WHERE LicensePlate = @LicensePlate;`
      }
    };

    this.seedInitialData();
  }

  private seedInitialData() {
    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];

    // Seed Users
    this.users = [
      {
        id: 'usr_admin',
        username: 'admin',
        fullName: 'Marcus Vance (Super Admin)',
        role: 'SUPER_ADMIN',
        badgeNumber: 'ADM-001',
        email: 'admin.security@facility.internal',
        active: true,
        createdAt: '2026-01-10T08:00:00.000Z',
        lastLoginAt: new Date(Date.now() - 1000 * 60 * 12).toISOString(),
        failedLoginAttempts: 0,
        lockedUntil: null
      },
      {
        id: 'usr_sec01',
        username: 'security01',
        fullName: 'Elena Rostova (Main Gate Officer)',
        role: 'SECURITY_AGENT',
        badgeNumber: 'SEC-104',
        email: 'elena.rostova@facility.internal',
        active: true,
        createdAt: '2026-01-15T06:30:00.000Z',
        lastLoginAt: new Date(Date.now() - 1000 * 60 * 45).toISOString(),
        failedLoginAttempts: 0,
        lockedUntil: null
      },
      {
        id: 'usr_sec02',
        username: 'security02',
        fullName: 'David Kalu (Night Patrol Lead)',
        role: 'SECURITY_AGENT',
        badgeNumber: 'SEC-108',
        email: 'david.kalu@facility.internal',
        active: true,
        createdAt: '2026-02-01T14:00:00.000Z',
        lastLoginAt: new Date(Date.now() - 1000 * 60 * 180).toISOString(),
        failedLoginAttempts: 0,
        lockedUntil: null
      },
      {
        id: 'usr_view01',
        username: 'viewer01',
        fullName: 'Sarah Jenkins (Auditor & Safety)',
        role: 'VIEWER',
        badgeNumber: 'AUD-302',
        email: 'sarah.jenkins@facility.internal',
        active: true,
        createdAt: '2026-03-01T09:00:00.000Z',
        lastLoginAt: new Date(Date.now() - 1000 * 60 * 600).toISOString(),
        failedLoginAttempts: 0,
        lockedUntil: null
      }
    ];

    // Seed default credentials (passwords)
    this.userPasswords = {
      'admin': 'Admin@2026!',
      'security01': 'Secu@2026!',
      'security02': 'Secu@2026!',
      'viewer01': 'View@2026!',
      'usr_admin': 'Admin@2026!',
      'usr_sec01': 'Secu@2026!',
      'usr_sec02': 'Secu@2026!',
      'usr_view01': 'View@2026!'
    };

    // Initial License Plates
    const initialPlatesData: Array<{
      plate: string;
      owner: string;
      company?: string;
      notes: string;
      daysOffsetStart: number;
      daysOffsetEnd: number | null;
      status: PlateStatus;
      createdUser: string;
    }> = [
      {
        plate: '123456-A-12',
        owner: 'ABC Logistics',
        company: 'ABC Freight Logistics Ltd.',
        notes: 'Primary heavy cargo delivery truck. Permitted North Cargo Gate.',
        daysOffsetStart: -45,
        daysOffsetEnd: 90,
        status: 'ACTIVE',
        createdUser: 'security01'
      },
      {
        plate: '45678-B-34',
        owner: 'TechCorp Executive',
        company: 'TechCorp Engineering',
        notes: 'C-Suite executive transport. VIP parking bay 4.',
        daysOffsetStart: -30,
        daysOffsetEnd: 180,
        status: 'ACTIVE',
        createdUser: 'security01'
      },
      {
        plate: '78910-C-56',
        owner: 'John Doe',
        company: 'Apex Facility Contractors',
        notes: 'HVAC Maintenance contractor. Authorization temporarily suspended pending badge renewal.',
        daysOffsetStart: -60,
        daysOffsetEnd: 30,
        status: 'INACTIVE',
        createdUser: 'security02'
      },
      {
        plate: '33490-D-77',
        owner: 'Express Parcel Delivery',
        company: 'Rapid Express Services',
        notes: 'Courier van temporary gate pass. Expired last week.',
        daysOffsetStart: -90,
        daysOffsetEnd: -5, // Expired
        status: 'EXPIRED',
        createdUser: 'security01'
      },
      {
        plate: '99201-E-88',
        owner: 'Dr. Elizabeth Chen',
        company: 'Research & Labs Division',
        notes: 'Permanent Senior Scientist access - Lab Bay 2 Barrier.',
        daysOffsetStart: -120,
        daysOffsetEnd: null, // Permanent
        status: 'ACTIVE',
        createdUser: 'admin'
      },
      {
        plate: '11029-F-99',
        owner: 'Skyline Catering Supplies',
        company: 'Skyline Foodservices',
        notes: 'Morning cafeteria supply delivery - 06:00 to 10:00.',
        daysOffsetStart: -15,
        daysOffsetEnd: 45,
        status: 'ACTIVE',
        createdUser: 'security01'
      },
      {
        plate: '55612-G-01',
        owner: 'CleanWorks Industrial',
        company: 'CleanWorks Sanitation',
        notes: 'Weekend industrial sanitation team.',
        daysOffsetStart: -10,
        daysOffsetEnd: 60,
        status: 'ACTIVE',
        createdUser: 'security02'
      }
    ];

    initialPlatesData.forEach((item, index) => {
      const id = `plt_${(index + 1).toString().padStart(3, '0')}`;
      const normalized = this.normalizePlate(item.plate);
      
      const vFrom = new Date(Date.now() + item.daysOffsetStart * 86400000).toISOString().split('T')[0];
      const vUntil = item.daysOffsetEnd !== null 
        ? new Date(Date.now() + item.daysOffsetEnd * 86400000).toISOString().split('T')[0]
        : null;

      const createdAt = new Date(Date.now() + (item.daysOffsetStart - 2) * 86400000).toISOString();

      const plateRecord: PlateAuthorization = {
        id,
        licensePlate: item.plate,
        normalizedPlate: normalized,
        owner: item.owner,
        company: item.company || item.owner,
        notes: item.notes,
        validFrom: vFrom,
        validUntil: vUntil,
        status: item.status,
        createdBy: item.createdUser,
        createdAt,
        updatedBy: item.createdUser,
        updatedAt: createdAt,
        syncStatus: 'SYNCED',
        lastSyncError: null,
        lastVerifiedAt: new Date().toISOString()
      };

      this.plates.push(plateRecord);

      // Add to desktop barrier DB
      this.desktopBarrierDb.push({
        id: index + 1,
        LicensePlate: item.plate,
        OwnerName: item.owner,
        IsActive: item.status === 'ACTIVE' ? 1 : 0,
        ValidFrom: vFrom,
        ValidUntil: vUntil || '2099-12-31',
        Notes: item.notes,
        LastUpdated: createdAt
      });

      // Add history record
      this.history.push({
        id: `hist_${id}_init`,
        plateId: id,
        licensePlate: item.plate,
        action: 'CREATED',
        timestamp: createdAt,
        performedBy: item.createdUser,
        userRole: item.createdUser === 'admin' ? 'SUPER_ADMIN' : 'SECURITY_AGENT',
        details: `Initial license plate authorization created with status ${item.status}.`,
        previousState: null,
        newState: {
          licensePlate: item.plate,
          owner: item.owner,
          status: item.status,
          validFrom: vFrom,
          validUntil: vUntil
        },
        sqlOperationResult: 'SUCCESS',
        sqlMessage: 'Synced with BarrierControlDB.BarrierWhitelist table.'
      });

      // Add audit log
      this.auditLogs.push({
        id: `aud_${id}_init`,
        timestamp: createdAt,
        user: item.createdUser,
        role: item.createdUser === 'admin' ? 'SUPER_ADMIN' : 'SECURITY_AGENT',
        action: 'ADD_PLATE',
        targetEntity: 'PLATE',
        targetId: id,
        licensePlate: item.plate,
        result: 'SUCCESS',
        ipAddress: '192.168.1.120',
        details: `Created authorization for ${item.plate} (${item.owner}).`,
        afterSnapshot: plateRecord,
        sqlQueryExecuted: `INSERT INTO BarrierWhitelist (LicensePlate, OwnerName, ...) VALUES ('${item.plate}', '${item.owner}', ...)`
      });
    });

    // Add extra recent audit logs for realistic trace
    this.auditLogs.unshift(
      {
        id: `aud_recent_1`,
        timestamp: new Date(Date.now() - 1000 * 60 * 35).toISOString(),
        user: 'security01',
        role: 'SECURITY_AGENT',
        action: 'LOGIN',
        targetEntity: 'SESSION',
        result: 'SUCCESS',
        ipAddress: '192.168.1.104',
        details: 'Security agent session authenticated successfully at Guard Station 1.'
      },
      {
        id: `aud_recent_2`,
        timestamp: new Date(Date.now() - 1000 * 60 * 15).toISOString(),
        user: 'admin',
        role: 'SUPER_ADMIN',
        action: 'TEST_SQL_CONNECTION',
        targetEntity: 'SQL_CONFIG',
        result: 'SUCCESS',
        ipAddress: '192.168.1.50',
        details: 'Verified MSSQL server connection to 192.168.10.45:1433 [BarrierControlDB]. Ping: 38ms.'
      }
    );
  }

  public normalizePlate(raw: string): string {
    let normalized = raw;
    if (this.normalizationConfig.uppercase) {
      normalized = normalized.toUpperCase();
    }
    if (this.normalizationConfig.stripExtraSpaces) {
      normalized = normalized.trim().replace(/\s+/g, ' ');
    }
    if (this.normalizationConfig.stripHyphens) {
      normalized = normalized.replace(/-/g, '');
    }
    return normalized;
  }

  public calculateStatus(plate: PlateAuthorization): PlateStatus {
    if (plate.status === 'INACTIVE') {
      return 'INACTIVE';
    }
    if (plate.validUntil) {
      const today = new Date().toISOString().split('T')[0];
      if (plate.validUntil < today) {
        return 'EXPIRED';
      }
    }
    return 'ACTIVE';
  }

  public getRefreshedPlates(): PlateAuthorization[] {
    return this.plates.map(p => {
      const computed = this.calculateStatus(p);
      if (p.status !== computed && (p.status === 'ACTIVE' || p.status === 'EXPIRED')) {
        p.status = computed;
      }
      return p;
    });
  }

  // --- Security & Session Helpers ---
  public validateCredentials(usernameInput: string, passwordInput: string): { 
    success: boolean; 
    user?: User; 
    error?: string; 
    lockedUntil?: string;
  } {
    const user = this.users.find(
      u => u.username.toLowerCase() === usernameInput.trim().toLowerCase()
    );

    if (!user) {
      return { success: false, error: 'Identifiant ou mot de passe incorrect.' };
    }

    if (!user.active) {
      return { success: false, error: 'Ce compte utilisateur a été désactivé par un administrateur.' };
    }

    // Check account lockout
    if (user.lockedUntil) {
      const lockExpiry = new Date(user.lockedUntil).getTime();
      if (Date.now() < lockExpiry) {
        const remainingMin = Math.ceil((lockExpiry - Date.now()) / (1000 * 60));
        return { 
          success: false, 
          error: `Compte temporairement verrouillé par mesure de sécurité suite à trop d'échecs. Réessayez dans ${remainingMin} minute(s).`,
          lockedUntil: user.lockedUntil
        };
      } else {
        // Lock has expired, reset counter
        user.lockedUntil = null;
        user.failedLoginAttempts = 0;
      }
    }

    const expectedPassword = this.userPasswords[user.username] || this.userPasswords[user.id] || 'Admin@2026!';
    if (expectedPassword !== passwordInput) {
      user.failedLoginAttempts = (user.failedLoginAttempts || 0) + 1;
      
      // Auto lockout after 5 consecutive failed attempts for 5 minutes
      if (user.failedLoginAttempts >= 5) {
        const lockDurationMs = 5 * 60 * 1000;
        const lockedUntil = new Date(Date.now() + lockDurationMs).toISOString();
        user.lockedUntil = lockedUntil;
        return {
          success: false,
          error: 'Compte verrouillé pour 5 minutes suite à 5 tentatives de connexion infructueuses.',
          lockedUntil
        };
      }

      const remainingAttempts = 5 - user.failedLoginAttempts;
      return { 
        success: false, 
        error: `Mot de passe incorrect. Attention : plus que ${remainingAttempts} tentative(s) avant verrouillage.` 
      };
    }

    // Successful login -> Reset failed attempts
    user.failedLoginAttempts = 0;
    user.lockedUntil = null;
    user.lastLoginAt = new Date().toISOString();

    return { success: true, user };
  }

  public createSession(userId: string): { token: string; user: User; expiresAt: string; issuedAt: string } {
    const user = this.users.find(u => u.id === userId)!;
    const token = `secu_tok_${Date.now()}_${Math.random().toString(36).substring(2, 12)}_${Math.random().toString(36).substring(2, 12)}`;
    const issuedAt = new Date().toISOString();
    // 8-hour session lifetime
    const expiresAt = new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString();

    this.sessions.set(token, {
      token,
      userId,
      issuedAt,
      expiresAt
    });

    return { token, user, expiresAt, issuedAt };
  }

  public getSession(token: string): { user: User; expiresAt: string; issuedAt: string } | null {
    if (!token) return null;
    const session = this.sessions.get(token);
    if (!session) return null;

    if (new Date(session.expiresAt).getTime() < Date.now()) {
      this.sessions.delete(token);
      return null;
    }

    const user = this.users.find(u => u.id === session.userId);
    if (!user || !user.active) {
      this.sessions.delete(token);
      return null;
    }

    return { user, expiresAt: session.expiresAt, issuedAt: session.issuedAt };
  }

  public deleteSession(token: string): boolean {
    return this.sessions.delete(token);
  }
}

// Singleton database instance
export const db = new AppDatabase();
