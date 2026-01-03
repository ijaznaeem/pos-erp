import { Injectable, signal } from '@angular/core';
import { BehaviorSubject, Observable, fromEvent, merge, of } from 'rxjs';
import { map, distinctUntilChanged, debounceTime } from 'rxjs/operators';
import { OfflineStatus } from '../../../shared/models/sync-operation.model';

/**
 * Offline Detection Service
 * Monitors network connectivity and provides offline status
 */
@Injectable({
  providedIn: 'root'
})
export class OfflineDetectionService {
  // Signal for reactive UI updates
  public isOnline = signal(navigator.onLine);
  
  // Observable for reactive streams
  private onlineStatusSubject = new BehaviorSubject<boolean>(navigator.onLine);
  public onlineStatus$ = this.onlineStatusSubject.asObservable();

  // Detailed offline status
  private offlineStatusSubject = new BehaviorSubject<OfflineStatus>(this.getCurrentStatus());
  public offlineStatus$ = this.offlineStatusSubject.asObservable();

  // Last time we were online
  private lastOnlineTime: Date | undefined = navigator.onLine ? new Date() : undefined;

  constructor() {
    this.initializeNetworkMonitoring();
    this.initializePeriodicStatusUpdate();
  }

  /**
   * Initialize network event listeners
   */
  private initializeNetworkMonitoring(): void {
    // Listen to browser online/offline events
    const online$ = fromEvent(window, 'online').pipe(map(() => true));
    const offline$ = fromEvent(window, 'offline').pipe(map(() => false));

    merge(online$, offline$)
      .pipe(distinctUntilChanged())
      .subscribe((isOnline) => {
        this.updateOnlineStatus(isOnline);
      });

    // Also check connection periodically
    this.startPeriodicConnectivityCheck();
  }

  /**
   * Update online status
   */
  private updateOnlineStatus(isOnline: boolean): void {
    this.isOnline.set(isOnline);
    this.onlineStatusSubject.next(isOnline);

    if (isOnline) {
      this.lastOnlineTime = new Date();
      console.log('[OfflineDetection] Connection restored');
    } else {
      console.log('[OfflineDetection] Connection lost');
    }

    this.updateOfflineStatus();
  }

  /**
   * Periodic connectivity check
   * Useful for detecting connection issues that don't trigger online/offline events
   */
  private startPeriodicConnectivityCheck(): void {
    setInterval(() => {
      // Check if navigator.onLine differs from our tracked state
      if (navigator.onLine !== this.isOnline()) {
        this.updateOnlineStatus(navigator.onLine);
      }
    }, 10000); // Check every 10 seconds
  }

  /**
   * Periodic status update (for storage info, etc.)
   */
  private initializePeriodicStatusUpdate(): void {
    setInterval(() => {
      this.updateOfflineStatus();
    }, 30000); // Update every 30 seconds
  }

  /**
   * Update detailed offline status
   */
  private updateOfflineStatus(): void {
    const status = this.getCurrentStatus();
    this.offlineStatusSubject.next(status);
  }

  /**
   * Get current offline status
   */
  private getCurrentStatus(): OfflineStatus {
    const isOnline = this.isOnline();
    
    return {
      isOnline,
      lastOnlineAt: this.lastOnlineTime,
      connectionType: this.getConnectionType(),
      hasPendingChanges: false, // TODO: Get from sync queue
      pendingOperationsCount: 0, // TODO: Get from sync queue
      lastSyncAttempt: undefined, // TODO: Get from sync service
      lastSuccessfulSync: undefined, // TODO: Get from sync service
      localStorageUsedMB: 0, // TODO: Calculate from IndexedDB
      localStorageLimitMB: 0, // Browser dependent
      warnings: this.getWarnings(isOnline)
    };
  }

  /**
   * Get connection type
   */
  private getConnectionType(): 'wifi' | '4g' | '3g' | 'ethernet' | 'unknown' {
    // Use Network Information API if available
    const nav = navigator as any;
    if (nav.connection) {
      const effectiveType = nav.connection.effectiveType;
      if (effectiveType) {
        return effectiveType;
      }
      
      const type = nav.connection.type;
      if (type === 'wifi') return 'wifi';
      if (type === 'cellular') return '4g';
      if (type === 'ethernet') return 'ethernet';
    }
    
    return 'unknown';
  }

  /**
   * Get current warnings
   */
  private getWarnings(isOnline: boolean): string[] {
    const warnings: string[] = [];

    if (!isOnline) {
      warnings.push('Working offline - changes will sync when connection is restored');
      
      const offlineMinutes = this.getMinutesOffline();
      if (offlineMinutes > 30) {
        warnings.push(`You have been offline for ${Math.floor(offlineMinutes)} minutes`);
      }
    }

    // TODO: Add storage warnings
    // if (storageUsed > 0.9 * storageLimit) {
    //   warnings.push('Local storage almost full');
    // }

    return warnings;
  }

  /**
   * Get minutes since last online
   */
  private getMinutesOffline(): number {
    if (!this.lastOnlineTime) return 0;
    const now = new Date().getTime();
    const lastOnline = this.lastOnlineTime.getTime();
    return (now - lastOnline) / 1000 / 60;
  }

  /**
   * Test actual connectivity by making a request
   * Useful for detecting captive portals or firewall issues
   */
  async testConnectivity(url: string = '/api/health'): Promise<boolean> {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000); // 5 second timeout

      const response = await fetch(url, {
        method: 'HEAD',
        cache: 'no-cache',
        signal: controller.signal
      });

      clearTimeout(timeoutId);
      return response.ok;
    } catch (error) {
      console.warn('[OfflineDetection] Connectivity test failed:', error);
      return false;
    }
  }

  /**
   * Force a connectivity check
   */
  async checkConnectivity(): Promise<boolean> {
    const isConnected = await this.testConnectivity();
    this.updateOnlineStatus(isConnected);
    return isConnected;
  }

  /**
   * Get offline duration in human-readable format
   */
  getOfflineDuration(): string {
    if (this.isOnline()) {
      return 'Online';
    }

    const minutes = this.getMinutesOffline();
    
    if (minutes < 1) {
      return 'Just now';
    } else if (minutes < 60) {
      return `${Math.floor(minutes)} minutes`;
    } else if (minutes < 1440) { // 24 hours
      const hours = Math.floor(minutes / 60);
      return `${hours} hour${hours > 1 ? 's' : ''}`;
    } else {
      const days = Math.floor(minutes / 1440);
      return `${days} day${days > 1 ? 's' : ''}`;
    }
  }
}
