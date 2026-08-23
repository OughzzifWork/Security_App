import { db } from './db';
import { PlateAuthorization, AuditLog, PlateHistory, UserRole, DesktopBarrierRecord } from '../types';

export interface SqlQueryParams {
  LicensePlate: string;
  Owner?: string;
  Active?: number;
  StartDate?: string;
  ExpirationDate?: string;
  Description?: string;
}

export interface SqlExecutionResult {
  success: boolean;
  message: string;
  rowsAffected?: number;
  data?: any;
  executedQuery: string;
  latencyMs: number;
  verified?: boolean;
}

export class SqlBridgeService {
  /**
   * Replace parameters in configured SQL query
   */
  public static buildQuery(template: string, params: SqlQueryParams): string {
    let query = template;
    
    // Replace all parameter tags safely
    query = query.replace(/@LicensePlate\b/g, `'${(params.LicensePlate || '').replace(/'/g, "''")}'`);
    query = query.replace(/@Owner\b/g, `'${(params.Owner || '').replace(/'/g, "''")}'`);
    query = query.replace(/@Active\b/g, params.Active !== undefined ? params.Active.toString() : '1');
    query = query.replace(/@StartDate\b/g, `'${params.StartDate || new Date().toISOString().split('T')[0]}'`);
    query = query.replace(/@ExpirationDate\b/g, params.ExpirationDate ? `'${params.ExpirationDate}'` : `'2099-12-31'`);
    query = query.replace(/@Description\b/g, `'${(params.Description || '').replace(/'/g, "''")}'`);

    return query;
  }

  /**
   * Test SQL Connection to existing desktop database
   */
  public static async testConnection(): Promise<{
    success: boolean;
    message: string;
    latencyMs: number;
    details: {
      serverType: string;
      endpoint: string;
      database: string;
      version: string;
      tablesFound: string[];
    };
  }> {
    const config = db.sqlConfig;
    const startTime = Date.now();

    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, db.simulateNetworkDelayMs));

    if (db.simulateSqlFailure) {
      const latency = Date.now() - startTime;
      config.lastConnectionTest = {
        timestamp: new Date().toISOString(),
        success: false,
        message: 'TCP Connection Timed Out (Err: 10060 - Target SQL Server unreachable)',
        latencyMs: latency
      };
      return {
        success: false,
        message: `Failed to connect to ${config.host}:${config.port} on database [${config.database}]. Timeout reached.`,
        latencyMs: latency,
        details: {
          serverType: config.serverType,
          endpoint: `${config.host}:${config.port}`,
          database: config.database,
          version: 'Unknown',
          tablesFound: []
        }
      };
    }

    const latency = Date.now() - startTime;
    const successMsg = `Successfully connected to ${config.serverType} Server at ${config.host}:${config.port}/${config.database}`;
    
    config.lastConnectionTest = {
      timestamp: new Date().toISOString(),
      success: true,
      message: successMsg,
      latencyMs: latency
    };

    return {
      success: true,
      message: successMsg,
      latencyMs: latency,
      details: {
        serverType: config.serverType,
        endpoint: `${config.host}:${config.port}`,
        database: config.database,
        version: config.serverType === 'MSSQL' ? 'Microsoft SQL Server 2019 (v15.0.4316.3)' : 'PostgreSQL 15.4',
        tablesFound: ['BarrierWhitelist', 'BarrierLogs', 'GateControllers', 'SystemConfig']
      }
    };
  }

  /**
   * Execute Add Plate operation to the desktop barrier database
   */
  public static async executeAddPlate(
    plate: PlateAuthorization,
    performedBy: string,
    userRole: UserRole
  ): Promise<SqlExecutionResult> {
    const startTime = Date.now();
    const config = db.sqlConfig;

    if (!config.enabled) {
      return {
        success: true,
        message: 'SQL integration is disabled in configuration. Synced locally only.',
        executedQuery: '-- SQL Integration Disabled',
        latencyMs: 0,
        verified: true
      };
    }

    const params: SqlQueryParams = {
      LicensePlate: plate.licensePlate,
      Owner: plate.owner,
      Active: plate.status === 'ACTIVE' ? 1 : 0,
      StartDate: plate.validFrom,
      ExpirationDate: plate.validUntil || '2099-12-31',
      Description: plate.notes || ''
    };

    const executedQuery = this.buildQuery(config.queries.addPlateQuery, params);

    // Simulate SQL execution
    await new Promise(resolve => setTimeout(resolve, db.simulateNetworkDelayMs));

    if (db.simulateSqlFailure) {
      const errorMsg = 'SQL Execution Error: Connection refused by target barrier server.';
      plate.syncStatus = 'SYNC_ERROR';
      plate.lastSyncError = errorMsg;
      
      return {
        success: false,
        message: errorMsg,
        executedQuery,
        latencyMs: Date.now() - startTime,
        verified: false
      };
    }

    // Update Desktop Barrier DB
    const existingIndex = db.desktopBarrierDb.findIndex(
      r => r.LicensePlate.toUpperCase() === plate.licensePlate.toUpperCase()
    );

    if (existingIndex >= 0) {
      db.desktopBarrierDb[existingIndex] = {
        ...db.desktopBarrierDb[existingIndex],
        OwnerName: plate.owner,
        IsActive: plate.status === 'ACTIVE' ? 1 : 0,
        ValidFrom: plate.validFrom,
        ValidUntil: plate.validUntil || '2099-12-31',
        Notes: plate.notes || '',
        LastUpdated: new Date().toISOString()
      };
    } else {
      db.desktopBarrierDb.push({
        id: db.desktopBarrierDb.length + 1,
        LicensePlate: plate.licensePlate,
        OwnerName: plate.owner,
        IsActive: plate.status === 'ACTIVE' ? 1 : 0,
        ValidFrom: plate.validFrom,
        ValidUntil: plate.validUntil || '2099-12-31',
        Notes: plate.notes || '',
        LastUpdated: new Date().toISOString()
      });
    }

    // Step: Verify after operation if configured
    let verified = true;
    if (config.verifyAfterOperation) {
      const rec = db.desktopBarrierDb.find(
        r => r.LicensePlate.toUpperCase() === plate.licensePlate.toUpperCase()
      );
      verified = !!rec && rec.IsActive === (plate.status === 'ACTIVE' ? 1 : 0);
    }

    plate.syncStatus = verified ? 'SYNCED' : 'SYNC_ERROR';
    plate.lastVerifiedAt = new Date().toISOString();
    plate.lastSyncError = verified ? null : 'Post-operation SQL verification check failed.';

    return {
      success: true,
      message: `License plate ${plate.licensePlate} successfully synchronized to desktop barrier database.`,
      executedQuery,
      rowsAffected: 1,
      latencyMs: Date.now() - startTime,
      verified
    };
  }

  /**
   * Execute Update Plate operation to the desktop barrier database
   */
  public static async executeUpdatePlate(
    plate: PlateAuthorization,
    performedBy: string,
    userRole: UserRole
  ): Promise<SqlExecutionResult> {
    const startTime = Date.now();
    const config = db.sqlConfig;

    const params: SqlQueryParams = {
      LicensePlate: plate.licensePlate,
      Owner: plate.owner,
      Active: plate.status === 'ACTIVE' ? 1 : 0,
      StartDate: plate.validFrom,
      ExpirationDate: plate.validUntil || '2099-12-31',
      Description: plate.notes || ''
    };

    const executedQuery = this.buildQuery(config.queries.updatePlateQuery, params);
    await new Promise(resolve => setTimeout(resolve, db.simulateNetworkDelayMs));

    if (db.simulateSqlFailure) {
      const errorMsg = 'SQL Update Failed: Barrier database locked or unreachable.';
      plate.syncStatus = 'SYNC_ERROR';
      plate.lastSyncError = errorMsg;
      return {
        success: false,
        message: errorMsg,
        executedQuery,
        latencyMs: Date.now() - startTime,
        verified: false
      };
    }

    const rec = db.desktopBarrierDb.find(
      r => r.LicensePlate.toUpperCase() === plate.licensePlate.toUpperCase()
    );
    if (rec) {
      rec.OwnerName = plate.owner;
      rec.IsActive = plate.status === 'ACTIVE' ? 1 : 0;
      rec.ValidFrom = plate.validFrom;
      rec.ValidUntil = plate.validUntil || '2099-12-31';
      rec.Notes = plate.notes || '';
      rec.LastUpdated = new Date().toISOString();
    }

    plate.syncStatus = 'SYNCED';
    plate.lastVerifiedAt = new Date().toISOString();
    plate.lastSyncError = null;

    return {
      success: true,
      message: `Updated plate ${plate.licensePlate} in desktop barrier database.`,
      executedQuery,
      rowsAffected: 1,
      latencyMs: Date.now() - startTime,
      verified: true
    };
  }

  /**
   * Execute Status Change (Enable / Disable)
   */
  public static async executeToggleStatus(
    plate: PlateAuthorization,
    newStatus: 'ACTIVE' | 'INACTIVE',
    performedBy: string,
    userRole: UserRole
  ): Promise<SqlExecutionResult> {
    const startTime = Date.now();
    const config = db.sqlConfig;
    const queryTemplate = newStatus === 'ACTIVE' ? config.queries.enablePlateQuery : config.queries.disablePlateQuery;

    const params: SqlQueryParams = {
      LicensePlate: plate.licensePlate,
      Active: newStatus === 'ACTIVE' ? 1 : 0
    };

    const executedQuery = this.buildQuery(queryTemplate, params);
    await new Promise(resolve => setTimeout(resolve, db.simulateNetworkDelayMs));

    if (db.simulateSqlFailure) {
      const errorMsg = `SQL Status Change Failed: Target database timed out.`;
      plate.syncStatus = 'SYNC_ERROR';
      plate.lastSyncError = errorMsg;
      return {
        success: false,
        message: errorMsg,
        executedQuery,
        latencyMs: Date.now() - startTime,
        verified: false
      };
    }

    const rec = db.desktopBarrierDb.find(
      r => r.LicensePlate.toUpperCase() === plate.licensePlate.toUpperCase()
    );
    if (rec) {
      rec.IsActive = newStatus === 'ACTIVE' ? 1 : 0;
      rec.LastUpdated = new Date().toISOString();
    }

    plate.status = newStatus;
    plate.syncStatus = 'SYNCED';
    plate.lastVerifiedAt = new Date().toISOString();
    plate.lastSyncError = null;

    return {
      success: true,
      message: `Status of ${plate.licensePlate} changed to ${newStatus} in barrier system.`,
      executedQuery,
      rowsAffected: 1,
      latencyMs: Date.now() - startTime,
      verified: true
    };
  }

  /**
   * Test a specific query against sample data
   */
  public static async testQuery(
    queryTemplate: string,
    sampleParams: SqlQueryParams
  ): Promise<{
    success: boolean;
    executedSql: string;
    resultData: any;
    message: string;
    latencyMs: number;
  }> {
    const startTime = Date.now();
    const executedSql = this.buildQuery(queryTemplate, sampleParams);

    await new Promise(resolve => setTimeout(resolve, db.simulateNetworkDelayMs));

    const plateUpper = (sampleParams.LicensePlate || '').toUpperCase();
    const matchedRecord = db.desktopBarrierDb.find(
      r => r.LicensePlate.toUpperCase() === plateUpper
    );

    return {
      success: true,
      executedSql,
      resultData: matchedRecord ? [matchedRecord] : [],
      message: matchedRecord 
        ? `Query returned 1 matching row in BarrierWhitelist table.`
        : `Query executed successfully (0 rows returned for '${sampleParams.LicensePlate}').`,
      latencyMs: Date.now() - startTime
    };
  }

  /**
   * Simulate Camera + License Plate Recognition + Barrier Decision Event
   */
  public static simulateBarrierScan(scannedPlate: string): {
    recognizedPlate: string;
    foundInDesktopDb: boolean;
    isActive: boolean;
    isExpired: boolean;
    barrierDecision: 'OPEN_BARRIER' | 'KEEP_CLOSED';
    reason: string;
    recordDetails?: DesktopBarrierRecord | null;
    timestamp: string;
  } {
    const normalized = scannedPlate.trim().toUpperCase();
    const record = db.desktopBarrierDb.find(
      r => r.LicensePlate.toUpperCase() === normalized
    );

    const nowStr = new Date().toISOString().split('T')[0];

    if (!record) {
      return {
        recognizedPlate: normalized,
        foundInDesktopDb: false,
        isActive: false,
        isExpired: false,
        barrierDecision: 'KEEP_CLOSED',
        reason: 'Plate not found in barrier whitelist database.',
        recordDetails: null,
        timestamp: new Date().toISOString()
      };
    }

    const isExpired = !!(record.ValidUntil && record.ValidUntil < nowStr);
    const isActive = record.IsActive === 1 && !isExpired;

    if (!isActive) {
      const reason = isExpired
        ? `Authorization expired on ${record.ValidUntil}. Barrier remains closed.`
        : `License plate authorization is marked INACTIVE. Barrier remains closed.`;

      return {
        recognizedPlate: normalized,
        foundInDesktopDb: true,
        isActive: false,
        isExpired,
        barrierDecision: 'KEEP_CLOSED',
        reason,
        recordDetails: record,
        timestamp: new Date().toISOString()
      };
    }

    return {
      recognizedPlate: normalized,
      foundInDesktopDb: true,
      isActive: true,
      isExpired: false,
      barrierDecision: 'OPEN_BARRIER',
      reason: `Authorized for ${record.OwnerName}. Barrier Opened.`,
      recordDetails: record,
      timestamp: new Date().toISOString()
    };
  }
}
