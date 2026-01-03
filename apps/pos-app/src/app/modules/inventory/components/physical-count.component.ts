import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { InventoryService } from '../services/inventory.service';
import { PhysicalCount, PhysicalCountLine, PhysicalCountStatus } from '../models/inventory.model';

/**
 * Physical Count Component
 * Manage physical inventory counts and reconciliation
 */
@Component({
  selector: 'app-physical-count',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="physical-count-container">
      <div class="header">
        <h3>Physical Inventory Count</h3>
        <button class="btn btn-primary" (click)="startNewCount()" 
                *ngIf="!currentCount()">
          <i class="bi bi-plus-circle"></i> Start New Count
        </button>
      </div>

      <!-- Count List -->
      @if (!currentCount() && !showNewCountForm()) {
        <div class="card">
          <div class="card-header">
            <h5>Recent Counts</h5>
          </div>
          <div class="card-body">
            <div class="table-responsive">
              <table class="table table-hover">
                <thead>
                  <tr>
                    <th>Count #</th>
                    <th>Date</th>
                    <th>Location</th>
                    <th>Status</th>
                    <th>Progress</th>
                    <th>Variances</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  @for (count of counts(); track count.id) {
                    <tr>
                      <td>{{ count.countNumber }}</td>
                      <td>{{ formatDate(count.countDate) }}</td>
                      <td>{{ count.locationName }}</td>
                      <td>
                        <span [class]="'badge ' + getStatusClass(count.status)">
                          {{ count.status }}
                        </span>
                      </td>
                      <td>
                        <div class="progress">
                          <div class="progress-bar" 
                               [style.width.%]="(count.countedItems / count.totalItems) * 100">
                            {{ count.countedItems }} / {{ count.totalItems }}
                          </div>
                        </div>
                      </td>
                      <td>
                        <span [class]="count.varianceItems > 0 ? 'text-warning' : 'text-success'">
                          {{ count.varianceItems }}
                        </span>
                      </td>
                      <td>
                        <button class="btn btn-sm btn-outline-primary" 
                                (click)="resumeCount(count)">
                          <i class="bi bi-pencil"></i>
                        </button>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </div>
        </div>
      }

      <!-- New Count Form -->
      @if (showNewCountForm()) {
        <div class="card mb-3">
          <div class="card-header">
            <h5>New Physical Count</h5>
          </div>
          <div class="card-body">
            <form [formGroup]="countForm">
              <div class="row">
                <div class="col-md-6">
                  <label class="form-label">Count Date *</label>
                  <input type="date" class="form-control" formControlName="countDate">
                </div>
                <div class="col-md-6">
                  <label class="form-label">Location *</label>
                  <select class="form-select" formControlName="locationId">
                    <option value="">Select Location</option>
                    <option value="LOC-001">Main Warehouse</option>
                    <option value="LOC-002">Retail Store</option>
                    <option value="LOC-003">Branch Office</option>
                  </select>
                </div>
              </div>
              <div class="row mt-3">
                <div class="col-md-12">
                  <label class="form-label">Notes</label>
                  <textarea class="form-control" formControlName="notes" rows="2"></textarea>
                </div>
              </div>
            </form>
          </div>
          <div class="card-footer d-flex justify-content-end gap-2">
            <button class="btn btn-outline-secondary" (click)="cancelNewCount()">
              Cancel
            </button>
            <button class="btn btn-primary" (click)="createCount()"
                    [disabled]="!countForm.valid">
              Create Count
            </button>
          </div>
        </div>
      }

      <!-- Active Count Lines -->
      @if (currentCount()) {
        <div class="card mb-3">
          <div class="card-header d-flex justify-content-between align-items-center">
            <div>
              <h5>{{ currentCount()!.countNumber }}</h5>
              <small class="text-muted">
                {{ currentCount()!.locationName }} - {{ formatDate(currentCount()!.countDate) }}
              </small>
            </div>
            <div class="btn-group">
              <button class="btn btn-outline-primary" (click)="completeCount()"
                      [disabled]="currentCount()!.countedItems !== currentCount()!.totalItems">
                <i class="bi bi-check-circle"></i> Complete Count
              </button>
              <button class="btn btn-outline-success" (click)="reconcileCount()"
                      [disabled]="currentCount()!.status !== 'COMPLETED'">
                <i class="bi bi-arrow-repeat"></i> Reconcile
              </button>
              <button class="btn btn-outline-secondary" (click)="closeCount()">
                <i class="bi bi-x-circle"></i> Close
              </button>
            </div>
          </div>
          <div class="card-body">
            <!-- Progress -->
            <div class="alert alert-info d-flex justify-content-between">
              <div>
                <strong>Progress:</strong> {{ currentCount()!.countedItems }} / {{ currentCount()!.totalItems }} items
              </div>
              <div>
                <strong>Variances:</strong> 
                <span [class]="currentCount()!.varianceItems > 0 ? 'text-warning' : 'text-success'">
                  {{ currentCount()!.varianceItems }}
                </span>
              </div>
            </div>

            <!-- Filter -->
            <div class="mb-3">
              <div class="input-group">
                <span class="input-group-text">
                  <i class="bi bi-search"></i>
                </span>
                <input type="text" class="form-control" placeholder="Search products..."
                       [(ngModel)]="searchTerm" [ngModelOptions]="{standalone: true}"
                       (input)="filterLines()">
                <select class="form-select" style="max-width: 200px;"
                        [(ngModel)]="filterStatus" [ngModelOptions]="{standalone: true}"
                        (change)="filterLines()">
                  <option value="ALL">All Items</option>
                  <option value="COUNTED">Counted</option>
                  <option value="PENDING">Pending</option>
                  <option value="VARIANCE">With Variance</option>
                </select>
              </div>
            </div>

            <!-- Count Lines Table -->
            <div class="table-responsive">
              <table class="table table-striped">
                <thead>
                  <tr>
                    <th style="width: 50px;">#</th>
                    <th>SKU</th>
                    <th>Product Name</th>
                    <th class="text-end">System Qty</th>
                    <th class="text-end">Counted Qty</th>
                    <th class="text-end">Variance</th>
                    <th class="text-center">Status</th>
                    <th style="width: 150px;">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  @for (line of filteredLines(); track line.id) {
                    <tr [class.table-warning]="line.varianceQuantity !== 0">
                      <td>{{ line.lineNumber }}</td>
                      <td>{{ line.productSKU }}</td>
                      <td>{{ line.productName }}</td>
                      <td class="text-end">{{ line.systemQuantity }}</td>
                      <td class="text-end">
                        @if (editingLine() === line.id) {
                          <input type="number" class="form-control form-control-sm text-end"
                                 [(ngModel)]="tempCountedQty" [ngModelOptions]="{standalone: true}"
                                 min="0" step="1">
                        } @else {
                          {{ line.countedQuantity }}
                        }
                      </td>
                      <td class="text-end">
                        <span [class]="line.varianceQuantity === 0 ? 'text-success' : 'text-warning'">
                          {{ line.varianceQuantity > 0 ? '+' : '' }}{{ line.varianceQuantity }}
                          @if (line.variancePercentage !== 0) {
                            <small>({{ line.variancePercentage.toFixed(1) }}%)</small>
                          }
                        </span>
                      </td>
                      <td class="text-center">
                        @if (line.verified) {
                          <i class="bi bi-check-circle-fill text-success" title="Verified"></i>
                        } @else if (line.countedQuantity > 0) {
                          <i class="bi bi-clock text-warning" title="Pending Verification"></i>
                        } @else {
                          <i class="bi bi-circle text-muted" title="Not Counted"></i>
                        }
                      </td>
                      <td>
                        @if (editingLine() === line.id) {
                          <div class="btn-group btn-group-sm">
                            <button class="btn btn-success" (click)="saveCount(line)">
                              <i class="bi bi-check"></i>
                            </button>
                            <button class="btn btn-secondary" (click)="cancelEdit()">
                              <i class="bi bi-x"></i>
                            </button>
                          </div>
                        } @else {
                          <div class="btn-group btn-group-sm">
                            <button class="btn btn-outline-primary" (click)="editCount(line)">
                              <i class="bi bi-pencil"></i>
                            </button>
                            @if (line.countedQuantity > 0 && !line.verified) {
                              <button class="btn btn-outline-success" (click)="verifyCount(line)">
                                <i class="bi bi-check-circle"></i>
                              </button>
                            }
                          </div>
                        }
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </div>
        </div>
      }

      <!-- Success Message -->
      @if (successMessage()) {
        <div class="alert alert-success alert-dismissible fade show">
          <i class="bi bi-check-circle"></i>
          {{ successMessage() }}
          <button type="button" class="btn-close" (click)="successMessage.set(null)"></button>
        </div>
      }
    </div>
  `,
  styles: [`
    .physical-count-container {
      padding: 1.5rem;
    }

    .header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 1.5rem;
    }

    .progress {
      min-width: 120px;
      height: 1.5rem;
    }

    .progress-bar {
      font-size: 0.75rem;
      line-height: 1.5rem;
    }

    .table-warning {
      background-color: #fff3cd !important;
    }

    .form-control-sm {
      max-width: 100px;
    }
  `]
})
export class PhysicalCountComponent implements OnInit {
  private fb = new FormBuilder();
  private inventoryService = new InventoryService(null as any);

  counts = signal<PhysicalCount[]>([]);
  currentCount = signal<PhysicalCount | null>(null);
  countLines = signal<PhysicalCountLine[]>([]);
  filteredLines = signal<PhysicalCountLine[]>([]);
  
  showNewCountForm = signal(false);
  countForm!: FormGroup;
  
  editingLine = signal<string | null>(null);
  tempCountedQty = 0;
  
  searchTerm = '';
  filterStatus = 'ALL';
  
  successMessage = signal<string | null>(null);

  ngOnInit() {
    this.initializeForm();
    this.loadCounts();
  }

  initializeForm() {
    this.countForm = this.fb.group({
      countDate: [this.formatDateInput(new Date()), Validators.required],
      locationId: ['', Validators.required],
      notes: ['']
    });
  }

  async loadCounts() {
    // TODO: Load from database
    console.log('Loading counts...');
  }

  startNewCount() {
    this.showNewCountForm.set(true);
  }

  cancelNewCount() {
    this.showNewCountForm.set(false);
    this.countForm.reset({
      countDate: this.formatDateInput(new Date())
    });
  }

  async createCount() {
    if (!this.countForm.valid) return;

    const formValue = this.countForm.value;
    
    const count = await this.inventoryService.createPhysicalCount({
      tenantId: 'tenant-123',
      countDate: new Date(formValue.countDate),
      locationId: formValue.locationId,
      counters: ['user-1'], // TODO: Get from auth
      notes: formValue.notes,
      createdBy: 'system'
    });

    this.currentCount.set(count);
    this.showNewCountForm.set(false);
    this.successMessage.set('Physical count created successfully');
    
    // Load count lines
    // TODO: Load from database
  }

  resumeCount(count: PhysicalCount) {
    this.currentCount.set(count);
    // TODO: Load count lines
  }

  closeCount() {
    this.currentCount.set(null);
    this.countLines.set([]);
    this.filteredLines.set([]);
  }

  editCount(line: PhysicalCountLine) {
    this.editingLine.set(line.id);
    this.tempCountedQty = line.countedQuantity;
  }

  saveCount(line: PhysicalCountLine) {
    line.countedQuantity = this.tempCountedQty;
    line.varianceQuantity = line.countedQuantity - line.systemQuantity;
    line.variancePercentage = line.systemQuantity > 0 
      ? (line.varianceQuantity / line.systemQuantity) * 100 
      : 0;
    line.varianceValue = line.varianceQuantity * line.unitCost;
    line.requiresAdjustment = line.varianceQuantity !== 0;
    line.countedAt = new Date();
    line.countedBy = 'user-1'; // TODO: Get from auth

    // Update count progress
    const count = this.currentCount();
    if (count) {
      count.countedItems++;
      if (line.requiresAdjustment) {
        count.varianceItems++;
      }
    }

    this.editingLine.set(null);
    this.filterLines();
  }

  cancelEdit() {
    this.editingLine.set(null);
  }

  verifyCount(line: PhysicalCountLine) {
    line.verified = true;
    line.verifiedBy = 'user-1'; // TODO: Get from auth
    this.filterLines();
  }

  filterLines() {
    let lines = this.countLines();

    // Search filter
    if (this.searchTerm) {
      const term = this.searchTerm.toLowerCase();
      lines = lines.filter(l => 
        l.productSKU.toLowerCase().includes(term) ||
        l.productName.toLowerCase().includes(term)
      );
    }

    // Status filter
    if (this.filterStatus === 'COUNTED') {
      lines = lines.filter(l => l.countedQuantity > 0);
    } else if (this.filterStatus === 'PENDING') {
      lines = lines.filter(l => l.countedQuantity === 0);
    } else if (this.filterStatus === 'VARIANCE') {
      lines = lines.filter(l => l.varianceQuantity !== 0);
    }

    this.filteredLines.set(lines);
  }

  completeCount() {
    const count = this.currentCount();
    if (count) {
      count.status = PhysicalCountStatus.COMPLETED;
      count.completedAt = new Date();
      this.successMessage.set('Count completed. Ready for reconciliation.');
    }
  }

  async reconcileCount() {
    const count = this.currentCount();
    if (!count) return;

    // Create adjustments for all variances
    const adjustmentIds = await this.inventoryService.reconcilePhysicalCount(
      count.id,
      'user-1' // TODO: Get from auth
    );

    count.status = PhysicalCountStatus.RECONCILED;
    count.reconciledAt = new Date();
    count.reconciledBy = 'user-1';
    count.adjustmentIds = adjustmentIds;

    this.successMessage.set(
      `Count reconciled. ${adjustmentIds.length} adjustments created.`
    );
  }

  getStatusClass(status: PhysicalCountStatus): string {
    const classes: Record<PhysicalCountStatus, string> = {
      [PhysicalCountStatus.DRAFT]: 'bg-secondary',
      [PhysicalCountStatus.IN_PROGRESS]: 'bg-primary',
      [PhysicalCountStatus.COMPLETED]: 'bg-info',
      [PhysicalCountStatus.RECONCILED]: 'bg-success',
      [PhysicalCountStatus.CANCELLED]: 'bg-danger'
    };
    return classes[status];
  }

  formatDate(date: Date): string {
    return new Date(date).toLocaleDateString();
  }

  formatDateInput(date: Date): string {
    return date.toISOString().split('T')[0];
  }
}
