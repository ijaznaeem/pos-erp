import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AccountsReceivableService } from '../services/accounts-receivable.service';
import { AgingReport, AgingReportEntry } from '../models/credit-sales.model';

/**
 * Aging Report Component
 * Displays AR aging analysis with 30/60/90 day buckets
 */
@Component({
  selector: 'app-aging-report',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="aging-report-container">
      <div class="header">
        <h3>Accounts Receivable Aging Report</h3>
        <div class="controls">
          <input type="date" class="form-control" 
                 [value]="asOfDate()" 
                 (change)="onDateChange($event)">
          <button class="btn btn-primary" (click)="refresh()">
            <i class="bi bi-arrow-clockwise"></i> Refresh
          </button>
          <button class="btn btn-outline-secondary" (click)="exportToPDF()">
            <i class="bi bi-file-pdf"></i> PDF
          </button>
        </div>
      </div>

      @if (loading()) {
        <div class="loading text-center py-5">
          <div class="spinner-border text-primary" role="status">
            <span class="visually-hidden">Loading...</span>
          </div>
        </div>
      } @else if (error()) {
        <div class="alert alert-danger">{{ error() }}</div>
      } @else if (report(); as aging) {
        <div class="report">
          <div class="report-header text-center mb-4">
            <h4>AR Aging Report</h4>
            <p class="text-muted">As of {{ formatDate(aging.asOfDate) }}</p>
          </div>

          <!-- Summary Cards -->
          <div class="row g-3 mb-4">
            <div class="col-md-3">
              <div class="summary-card bg-success-subtle">
                <h6>Current</h6>
                <p class="amount">{{ formatCurrency(aging.totalCurrent) }}</p>
                <small>{{ calculatePercentage(aging.totalCurrent) }}%</small>
              </div>
            </div>
            <div class="col-md-3">
              <div class="summary-card bg-warning-subtle">
                <h6>31-60 Days</h6>
                <p class="amount">{{ formatCurrency(aging.totalDays31to60) }}</p>
                <small>{{ calculatePercentage(aging.totalDays31to60) }}%</small>
              </div>
            </div>
            <div class="col-md-3">
              <div class="summary-card bg-warning-subtle">
                <h6>61-90 Days</h6>
                <p class="amount">{{ formatCurrency(aging.totalDays61to90) }}</p>
                <small>{{ calculatePercentage(aging.totalDays61to90) }}%</small>
              </div>
            </div>
            <div class="col-md-3">
              <div class="summary-card bg-danger-subtle">
                <h6>Over 90 Days</h6>
                <p class="amount">{{ formatCurrency(aging.totalOver90Days) }}</p>
                <small>{{ calculatePercentage(aging.totalOver90Days) }}%</small>
              </div>
            </div>
          </div>

          <!-- Total Outstanding -->
          <div class="alert alert-info text-center mb-4">
            <h5 class="mb-0">
              Total Outstanding: 
              <strong class="fs-4">{{ formatCurrency(aging.grandTotal) }}</strong>
            </h5>
          </div>

          <!-- Customer Details Table -->
          <div class="table-responsive">
            <table class="table table-hover">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th class="text-end">Current</th>
                  <th class="text-end">31-60 Days</th>
                  <th class="text-end">61-90 Days</th>
                  <th class="text-end">Over 90 Days</th>
                  <th class="text-end">Total Due</th>
                  <th class="text-center">Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                @for (bucket of aging.entries; track bucket.customerId) {
                  <tr class="customer-row" (click)="viewCustomerDetails(bucket)">
                    <td>
                      <strong>{{ bucket.customerName }}</strong>
                      <br>
                      <small class="text-muted">{{ bucket.customerNumber }}</small>
                    </td>
                    <td class="text-end text-success">
                      {{ bucket.current > 0 ? formatCurrency(bucket.current) : '-' }}
                    </td>
                    <td class="text-end text-warning">
                      {{ bucket.days31to60 > 0 ? formatCurrency(bucket.days31to60) : '-' }}
                    </td>
                    <td class="text-end text-warning">
                      {{ bucket.days61to90 > 0 ? formatCurrency(bucket.days61to90) : '-' }}
                    </td>
                    <td class="text-end text-danger">
                      {{ bucket.over90Days > 0 ? formatCurrency(bucket.over90Days) : '-' }}
                    </td>
                    <td class="text-end">
                      <strong>{{ formatCurrency(bucket.totalOutstanding) }}</strong>
                    </td>
                    <td class="text-center">
                      <span class="badge" [class]="getStatusBadgeClass(bucket)">
                        {{ getCustomerStatus(bucket) }}
                      </span>
                    </td>
                    <td>
                      <button class="btn btn-sm btn-link" title="Contact Customer">
                        <i class="bi bi-envelope"></i>
                      </button>
                      <button class="btn btn-sm btn-link" title="Payment History">
                        <i class="bi bi-clock-history"></i>
                      </button>
                    </td>
                  </tr>
                }
              </tbody>
              <tfoot>
                <tr class="totals-row">
                  <td><strong>TOTALS:</strong></td>
                  <td class="text-end text-success">
                    <strong>{{ formatCurrency(aging.totalCurrent) }}</strong>
                  </td>
                  <td class="text-end text-warning">
                    <strong>{{ formatCurrency(aging.totalDays31to60) }}</strong>
                  </td>
                  <td class="text-end text-warning">
                    <strong>{{ formatCurrency(aging.totalDays61to90) }}</strong>
                  </td>
                  <td class="text-end text-danger">
                    <strong>{{ formatCurrency(aging.totalOver90Days) }}</strong>
                  </td>
                  <td class="text-end">
                    <strong class="fs-5">{{ formatCurrency(aging.grandTotal) }}</strong>
                  </td>
                  <td colspan="2"></td>
                </tr>
              </tfoot>
            </table>
          </div>

          <!-- Risk Analysis -->
          <div class="card mt-4">
            <div class="card-header">
              <h5>Risk Analysis</h5>
            </div>
            <div class="card-body">
              <div class="row">
                <div class="col-md-6">
                  <h6>High Risk Customers (Over 90 Days)</h6>
                  <ul class="risk-list">
                    @for (bucket of getHighRiskCustomers(); track bucket.customerId) {
                      <li>
                        {{ bucket.customerName }}: 
                        <strong class="text-danger">{{ formatCurrency(bucket.over90Days) }}</strong>
                      </li>
                    }
                  </ul>
                </div>
                <div class="col-md-6">
                  <h6>Collection Priority</h6>
                  <ol class="priority-list">
                    @for (bucket of getCollectionPriority(); track bucket.customerId) {
                      <li>
                        {{ bucket.customerName }}: 
                        <strong>{{ formatCurrency(bucket.totalOutstanding) }}</strong>
                      </li>
                    }
                  </ol>
                </div>
              </div>
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .aging-report-container {
      padding: 1.5rem;
      background: white;
      border-radius: 8px;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
    }

    .header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 2rem;
      padding-bottom: 1rem;
      border-bottom: 2px solid #e9ecef;
    }

    .header h3 {
      margin: 0;
      font-size: 1.75rem;
      font-weight: 600;
    }

    .controls {
      display: flex;
      gap: 0.75rem;
      align-items: center;
    }

    .controls input[type="date"] {
      max-width: 200px;
    }

    .summary-card {
      padding: 1.5rem;
      border-radius: 8px;
      text-align: center;
    }

    .summary-card h6 {
      margin-bottom: 0.75rem;
      color: #6c757d;
      font-size: 0.9rem;
      text-transform: uppercase;
    }

    .summary-card .amount {
      font-size: 1.5rem;
      font-weight: 700;
      margin: 0.5rem 0;
    }

    .summary-card small {
      color: #6c757d;
    }

    .table thead th {
      background-color: #f8f9fa;
      font-weight: 600;
      border-bottom: 2px solid #dee2e6;
    }

    .customer-row {
      cursor: pointer;
      transition: background-color 0.2s;
    }

    .customer-row:hover {
      background-color: #f0f7ff;
    }

    .totals-row {
      background-color: #f8f9fa;
      font-size: 1.05rem;
      border-top: 3px solid #dee2e6;
    }

    .badge {
      font-size: 0.75rem;
      padding: 0.35rem 0.65rem;
    }

    .risk-list, .priority-list {
      margin: 0;
      padding-left: 1.5rem;
    }

    .risk-list li, .priority-list li {
      margin-bottom: 0.5rem;
    }
  `]
})
export class AgingReportComponent implements OnInit {
  private arService = inject(AccountsReceivableService);

  // Signals
  loading = signal(true);
  error = signal<string | null>(null);
  report = signal<AgingReport | null>(null);
  asOfDate = signal(this.formatDateInput(new Date()));

  async ngOnInit() {
    await this.loadAgingReport();
  }

  async loadAgingReport() {
    try {
      this.loading.set(true);
      this.error.set(null);
      
      const tenantId = 'tenant-123'; // TODO: Get from auth
      const date = new Date(this.asOfDate());
      
      const aging = await this.arService.generateAgingReport(tenantId, date);
      this.report.set(aging);
    } catch (err) {
      this.error.set('Failed to generate aging report');
      console.error(err);
    } finally {
      this.loading.set(false);
    }
  }

  async refresh() {
    await this.loadAgingReport();
  }

  onDateChange(event: Event) {
    const input = event.target as HTMLInputElement;
    this.asOfDate.set(input.value);
    this.loadAgingReport();
  }

  calculatePercentage(amount: number): string {
    const total = this.report()?.grandTotal || 0;
    if (total === 0) return '0.0';
    return ((amount / total) * 100).toFixed(1);
  }

  getCustomerStatus(entry: AgingReportEntry): string {
    if (entry.over90Days > 0) return 'High Risk';
    if (entry.days61to90 > 0) return 'At Risk';
    if (entry.days31to60 > 0) return 'Watch';
    return 'Good';
  }

  getStatusBadgeClass(entry: AgingReportEntry): string {
    if (entry.over90Days > 0) return 'bg-danger';
    if (entry.days61to90 > 0) return 'bg-warning';
    if (entry.days31to60 > 0) return 'bg-info';
    return 'bg-success';
  }

  getHighRiskCustomers(): AgingReportEntry[] {
    const report = this.report();
    if (!report) return [];
    return report.entries
      .filter((entry: AgingReportEntry) => entry.over90Days > 0)
      .sort((a: AgingReportEntry, b: AgingReportEntry) => b.over90Days - a.over90Days);
  }

  getCollectionPriority(): AgingReportEntry[] {
    const report = this.report();
    if (!report) return [];
    return report.entries
      .sort((a: AgingReportEntry, b: AgingReportEntry) => b.totalOutstanding - a.totalOutstanding)
      .slice(0, 5);
  }

  viewCustomerDetails(entry: AgingReportEntry) {
    console.log('View customer:', entry.customerId);
  }

  formatCurrency(amount: number): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  }

  formatDate(date: Date): string {
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    }).format(new Date(date));
  }

  formatDateInput(date: Date): string {
    return date.toISOString().split('T')[0];
  }

  exportToPDF() {
    console.log('Export to PDF');
  }
}

function inject(service: any) {
  return new service();
}
