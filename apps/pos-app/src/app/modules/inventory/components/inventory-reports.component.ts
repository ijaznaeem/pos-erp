import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { InventoryService } from '../services/inventory.service';
import {
  InventoryValuationReport,
  SlowMovingItem,
  CostVarianceReport
} from '../models/inventory.model';

/**
 * Inventory Reports Component
 * Valuation, slow-moving, and cost variance reports
 */
@Component({
  selector: 'app-inventory-reports',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="reports-container">
      <div class="header">
        <h3>Inventory Reports</h3>
      </div>

      <!-- Report Selection -->
      <div class="card mb-3">
        <div class="card-body">
          <div class="row align-items-end">
            <div class="col-md-4">
              <label class="form-label">Report Type</label>
              <select class="form-select" [(ngModel)]="reportType">
                <option value="VALUATION">Inventory Valuation</option>
                <option value="SLOW_MOVING">Slow Moving Items</option>
                <option value="COST_VARIANCE">Cost Variance Analysis</option>
              </select>
            </div>

            @if (reportType() === 'VALUATION') {
              <div class="col-md-3">
                <label class="form-label">Location (Optional)</label>
                <select class="form-select" [(ngModel)]="selectedLocation">
                  <option value="">All Locations</option>
                  <option value="LOC-001">Main Warehouse</option>
                  <option value="LOC-002">Retail Store</option>
                  <option value="LOC-003">Branch Office</option>
                </select>
              </div>
            }

            @if (reportType() === 'SLOW_MOVING') {
              <div class="col-md-3">
                <label class="form-label">Days Threshold</label>
                <input type="number" class="form-control" [(ngModel)]="daysThreshold" 
                       min="30" step="30">
              </div>
            }

            @if (reportType() === 'COST_VARIANCE') {
              <div class="col-md-3">
                <label class="form-label">Period Start</label>
                <input type="date" class="form-control" [(ngModel)]="periodStart">
              </div>
              <div class="col-md-3">
                <label class="form-label">Period End</label>
                <input type="date" class="form-control" [(ngModel)]="periodEnd">
              </div>
            }

            <div class="col-md-2">
              <button class="btn btn-primary w-100" (click)="generateReport()"
                      [disabled]="loading()">
                @if (loading()) {
                  <span class="spinner-border spinner-border-sm me-2"></span>
                }
                Generate
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Valuation Report -->
      @if (reportType() === 'VALUATION' && valuationReport()) {
        <div class="card mb-3">
          <div class="card-header d-flex justify-content-between align-items-center">
            <h5>Inventory Valuation Report</h5>
            <button class="btn btn-sm btn-outline-primary" (click)="exportReport()">
              <i class="bi bi-download"></i> Export
            </button>
          </div>
          <div class="card-body">
            <!-- Summary Cards -->
            <div class="row mb-4">
              <div class="col-md-6">
                <div class="stat-card">
                  <div class="stat-label">Total Quantity</div>
                  <div class="stat-value">{{ valuationReport()!.totalQuantity | number }}</div>
                </div>
              </div>
              <div class="col-md-6">
                <div class="stat-card">
                  <div class="stat-label">Total Value</div>
                  <div class="stat-value">{{ valuationReport()!.totalValue | currency }}</div>
                </div>
              </div>
            </div>

            <!-- By Category -->
            <h6 class="mb-3">Valuation by Category</h6>
            <div class="table-responsive mb-4">
              <table class="table table-sm">
                <thead>
                  <tr>
                    <th>Category</th>
                    <th class="text-end">Items</th>
                    <th class="text-end">Quantity</th>
                    <th class="text-end">Total Value</th>
                    <th class="text-end">% of Total</th>
                  </tr>
                </thead>
                <tbody>
                  @for (cat of getCategoryArray(); track cat.category) {
                    <tr>
                      <td>{{ cat.category }}</td>
                      <td class="text-end">{{ cat.itemCount }}</td>
                      <td class="text-end">{{ cat.totalQuantity | number }}</td>
                      <td class="text-end">{{ cat.totalValue | currency }}</td>
                      <td class="text-end">{{ cat.percentageOfTotal.toFixed(1) }}%</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>

            <!-- Items Detail -->
            <h6 class="mb-3">Items Detail</h6>
            <div class="mb-3">
              <input type="text" class="form-control" placeholder="Search products..."
                     [(ngModel)]="searchTerm" (input)="filterItems()">
            </div>
            <div class="table-responsive">
              <table class="table table-striped table-sm">
                <thead>
                  <tr>
                    <th>SKU</th>
                    <th>Product</th>
                    <th>Category</th>
                    <th class="text-end">Qty</th>
                    <th class="text-end">Avg Cost</th>
                    <th class="text-end">Total Value</th>
                    <th class="text-center">Status</th>
                  </tr>
                </thead>
                <tbody>
                  @for (item of filteredValuationItems(); track item.productId) {
                    <tr [class.table-warning]="item.isLowStock" 
                        [class.table-danger]="item.isOutOfStock">
                      <td>{{ item.productSKU }}</td>
                      <td>{{ item.productName }}</td>
                      <td>{{ item.category }}</td>
                      <td class="text-end">{{ item.quantity | number }}</td>
                      <td class="text-end">{{ item.averageCost | currency }}</td>
                      <td class="text-end">{{ item.totalValue | currency }}</td>
                      <td class="text-center">
                        @if (item.isOutOfStock) {
                          <span class="badge bg-danger">Out of Stock</span>
                        } @else if (item.isLowStock) {
                          <span class="badge bg-warning">Low Stock</span>
                        } @else {
                          <span class="badge bg-success">Normal</span>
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

      <!-- Slow Moving Report -->
      @if (reportType() === 'SLOW_MOVING' && slowMovingItems().length > 0) {
        <div class="card mb-3">
          <div class="card-header d-flex justify-content-between align-items-center">
            <h5>Slow Moving Inventory ({{ daysThreshold() }}+ days)</h5>
            <button class="btn btn-sm btn-outline-primary" (click)="exportReport()">
              <i class="bi bi-download"></i> Export
            </button>
          </div>
          <div class="card-body">
            <!-- Summary -->
            <div class="alert alert-warning">
              <strong>{{ slowMovingItems().length }}</strong> items have not moved in 
              {{ daysThreshold() }} days or more. 
              Total value at risk: <strong>{{ getTotalSlowMovingValue() | currency }}</strong>
            </div>

            <!-- Items Table -->
            <div class="table-responsive">
              <table class="table table-hover">
                <thead>
                  <tr>
                    <th>SKU</th>
                    <th>Product</th>
                    <th>Category</th>
                    <th class="text-end">Qty</th>
                    <th class="text-end">Value</th>
                    <th>Last Sale</th>
                    <th class="text-end">Days</th>
                    <th class="text-end">Turnover</th>
                  </tr>
                </thead>
                <tbody>
                  @for (item of slowMovingItems(); track item.productId) {
                    <tr>
                      <td>{{ item.productSKU }}</td>
                      <td>{{ item.productName }}</td>
                      <td>{{ item.category }}</td>
                      <td class="text-end">{{ item.quantity }}</td>
                      <td class="text-end">{{ item.value | currency }}</td>
                      <td>
                        @if (item.lastSaleDate) {
                          {{ item.lastSaleDate | date }}
                        } @else {
                          <span class="text-muted">Never</span>
                        }
                      </td>
                      <td class="text-end">
                        <span [class]="getDaysSinceClass(item.daysSinceLastSale)">
                          {{ item.daysSinceLastSale }}
                        </span>
                      </td>
                      <td class="text-end">{{ item.turnoverRate.toFixed(2) }}x</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </div>
        </div>
      }

      <!-- Cost Variance Report -->
      @if (reportType() === 'COST_VARIANCE' && costVarianceReport()) {
        <div class="card mb-3">
          <div class="card-header d-flex justify-content-between align-items-center">
            <h5>Cost Variance Analysis</h5>
            <button class="btn btn-sm btn-outline-primary" (click)="exportReport()">
              <i class="bi bi-download"></i> Export
            </button>
          </div>
          <div class="card-body">
            <!-- Summary Cards -->
            <div class="row mb-4">
              <div class="col-md-4">
                <div class="stat-card bg-success-subtle">
                  <div class="stat-label">Favorable Variance</div>
                  <div class="stat-value text-success">
                    {{ costVarianceReport()!.favorableVariance | currency }}
                  </div>
                </div>
              </div>
              <div class="col-md-4">
                <div class="stat-card bg-danger-subtle">
                  <div class="stat-label">Unfavorable Variance</div>
                  <div class="stat-value text-danger">
                    {{ costVarianceReport()!.unfavorableVariance | currency }}
                  </div>
                </div>
              </div>
              <div class="col-md-4">
                <div class="stat-card">
                  <div class="stat-label">Net Variance</div>
                  <div class="stat-value" 
                       [class.text-success]="costVarianceReport()!.totalVariance < 0"
                       [class.text-danger]="costVarianceReport()!.totalVariance > 0">
                    {{ costVarianceReport()!.totalVariance | currency }}
                  </div>
                </div>
              </div>
            </div>

            <!-- Items Table -->
            <div class="table-responsive">
              <table class="table table-striped">
                <thead>
                  <tr>
                    <th>SKU</th>
                    <th>Product</th>
                    <th class="text-end">Standard Cost</th>
                    <th class="text-end">Actual Cost</th>
                    <th class="text-end">Variance</th>
                    <th class="text-end">%</th>
                    <th class="text-end">Qty Sold</th>
                    <th class="text-end">Total Impact</th>
                    <th class="text-center">Status</th>
                  </tr>
                </thead>
                <tbody>
                  @for (item of costVarianceReport()!.items; track item.productId) {
                    <tr>
                      <td>{{ item.productSKU }}</td>
                      <td>{{ item.productName }}</td>
                      <td class="text-end">{{ item.standardCost | currency }}</td>
                      <td class="text-end">{{ item.actualCost | currency }}</td>
                      <td class="text-end" 
                          [class.text-success]="item.isFavorable"
                          [class.text-danger]="!item.isFavorable">
                        {{ item.variance | currency }}
                      </td>
                      <td class="text-end">{{ item.variancePercentage.toFixed(1) }}%</td>
                      <td class="text-end">{{ item.quantitySold }}</td>
                      <td class="text-end" 
                          [class.text-success]="item.isFavorable"
                          [class.text-danger]="!item.isFavorable">
                        {{ item.totalVariance | currency }}
                      </td>
                      <td class="text-center">
                        @if (item.isFavorable) {
                          <span class="badge bg-success">Favorable</span>
                        } @else {
                          <span class="badge bg-danger">Unfavorable</span>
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
    </div>
  `,
  styles: [`
    .reports-container {
      padding: 1.5rem;
    }

    .header {
      margin-bottom: 1.5rem;
    }

    .stat-card {
      padding: 1.5rem;
      border-radius: 8px;
      background: #f8f9fa;
      text-align: center;
    }

    .stat-label {
      font-size: 0.875rem;
      color: #6c757d;
      margin-bottom: 0.5rem;
    }

    .stat-value {
      font-size: 1.75rem;
      font-weight: bold;
    }

    .bg-success-subtle {
      background-color: #d1e7dd !important;
    }

    .bg-danger-subtle {
      background-color: #f8d7da !important;
    }
  `]
})
export class InventoryReportsComponent implements OnInit {
  private inventoryService = new InventoryService(null as any);

  reportType = signal<'VALUATION' | 'SLOW_MOVING' | 'COST_VARIANCE'>('VALUATION');
  loading = signal(false);

  // Valuation report
  valuationReport = signal<InventoryValuationReport | null>(null);
  filteredValuationItems = signal<any[]>([]);
  selectedLocation = '';
  searchTerm = '';

  // Slow moving report
  slowMovingItems = signal<SlowMovingItem[]>([]);
  daysThreshold = 90;

  // Cost variance report
  costVarianceReport = signal<CostVarianceReport | null>(null);
  periodStart = '';
  periodEnd = '';

  ngOnInit() {
    const today = new Date();
    const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);
    this.periodStart = this.formatDateInput(firstDay);
    this.periodEnd = this.formatDateInput(today);
  }

  async generateReport() {
    this.loading.set(true);

    try {
      switch (this.reportType()) {
        case 'VALUATION':
          await this.generateValuationReport();
          break;
        case 'SLOW_MOVING':
          await this.generateSlowMovingReport();
          break;
        case 'COST_VARIANCE':
          await this.generateCostVarianceReport();
          break;
      }
    } catch (error) {
      console.error('Failed to generate report:', error);
    } finally {
      this.loading.set(false);
    }
  }

  async generateValuationReport() {
    const report = await this.inventoryService.generateValuationReport(
      'tenant-123',
      this.selectedLocation || undefined
    );
    
    this.valuationReport.set(report);
    this.filteredValuationItems.set(report.items);
  }

  async generateSlowMovingReport() {
    const items = await this.inventoryService.generateSlowMovingReport(
      'tenant-123',
      this.daysThreshold
    );
    
    this.slowMovingItems.set(items);
  }

  async generateCostVarianceReport() {
    const report = await this.inventoryService.generateCostVarianceReport(
      'tenant-123',
      new Date(this.periodStart),
      new Date(this.periodEnd)
    );
    
    this.costVarianceReport.set(report);
  }

  filterItems() {
    const report = this.valuationReport();
    if (!report) return;

    if (!this.searchTerm) {
      this.filteredValuationItems.set(report.items);
      return;
    }

    const term = this.searchTerm.toLowerCase();
    const filtered = report.items.filter(item =>
      item.productSKU.toLowerCase().includes(term) ||
      item.productName.toLowerCase().includes(term) ||
      item.category.toLowerCase().includes(term)
    );

    this.filteredValuationItems.set(filtered);
  }

  getCategoryArray() {
    const report = this.valuationReport();
    if (!report) return [];
    
    return Array.from(report.byCategory.values())
      .sort((a, b) => b.totalValue - a.totalValue);
  }

  getTotalSlowMovingValue(): number {
    return this.slowMovingItems().reduce((sum, item) => sum + item.value, 0);
  }

  getDaysSinceClass(days: number): string {
    if (days >= 180) return 'text-danger fw-bold';
    if (days >= 120) return 'text-warning fw-bold';
    return 'text-muted';
  }

  exportReport() {
    console.log('Export report:', this.reportType());
    // TODO: Implement CSV/Excel export
  }

  formatDateInput(date: Date): string {
    return date.toISOString().split('T')[0];
  }
}
