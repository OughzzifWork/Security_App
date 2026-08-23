export type UserRole = 'SUPER_ADMIN' | 'SECURITY_AGENT' | 'VIEWER';

export interface User {
  id: string;
  username: string;
  fullName: string;
  role: UserRole;
  badgeNumber: string;
  email: string;
  active: boolean;
  createdAt: string;
  lastLoginAt?: string;
  failedLoginAttempts?: number;
  lockedUntil?: string | null;
}

export interface AuthSession {
  token: string;
  user: User;
  expiresAt: string;
  issuedAt: string;
}

export interface LoginResult {
  success: boolean;
  token?: string;
  user?: User;
  error?: string;
  lockedUntil?: string;
}

export type PlateStatus = 'ACTIVE' | 'INACTIVE' | 'EXPIRED';

export interface PlateAuthorization {
  id: string;
  licensePlate: string;
  normalizedPlate: string;
  owner: string;
  company?: string;
  notes?: string;
  validFrom: string; // ISO string (YYYY-MM-DD)
  validUntil?: string | null; // ISO string or null for permanent
  status: PlateStatus;
  createdBy: string; // Username
  createdAt: string;
  updatedBy: string; // Username
  updatedAt: string;
  syncStatus: 'SYNCED' | 'PENDING_SYNC' | 'SYNC_ERROR';
  lastSyncError?: string | null;
  lastVerifiedAt?: string | null;
}

export type HistoryAction = 'CREATED' | 'UPDATED' | 'DISABLED' | 'ENABLED' | 'DELETED';

export interface PlateHistory {
  id: string;
  plateId: string;
  licensePlate: string;
  action: HistoryAction;
  timestamp: string;
  performedBy: string;
  userRole: UserRole;
  details: string;
  previousState?: Partial<PlateAuthorization> | null;
  newState?: Partial<PlateAuthorization> | null;
  sqlOperationResult: 'SUCCESS' | 'FAILED' | 'SKIPPED';
  sqlMessage?: string;
}

export type AuditAction = 
  | 'LOGIN' 
  | 'LOGIN_FAILED'
  | 'LOGOUT' 
  | 'PASSWORD_CHANGE'
  | 'ADD_PLATE' 
  | 'UPDATE_PLATE' 
  | 'DISABLE_PLATE' 
  | 'ENABLE_PLATE' 
  | 'DELETE_PLATE'
  | 'TEST_SQL_CONNECTION' 
  | 'TEST_SQL_QUERY' 
  | 'UPDATE_SQL_CONFIG' 
  | 'UPDATE_USER' 
  | 'CREATE_USER'
  | 'DELETE_USER'
  | 'SIMULATE_BARRIER_EVENT';

export interface AuditLog {
  id: string;
  timestamp: string;
  user: string;
  role: UserRole;
  action: AuditAction;
  targetEntity: 'PLATE' | 'SQL_CONFIG' | 'USER' | 'BARRIER' | 'SESSION';
  targetId?: string;
  licensePlate?: string;
  result: 'SUCCESS' | 'FAILED';
  errorMessage?: string;
  ipAddress?: string;
  details: string;
  beforeSnapshot?: any;
  afterSnapshot?: any;
  sqlQueryExecuted?: string;
}

export type SqlServerType = 'MSSQL' | 'POSTGRES' | 'MYSQL' | 'SQLITE_EMULATOR';

export interface SqlQueriesConfig {
  checkPlateQuery: string;
  addPlateQuery: string;
  updatePlateQuery: string;
  disablePlateQuery: string;
  enablePlateQuery: string;
  deletePlateQuery: string;
  verifyPlateQuery: string;
}

export interface SqlConnectionConfig {
  serverType: SqlServerType;
  host: string;
  port: number;
  database: string;
  username: string;
  password?: string;
  useSsl: boolean;
  connectionTimeoutMs: number;
  verifyAfterOperation: boolean;
  enabled: boolean;
  queries: SqlQueriesConfig;
  lastConnectionTest?: {
    timestamp: string;
    success: boolean;
    message: string;
    latencyMs: number;
  } | null;
}

export interface DesktopBarrierRecord {
  id: number;
  LicensePlate: string;
  OwnerName: string;
  IsActive: number; // 1 = Active, 0 = Inactive
  ValidFrom: string;
  ValidUntil: string;
  Notes: string;
  LastUpdated: string;
}

export interface NormalizationConfig {
  uppercase: boolean;
  stripExtraSpaces: boolean;
  stripHyphens: boolean;
  allowedRegex: string;
  description: string;
}

export interface PlateFormData {
  licensePlate: string;
  owner: string;
  company?: string;
  notes?: string;
  validFrom?: string;
  validUntil?: string | null;
  status: PlateStatus;
  reason?: string;
}

export interface BarrierTestResult {
  licensePlate: string;
  barrierAction: 'OPENED' | 'DENIED';
  message: string;
  matchedRecord?: DesktopBarrierRecord | null;
  plateData?: PlateAuthorization | null;
  timestamp: string;
}

export interface SystemStats {
  totalPlates: number;
  activePlates: number;
  inactivePlates: number;
  expiredPlates: number;
  syncErrors: number;
  todayActions: number;
  desktopDbRecordCount: number;
  sqlStatus: 'CONNECTED' | 'DISCONNECTED' | 'ERROR';
  lastSyncTime: string;
}
