import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { OfflineDetectionService } from '../../modules/core/services/offline-detection.service';
import { SyncQueueService } from '../services/sync-queue.service';

/**
 * Sync Status Indicator Component
 * Shows real-time sync status with pending operations count
 */
@Component({
  selector: 'app-sync-status',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="sync-status-widget" [class.offline]="isOffline()" [class.syncing]="isSyncing()">
      <div class="status-indicator" [title]="statusText()">
        @if (isOffline()) {
          <i class="bi bi-wifi-off text-danger"></i>
        } @else if (isSyncing()) {
          <i class="bi bi-arrow-repeat spinning text-primary"></i>
        } @else if (hasPendingOperations()) {
          <i class="bi bi-cloud-upload text-warning"></i>
        } @else {
          <i class="bi bi-cloud-check text-success"></i>
        }
        
        <span class="status-text">{{ statusText() }}</span>
        
        @if (pendingCount() > 0) {
          <span class="badge bg-warning">{{ pendingCount() }}</span>
        }
      </div>

      @if (expanded()) {
        <div class="status-details">
          <div class="detail-item">
            <strong>Connection:</strong>
            <span [class.text-success]="!isOffline()" [class.text-danger]="isOffline()">
              {{ isOffline() ? 'Offline' : 'Online' }}
            </span>
          </div>

          @if (isOffline()) {
            <div class="detail-item">
              <strong>Offline Duration:</strong>
              <span>{{ offlineDuration() }}</span>
            </div>
          }

          <div class="detail-item">
            <strong>Pending Operations:</strong>
            <span class="text-warning">{{ pendingCount() }}</span>
          </div>

          @if (lastSyncTime(); as lastSync) {
            <div class="detail-item">
              <strong>Last Sync:</strong>
              <span>{{ formatRelativeTime(lastSync) }}</span>
            </div>
          }

          @if (pendingCount() > 0) {
            <button class="btn btn-sm btn-primary mt-2" (click)="forceSync()" [disabled]="isOffline()">
              <i class="bi bi-arrow-clockwise"></i> Sync Now
            </button>
          }

          @if (hasErrors()) {
            <div class="alert alert-danger mt-2 p-2">
              <small>{{ errorCount() }} operations failed. View details.</small>
            </div>
          }
        </div>
      }

      <button class="expand-btn" (click)="toggleExpanded()" title="Toggle details">
        <i class="bi" [class.bi-chevron-down]="!expanded()" [class.bi-chevron-up]="expanded()"></i>
      </button>
    </div>
  `,
  styles: [`
    .sync-status-widget {
      position: fixed;
      bottom: 20px;
      right: 20px;
      background: white;
      border-radius: 8px;
      box-shadow: 0 4px 12px rgba(0,0,0,0.15);
      padding: 1rem;
      min-width: 250px;
      z-index: 1000;
      transition: all 0.3s ease;
    }

    .sync-status-widget.offline {
      border-left: 4px solid #dc3545;
    }

    .sync-status-widget.syncing {
      border-left: 4px solid #0d6efd;
    }

    .status-indicator {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      cursor: pointer;
    }

    .status-indicator i {
      font-size: 1.5rem;
    }

    .spinning {
      animation: spin 1s linear infinite;
    }

    @keyframes spin {
      from { transform: rotate(0deg); }
      to { transform: rotate(360deg); }
    }

    .status-text {
      flex: 1;
      font-weight: 500;
    }

    .badge {
      font-size: 0.75rem;
      padding: 0.25rem 0.5rem;
    }

    .status-details {
      margin-top: 1rem;
      padding-top: 1rem;
      border-top: 1px solid #e9ecef;
    }

    .detail-item {
      display: flex;
      justify-content: space-between;
      margin-bottom: 0.5rem;
      font-size: 0.875rem;
    }

    .detail-item strong {
      color: #6c757d;
    }

    .expand-btn {
      position: absolute;
      top: 0.5rem;
      right: 0.5rem;
      background: none;
      border: none;
      padding: 0.25rem;
      cursor: pointer;
      color: #6c757d;
      transition: color 0.2s;
    }

    .expand-btn:hover {
      color: #0d6efd;
    }

    .alert {
      font-size: 0.8rem;
      margin-bottom: 0;
    }
  `]
})
export class SyncStatusComponent implements OnInit {
  private offlineService = inject(OfflineDetectionService);
  private syncService = inject(SyncQueueService);

  // Signals
  isOffline = signal(false);
  isSyncing = signal(false);
  pendingCount = signal(0);
  errorCount = signal(0);
  lastSyncTime = signal<Date | null>(null);
  expanded = signal(false);
  offlineDuration = signal('0s');

  statusText = computed(() => {
    if (this.isOffline()) return 'Offline';
    if (this.isSyncing()) return 'Syncing...';
    if (this.pendingCount() > 0) return `${this.pendingCount()} pending`;
    return 'All synced';
  });

  hasPendingOperations = computed(() => this.pendingCount() > 0);
  hasErrors = computed(() => this.errorCount() > 0);

  async ngOnInit() {
    // Subscribe to offline status
    this.offlineService.isOffline$.subscribe((offline: boolean) => {
      this.isOffline.set(offline);
    });

    // Subscribe to sync status
    this.syncService.isSyncing$.subscribe((syncing: boolean) => {
      this.isSyncing.set(syncing);
    });

    this.syncService.pendingCount$.subscribe((count: number) => {
      this.pendingCount.set(count);
    });

    this.syncService.lastSyncTime$.subscribe((time: Date | null) => {
      this.lastSyncTime.set(time);
    });

    // Update offline duration every second
    setInterval(() => {
      if (this.isOffline()) {
        const duration = this.offlineService.getOfflineDuration();
        this.offlineDuration.set(this.formatDuration(duration));
      }
    }, 1000);

    // Load initial counts
    await this.updateCounts();
  }

  async updateCounts() {
    const stats = await this.syncService.getQueueStats();
    this.pendingCount.set(stats.pending);
    this.errorCount.set(stats.failed);
  }

  async forceSync() {
    try {
      await this.syncService.processQueue();
      await this.updateCounts();
    } catch (error) {
      console.error('Force sync failed:', error);
    }
  }

  toggleExpanded() {
    this.expanded.set(!this.expanded());
  }

  formatDuration(ms: number): string {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (days > 0) return `${days}d ${hours % 24}h`;
    if (hours > 0) return `${hours}h ${minutes % 60}m`;
    if (minutes > 0) return `${minutes}m ${seconds % 60}s`;
    return `${seconds}s`;
  }

  formatRelativeTime(date: Date): string {
    const now = new Date();
    const diff = now.getTime() - new Date(date).getTime();
    const seconds = Math.floor(diff / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (days > 0) return `${days} day${days > 1 ? 's' : ''} ago`;
    if (hours > 0) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
    if (minutes > 0) return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
    return 'Just now';
  }
}

function inject(service: any) {
  // This will be replaced by Angular's inject function
  return new service();
}
