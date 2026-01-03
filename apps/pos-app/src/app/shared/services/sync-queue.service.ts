import { Injectable, inject } from '@angular/core';
import { BehaviorSubject, interval, Subscription } from 'rxjs';
import { filter, switchMap } from 'rxjs/operators';
import {
  SyncOperation,
  SyncOperationType,
  SyncEntityType,
  SyncStatus,
  SyncQueueStats,
  BatchSyncRequest,
  BatchSyncResponse,
  ConflictStrategy
} from '../models/sync-operation.model';
import { db } from '../database/erp-database';
import { OfflineDetectionService } from '../../modules/core/services/offline-detection.service';

/**
 * Sync Queue Service
 * Manages the queue of operations waiting to sync to the server
 * Implements write-behind caching pattern for offline-first architecture
 */
@Injectable({
  providedIn: 'root'
})
export class SyncQueueService {
  private offlineDetection = inject(OfflineDetectionService);

  // Queue statistics
  private statsSubject = new BehaviorSubject<SyncQueueStats>({
    totalOperations: 0,
    pendingCount: 0,
    successCount: 0,
    failedCount: 0,
    conflictCount: 0,
    byEntityType: {} as any,
    isOnline: true,
    isSyncing: false
  });
  public stats$ = this.statsSubject.asObservable();

  // Sync process control
  private isSyncing = false;
  private syncSubscription?: Subscription;

  // Configuration
  private readonly SYNC_INTERVAL_MS = 30000; // 30 seconds
  private readonly MAX_BATCH_SIZE = 50;
  private readonly MAX_RETRIES = 3;

  constructor() {
    this.initializeAutoSync();
    this.updateStats();
  }

  /**
   * Add an operation to the sync queue
   */
  async enqueue(operation: Omit<SyncOperation, 'id' | 'createdAt' | 'status' | 'retryCount'>): Promise<string> {
    const syncOperation: SyncOperation = {
      ...operation,
      id: this.generateId(),
      createdAt: new Date(),
      status: SyncStatus.PENDING,
      retryCount: 0,
      maxRetries: operation.maxRetries || this.MAX_RETRIES,
      deviceId: this.getDeviceId()
    };

    await db.syncQueue.add(syncOperation);
    
    console.log(`[SyncQueue] Enqueued operation: ${operation.entityType} (${operation.operationType})`);
    
    this.updateStats();

    // Try immediate sync if online
    if (this.offlineDetection.isOnline()) {
      this.triggerSync();
    }

    return syncOperation.id;
  }

  /**
   * Get all pending operations
   */
  async getPendingOperations(tenantId: string, limit?: number): Promise<SyncOperation[]> {
    const query = db.syncQueue
      .where('[tenantId+status]')
      .equals([tenantId, SyncStatus.PENDING])
      .sortBy('priority');

    const operations = await query;
    
    // Sort by priority (descending) and creation time (ascending)
    operations.sort((a, b) => {
      if (a.priority !== b.priority) {
        return b.priority - a.priority; // Higher priority first
      }
      return a.createdAt.getTime() - b.createdAt.getTime(); // Older first
    });

    return limit ? operations.slice(0, limit) : operations;
  }

  /**
   * Process the sync queue
   */
  async processQueue(tenantId: string): Promise<void> {
    if (this.isSyncing) {
      console.log('[SyncQueue] Sync already in progress');
      return;
    }

    if (!this.offlineDetection.isOnline()) {
      console.log('[SyncQueue] Offline - skipping sync');
      return;
    }

    this.isSyncing = true;
    this.updateStats();

    try {
      // Get pending operations
      const operations = await this.getPendingOperations(tenantId, this.MAX_BATCH_SIZE);
      
      if (operations.length === 0) {
        console.log('[SyncQueue] No operations to sync');
        return;
      }

      console.log(`[SyncQueue] Processing ${operations.length} operations`);

      // Mark as syncing
      await this.markOperationsAsSyncing(operations.map(op => op.id));

      // Send batch to server
      const response = await this.sendBatchToServer(tenantId, operations);

      // Process results
      await this.processBatchResponse(response);

    } catch (error) {
      console.error('[SyncQueue] Sync failed:', error);
      // Operations will remain in SYNCING status and will be retried
    } finally {
      this.isSyncing = false;
      this.updateStats();
    }
  }

  /**
   * Mark operations as syncing
   */
  private async markOperationsAsSyncing(operationIds: string[]): Promise<void> {
    await db.transaction('rw', db.syncQueue, async () => {
      for (const id of operationIds) {
        const operation = await db.syncQueue.get(id);
        if (operation) {
          operation.status = SyncStatus.SYNCING;
          operation.lastAttemptAt = new Date();
          await db.syncQueue.put(operation);
        }
      }
    });
  }

  /**
   * Send batch to server
   */
  private async sendBatchToServer(tenantId: string, operations: SyncOperation[]): Promise<BatchSyncResponse> {
    const request: BatchSyncRequest = {
      tenantId,
      operations,
      timestamp: new Date(),
      deviceId: this.getDeviceId()
    };

    // TODO: Replace with actual HTTP call to backend
    const response = await fetch('/api/sync/batch', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Tenant-ID': tenantId
      },
      body: JSON.stringify(request)
    });

    if (!response.ok) {
      throw new Error(`Sync failed: ${response.statusText}`);
    }

    return response.json();
  }

  /**
   * Process batch sync response
   */
  private async processBatchResponse(response: BatchSyncResponse): Promise<void> {
    await db.transaction('rw', db.syncQueue, db.syncConflicts, async () => {
      for (const result of response.results) {
        const operation = await db.syncQueue.get(result.operationId);
        if (!operation) continue;

        switch (result.status) {
          case SyncStatus.SUCCESS:
            await this.markOperationSuccess(operation, result.serverVersion);
            break;

          case SyncStatus.FAILED:
            await this.markOperationFailed(operation, result.errorMessage);
            break;

          case SyncStatus.CONFLICT:
            await this.handleConflict(operation, result.conflictData);
            break;
        }
      }
    });
  }

  /**
   * Mark operation as successful
   */
  private async markOperationSuccess(operation: SyncOperation, serverVersion?: number): Promise<void> {
    operation.status = SyncStatus.SUCCESS;
    operation.serverVersion = serverVersion;
    await db.syncQueue.put(operation);
    
    // Clean up old successful operations (keep for 24 hours for debugging)
    const cutoffDate = new Date(Date.now() - 24 * 60 * 60 * 1000);
    await db.syncQueue
      .where('status')
      .equals(SyncStatus.SUCCESS)
      .and(op => op.createdAt < cutoffDate)
      .delete();
  }

  /**
   * Mark operation as failed
   */
  private async markOperationFailed(operation: SyncOperation, errorMessage?: string): Promise<void> {
    operation.retryCount++;
    operation.errorMessage = errorMessage;

    if (operation.retryCount >= operation.maxRetries) {
      operation.status = SyncStatus.FAILED;
      console.error(`[SyncQueue] Operation ${operation.id} failed after ${operation.retryCount} attempts`);
    } else {
      // Schedule retry with exponential backoff
      operation.status = SyncStatus.PENDING;
      const backoffMinutes = Math.pow(2, operation.retryCount); // 2, 4, 8 minutes
      operation.scheduledAt = new Date(Date.now() + backoffMinutes * 60 * 1000);
      console.warn(`[SyncQueue] Operation ${operation.id} will retry in ${backoffMinutes} minutes`);
    }

    await db.syncQueue.put(operation);
  }

  /**
   * Handle conflict
   */
  private async handleConflict(operation: SyncOperation, conflictData?: any): Promise<void> {
    operation.status = SyncStatus.CONFLICT;
    await db.syncQueue.put(operation);

    // Create conflict record
    await db.syncConflicts.add({
      id: this.generateId(),
      operationId: operation.id,
      entityType: operation.entityType,
      entityId: operation.entityId,
      localData: operation.data,
      serverData: conflictData?.serverData,
      localVersion: operation.localVersion,
      serverVersion: conflictData?.serverVersion || 0,
      strategy: ConflictStrategy.MANUAL, // Default to manual resolution
      isResolved: false,
      detectedAt: new Date()
    });

    console.warn(`[SyncQueue] Conflict detected for operation ${operation.id}`);
  }

  /**
   * Initialize automatic sync
   */
  private initializeAutoSync(): void {
    // Sync when coming online
    this.offlineDetection.onlineStatus$
      .pipe(filter(isOnline => isOnline))
      .subscribe(() => {
        console.log('[SyncQueue] Online - triggering sync');
        this.triggerSync();
      });

    // Periodic sync when online
    this.syncSubscription = interval(this.SYNC_INTERVAL_MS)
      .pipe(
        filter(() => this.offlineDetection.isOnline() && !this.isSyncing),
        switchMap(async () => {
          const tenantId = await db.getCurrentTenantId();
          if (tenantId) {
            return this.processQueue(tenantId);
          }
        })
      )
      .subscribe();
  }

  /**
   * Trigger immediate sync
   */
  async triggerSync(): Promise<void> {
    const tenantId = await db.getCurrentTenantId();
    if (tenantId) {
      await this.processQueue(tenantId);
    }
  }

  /**
   * Update statistics
   */
  private async updateStats(): Promise<void> {
    const tenantId = await db.getCurrentTenantId();
    if (!tenantId) return;

    const allOperations = await db.syncQueue.where('tenantId').equals(tenantId).toArray();

    const stats: SyncQueueStats = {
      totalOperations: allOperations.length,
      pendingCount: allOperations.filter(op => op.status === SyncStatus.PENDING).length,
      successCount: allOperations.filter(op => op.status === SyncStatus.SUCCESS).length,
      failedCount: allOperations.filter(op => op.status === SyncStatus.FAILED).length,
      conflictCount: allOperations.filter(op => op.status === SyncStatus.CONFLICT).length,
      byEntityType: this.groupByEntityType(allOperations),
      oldestPendingOperation: this.getOldestPending(allOperations),
      lastSuccessfulSync: this.getLastSuccessfulSync(allOperations),
      isOnline: this.offlineDetection.isOnline(),
      isSyncing: this.isSyncing
    };

    this.statsSubject.next(stats);
  }

  private groupByEntityType(operations: SyncOperation[]): Record<SyncEntityType, number> {
    const result: any = {};
    for (const op of operations) {
      result[op.entityType] = (result[op.entityType] || 0) + 1;
    }
    return result;
  }

  private getOldestPending(operations: SyncOperation[]): Date | undefined {
    const pending = operations.filter(op => op.status === SyncStatus.PENDING);
    if (pending.length === 0) return undefined;
    return new Date(Math.min(...pending.map(op => op.createdAt.getTime())));
  }

  private getLastSuccessfulSync(operations: SyncOperation[]): Date | undefined {
    const successful = operations.filter(op => op.status === SyncStatus.SUCCESS);
    if (successful.length === 0) return undefined;
    return new Date(Math.max(...successful.map(op => op.lastAttemptAt?.getTime() || 0)));
  }

  private generateId(): string {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
      const r = Math.random() * 16 | 0;
      const v = c === 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  }

  private getDeviceId(): string {
    let deviceId = localStorage.getItem('deviceId');
    if (!deviceId) {
      deviceId = this.generateId();
      localStorage.setItem('deviceId', deviceId);
    }
    return deviceId;
  }

  /**
   * Cleanup on service destruction
   */
  ngOnDestroy(): void {
    this.syncSubscription?.unsubscribe();
  }
}
