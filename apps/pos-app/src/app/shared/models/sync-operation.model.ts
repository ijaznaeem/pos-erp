/**
 * Sync Queue and Offline Operation Models
 */

export enum SyncOperationType {
  INSERT = 'INSERT',
  UPDATE = 'UPDATE',
  DELETE = 'DELETE',
  BATCH = 'BATCH'
}

export enum SyncEntityType {
  JOURNAL_ENTRY = 'JOURNAL_ENTRY',
  INVOICE = 'INVOICE',
  PAYMENT = 'PAYMENT',
  STOCK_ADJUSTMENT = 'STOCK_ADJUSTMENT',
  CUSTOMER = 'CUSTOMER',
  PRODUCT = 'PRODUCT',
  COA = 'COA'
}

export enum SyncStatus {
  PENDING = 'PENDING',       // Waiting to sync
  SYNCING = 'SYNCING',       // Currently syncing
  SUCCESS = 'SUCCESS',       // Successfully synced
  FAILED = 'FAILED',         // Failed to sync
  CONFLICT = 'CONFLICT'      // Conflict detected, needs resolution
}

/**
 * Sync Operation
 * Represents a single operation waiting to be synced
 */
export interface SyncOperation {
  id: string;                       // UUID
  tenantId: string;
  
  // Operation details
  operationType: SyncOperationType;
  entityType: SyncEntityType;
  entityId: string;                 // ID of the entity being synced
  data: any;                        // The actual data payload
  
  // Versioning
  localVersion: number;             // Version when created offline
  serverVersion?: number;           // Last known server version
  
  // Timing
  createdAt: Date;                  // When operation was created offline
  scheduledAt?: Date;               // When to attempt sync
  lastAttemptAt?: Date;             // Last sync attempt
  
  // Status
  status: SyncStatus;
  retryCount: number;
  maxRetries: number;
  errorMessage?: string;
  
  // Priority
  priority: number;                 // Higher = more urgent (1-10)
  
  // Dependencies
  dependsOn?: string[];             // IDs of operations that must sync first
  
  // Metadata
  userId: string;                   // Who created this operation
  deviceId: string;                 // Which device created it
}

/**
 * Conflict Resolution
 */
export enum ConflictStrategy {
  SERVER_WINS = 'SERVER_WINS',
  CLIENT_WINS = 'CLIENT_WINS',
  MERGE = 'MERGE',
  MANUAL = 'MANUAL'
}

export interface SyncConflict {
  id: string;
  operationId: string;              // Reference to SyncOperation
  
  // Conflict details
  entityType: SyncEntityType;
  entityId: string;
  localData: any;                   // What we tried to sync
  serverData: any;                  // What's currently on server
  
  // Version info
  localVersion: number;
  serverVersion: number;
  
  // Resolution
  strategy: ConflictStrategy;
  resolvedData?: any;               // Result after resolution
  resolvedAt?: Date;
  resolvedBy?: string;
  
  // Status
  isResolved: boolean;
  
  // Metadata
  detectedAt: Date;
}

/**
 * Sync Queue Statistics
 */
export interface SyncQueueStats {
  totalOperations: number;
  pendingCount: number;
  successCount: number;
  failedCount: number;
  conflictCount: number;
  
  // By entity type
  byEntityType: Record<SyncEntityType, number>;
  
  // Timing
  oldestPendingOperation?: Date;
  lastSuccessfulSync?: Date;
  
  // Status
  isOnline: boolean;
  isSyncing: boolean;
}

/**
 * Offline Status
 */
export interface OfflineStatus {
  isOnline: boolean;
  lastOnlineAt?: Date;
  connectionType?: 'wifi' | '4g' | '3g' | 'ethernet' | 'unknown';
  
  // Sync status
  hasPendingChanges: boolean;
  pendingOperationsCount: number;
  lastSyncAttempt?: Date;
  lastSuccessfulSync?: Date;
  
  // Storage
  localStorageUsedMB: number;
  localStorageLimitMB: number;
  
  // Warnings
  warnings: string[];               // e.g., "Storage almost full"
}

/**
 * Batch Sync Request
 * For efficient syncing of multiple operations
 */
export interface BatchSyncRequest {
  tenantId: string;
  operations: SyncOperation[];
  timestamp: Date;
  deviceId: string;
}

/**
 * Batch Sync Response
 */
export interface BatchSyncResponse {
  success: boolean;
  processedCount: number;
  successCount: number;
  failedCount: number;
  conflictCount: number;
  
  results: SyncOperationResult[];
  serverTimestamp: Date;
}

export interface SyncOperationResult {
  operationId: string;
  status: SyncStatus;
  serverVersion?: number;
  errorMessage?: string;
  conflictData?: {
    serverData: any;
    serverVersion: number;
  };
}

/**
 * Data Versioning
 * Used for conflict detection
 */
export interface VersionedEntity {
  id: string;
  version: number;
  lastModifiedAt: Date;
  lastModifiedBy: string;
  checksum?: string;                // Optional data integrity check
}
