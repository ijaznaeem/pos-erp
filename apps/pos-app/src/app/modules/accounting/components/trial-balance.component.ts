import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { JournalEntryService } from '../services/journal-entry.service';
import { TrialBalance, TrialBalanceEntry } from '../models/journal-entry.model';

/**
 * Trial Balance Report Component
 * Displays real-time trial balance with drill-down capability
 */
@Component({
  selector: 'app-trial-balance',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="trial-balance-container">
      <div class="header">
        <h3>Trial Balance</h3>
        <div class="controls">
          <input type="date" class="form-control" 
                 [value]="asOfDate()" 
                 (change)="onDateChange($event)">
          <button class="btn btn-primary" (click)="refresh()">
            <i class="bi bi-arrow-clockwise"></i> Refresh
          </button>
          <button class="btn btn-outline-secondary" (click)="exportToPDF()">
            <i class="bi bi-file-pdf"></i> Export PDF
          </button>
          <button class="btn btn-outline-secondary" (click)="exportToExcel()">
            <i class="bi bi-file-excel"></i> Export Excel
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
      } @else if (trialBalance(); as tb) {
        <div class="report">
          <div class="report-header text-center mb-4">
            <h4>Trial Balance</h4>
            <p class="text-muted">As of {{ formatDate(tb.asOfDate) }}</p>
            <p class="text-muted">Period: {{ tb.fiscalPeriod }}</p>
          </div>

          <div class="balance-status mb-3">
            @if (tb.isBalanced) {
              <div class="alert alert-success">
                <i class="bi bi-check-circle-fill"></i>
                Trial balance is balanced. Debits equal Credits.
              </div>
            } @else {
              <div class="alert alert-danger">
                <i class="bi bi-exclamation-triangle-fill"></i>
                Trial balance is OUT OF BALANCE! 
                Difference: {{ formatCurrency(Math.abs(tb.totalDebits - tb.totalCredits)) }}
              </div>
            }
          </div>

          <div class="table-responsive">
            <table class="table table-hover">
              <thead>
                <tr>
                  <th>Account #</th>
                  <th>Account Name</th>
                  <th>Category</th>
                  <th class="text-end">Opening Balance</th>
                  <th class="text-end">Period Debits</th>
                  <th class="text-end">Period Credits</th>
                  <th class="text-end">Closing Balance</th>
                </tr>
              </thead>
              <tbody>
                @for (entry of tb.entries; track entry.accountNumber) {
                  <tr class="account-row" (click)="viewAccountDetails(entry)">
                    <td><strong>{{ entry.accountNumber }}</strong></td>
                    <td>{{ entry.accountName }}</td>
                    <td>
                      <span class="badge" [class]="getCategoryBadgeClass(entry.category)">
                        {{ entry.category }}
                      </span>
                    </td>
                    <td class="text-end">{{ formatCurrency(entry.openingBalance) }}</td>
                    <td class="text-end text-success">
                      {{ entry.periodDebits > 0 ? formatCurrency(entry.periodDebits) : '-' }}
                    </td>
                    <td class="text-end text-danger">
                      {{ entry.periodCredits > 0 ? formatCurrency(entry.periodCredits) : '-' }}
                    </td>
                    <td class="text-end">
                      <strong>{{ formatCurrency(entry.closingBalance) }}</strong>
                    </td>
                  </tr>
                }
              </tbody>
              <tfoot>
                <tr class="totals-row">
                  <td colspan="4" class="text-end"><strong>TOTALS:</strong></td>
                  <td class="text-end text-success">
                    <strong>{{ formatCurrency(tb.totalDebits) }}</strong>
                  </td>
                  <td class="text-end text-danger">
                    <strong>{{ formatCurrency(tb.totalCredits) }}</strong>
                  </td>
                  <td></td>
                </tr>
                @if (!tb.isBalanced) {
                  <tr class="difference-row">
                    <td colspan="4" class="text-end"><strong>DIFFERENCE:</strong></td>
                    <td colspan="2" class="text-end text-warning">
                      <strong>{{ formatCurrency(Math.abs(tb.totalDebits - tb.totalCredits)) }}</strong>
                    </td>
                    <td></td>
                  </tr>
                }
              </tfoot>
            </table>
          </div>

          <div class="summary mt-4">
            <div class="row">
              <div class="col-md-4">
                <div class="summary-card">
                  <h6>Total Debits</h6>
                  <p class="amount text-success">{{ formatCurrency(tb.totalDebits) }}</p>
                </div>
              </div>
              <div class="col-md-4">
                <div class="summary-card">
                  <h6>Total Credits</h6>
                  <p class="amount text-danger">{{ formatCurrency(tb.totalCredits) }}</p>
                </div>
              </div>
              <div class="col-md-4">
                <div class="summary-card">
                  <h6>Status</h6>
                  <p class="amount" [class.text-success]="tb.isBalanced" 
                     [class.text-danger]="!tb.isBalanced">
                    {{ tb.isBalanced ? 'BALANCED' : 'OUT OF BALANCE' }}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div class="report-footer text-center mt-4 text-muted">
            <small>Generated at: {{ formatDateTime(tb.generatedAt) }}</small>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .trial-balance-container {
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

    .report-header h4 {
      font-size: 1.5rem;
      font-weight: 700;
      margin-bottom: 0.5rem;
    }

    .balance-status {
      padding: 1rem;
      border-radius: 6px;
    }

    .table {
      font-size: 0.9rem;
    }

    .table thead th {
      background-color: #f8f9fa;
      font-weight: 600;
      border-bottom: 2px solid #dee2e6;
      padding: 1rem 0.75rem;
    }

    .account-row {
      cursor: pointer;
      transition: background-color 0.2s;
    }

    .account-row:hover {
      background-color: #f0f7ff;
    }

    .totals-row {
      background-color: #f8f9fa;
      font-size: 1.1rem;
      border-top: 3px solid #dee2e6;
    }

    .totals-row td {
      padding: 1rem 0.75rem;
    }

    .difference-row {
      background-color: #fff3cd;
      font-size: 1rem;
    }

    .badge {
      font-size: 0.75rem;
      padding: 0.35rem 0.65rem;
    }

    .badge.bg-primary { background-color: #0d6efd !important; }
    .badge.bg-success { background-color: #198754 !important; }
    .badge.bg-info { background-color: #0dcaf0 !important; }
    .badge.bg-warning { background-color: #ffc107 !important; }
    .badge.bg-danger { background-color: #dc3545 !important; }

    .summary {
      margin-top: 2rem;
    }

    .summary-card {
      padding: 1.5rem;
      background: #f8f9fa;
      border-radius: 8px;
      text-align: center;
    }

    .summary-card h6 {
      margin-bottom: 0.75rem;
      color: #6c757d;
      font-size: 0.9rem;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    .summary-card .amount {
      font-size: 1.75rem;
      font-weight: 700;
      margin: 0;
    }

    .report-footer {
      padding-top: 1.5rem;
      border-top: 1px solid #e9ecef;
    }
  `]
})
export class TrialBalanceComponent implements OnInit {
  private journalService = inject(JournalEntryService);

  // Signals
  loading = signal(true);
  error = signal<string | null>(null);
  trialBalance = signal<TrialBalance | null>(null);
  asOfDate = signal(this.formatDateInput(new Date()));

  async ngOnInit() {
    await this.loadTrialBalance();
  }

  async loadTrialBalance() {
    try {
      this.loading.set(true);
      this.error.set(null);
      
      // TODO: Get tenant ID from auth service
      const tenantId = 'tenant-123';
      const date = new Date(this.asOfDate());
      
      const tb = await this.journalService.generateTrialBalance(tenantId, date);
      this.trialBalance.set(tb);
    } catch (err) {
      this.error.set('Failed to generate trial balance');
      console.error(err);
    } finally {
      this.loading.set(false);
    }
  }

  async refresh() {
    await this.loadTrialBalance();
  }

  onDateChange(event: Event) {
    const input = event.target as HTMLInputElement;
    this.asOfDate.set(input.value);
    this.loadTrialBalance();
  }

  viewAccountDetails(entry: TrialBalanceEntry) {
    // TODO: Navigate to account ledger view
    console.log('View account:', entry.accountNumber);
  }

  getCategoryBadgeClass(category: string): string {
    const classes: Record<string, string> = {
      'ASSET': 'bg-primary',
      'LIABILITY': 'bg-danger',
      'EQUITY': 'bg-info',
      'REVENUE': 'bg-success',
      'EXPENSE': 'bg-warning'
    };
    return classes[category] || 'bg-secondary';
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

  formatDateTime(date: Date): string {
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(new Date(date));
  }

  formatDateInput(date: Date): string {
    return date.toISOString().split('T')[0];
  }

  exportToPDF() {
    // TODO: Implement PDF export
    console.log('Export to PDF');
  }

  exportToExcel() {
    // TODO: Implement Excel export
    console.log('Export to Excel');
  }

  // Helper for template
  Math = Math;
}

function inject(service: any) {
  // This will be replaced by Angular's inject function
  return new service();
}
