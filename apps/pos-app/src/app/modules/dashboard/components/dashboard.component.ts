import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { JournalEntryService } from '../../accounting/services/journal-entry.service';
import { AccountsReceivableService } from '../../credit-sales/services/accounts-receivable.service';
import { InvoiceStatus } from '../../credit-sales/models/credit-sales.model';
import { db } from '../../../shared/database/erp-database';

interface DashboardStats {
  totalRevenue: number;
  totalExpenses: number;
  netIncome: number;
  totalAssets: number;
  totalLiabilities: number;
  equity: number;
  accountsReceivable: number;
  overdueInvoices: number;
  inventoryValue: number;
}

/**
 * Financial Dashboard Component
 * Displays key financial metrics and KPIs
 */
@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="dashboard-container">
      <div class="header mb-4">
        <h2>Financial Dashboard</h2>
        <div class="date-info">
          <span class="text-muted">{{ formatDate(currentDate) }}</span>
        </div>
      </div>

      @if (loading()) {
        <div class="loading text-center py-5">
          <div class="spinner-border text-primary" role="status">
            <span class="visually-hidden">Loading...</span>
          </div>
        </div>
      } @else if (stats(); as data) {
        <!-- Top KPI Cards -->
        <div class="row g-3 mb-4">
          <div class="col-md-3">
            <div class="kpi-card bg-primary-subtle">
              <div class="kpi-icon text-primary">
                <i class="bi bi-graph-up-arrow"></i>
              </div>
              <div class="kpi-content">
                <h6>Total Revenue</h6>
                <h3>{{ formatCurrency(data.totalRevenue) }}</h3>
                <small class="text-success">+12.5% vs last month</small>
              </div>
            </div>
          </div>

          <div class="col-md-3">
            <div class="kpi-card bg-danger-subtle">
              <div class="kpi-icon text-danger">
                <i class="bi bi-arrow-down-circle"></i>
              </div>
              <div class="kpi-content">
                <h6>Total Expenses</h6>
                <h3>{{ formatCurrency(data.totalExpenses) }}</h3>
                <small class="text-muted">Operating costs</small>
              </div>
            </div>
          </div>

          <div class="col-md-3">
            <div class="kpi-card" [class.bg-success-subtle]="netIncomePositive()" 
                 [class.bg-danger-subtle]="!netIncomePositive()">
              <div class="kpi-icon" [class.text-success]="netIncomePositive()" 
                   [class.text-danger]="!netIncomePositive()">
                <i class="bi bi-cash-coin"></i>
              </div>
              <div class="kpi-content">
                <h6>Net Income</h6>
                <h3>{{ formatCurrency(data.netIncome) }}</h3>
                <small>Profit Margin: {{ profitMargin() }}%</small>
              </div>
            </div>
          </div>

          <div class="col-md-3">
            <div class="kpi-card bg-warning-subtle">
              <div class="kpi-icon text-warning">
                <i class="bi bi-clock-history"></i>
              </div>
              <div class="kpi-content">
                <h6>Overdue Invoices</h6>
                <h3>{{ data.overdueInvoices }}</h3>
                <small>Requires attention</small>
              </div>
            </div>
          </div>
        </div>

        <!-- Financial Position -->
        <div class="row g-3 mb-4">
          <div class="col-md-4">
            <div class="card">
              <div class="card-header">
                <h5>Assets</h5>
              </div>
              <div class="card-body">
                <h3 class="text-primary">{{ formatCurrency(data.totalAssets) }}</h3>
                <div class="progress mt-2" style="height: 20px;">
                  <div class="progress-bar bg-primary" 
                       [style.width.%]="assetPercentage()" 
                       role="progressbar">
                    {{ assetPercentage() }}%
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div class="col-md-4">
            <div class="card">
              <div class="card-header">
                <h5>Liabilities</h5>
              </div>
              <div class="card-body">
                <h3 class="text-danger">{{ formatCurrency(data.totalLiabilities) }}</h3>
                <div class="progress mt-2" style="height: 20px;">
                  <div class="progress-bar bg-danger" 
                       [style.width.%]="liabilityPercentage()" 
                       role="progressbar">
                    {{ liabilityPercentage() }}%
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div class="col-md-4">
            <div class="card">
              <div class="card-header">
                <h5>Equity</h5>
              </div>
              <div class="card-body">
                <h3 class="text-success">{{ formatCurrency(data.equity) }}</h3>
                <div class="progress mt-2" style="height: 20px;">
                  <div class="progress-bar bg-success" 
                       [style.width.%]="equityPercentage()" 
                       role="progressbar">
                    {{ equityPercentage() }}%
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Detailed Sections -->
        <div class="row g-3">
          <div class="col-md-6">
            <div class="card">
              <div class="card-header">
                <h5>Accounts Receivable</h5>
              </div>
              <div class="card-body">
                <div class="d-flex justify-content-between mb-3">
                  <span>Total Outstanding:</span>
                  <strong class="fs-5">{{ formatCurrency(data.accountsReceivable) }}</strong>
                </div>
                <div class="aging-summary">
                  <div class="aging-item">
                    <span>Current (0-30 days)</span>
                    <span class="text-success">65%</span>
                  </div>
                  <div class="aging-item">
                    <span>31-60 days</span>
                    <span class="text-warning">20%</span>
                  </div>
                  <div class="aging-item">
                    <span>61-90 days</span>
                    <span class="text-warning">10%</span>
                  </div>
                  <div class="aging-item">
                    <span>Over 90 days</span>
                    <span class="text-danger">5%</span>
                  </div>
                </div>
                <button class="btn btn-sm btn-primary mt-3 w-100" (click)="viewAgingReport()">
                  View Full Aging Report
                </button>
              </div>
            </div>
          </div>

          <div class="col-md-6">
            <div class="card">
              <div class="card-header">
                <h5>Inventory Summary</h5>
              </div>
              <div class="card-body">
                <div class="d-flex justify-content-between mb-3">
                  <span>Total Inventory Value:</span>
                  <strong class="fs-5">{{ formatCurrency(data.inventoryValue) }}</strong>
                </div>
                <div class="inventory-stats">
                  <div class="stat-item">
                    <i class="bi bi-box-seam text-primary"></i>
                    <div>
                      <strong>{{ productCount() }}</strong>
                      <small>Total Products</small>
                    </div>
                  </div>
                  <div class="stat-item">
                    <i class="bi bi-exclamation-triangle text-warning"></i>
                    <div>
                      <strong>{{ lowStockCount() }}</strong>
                      <small>Low Stock Items</small>
                    </div>
                  </div>
                  <div class="stat-item">
                    <i class="bi bi-x-circle text-danger"></i>
                    <div>
                      <strong>{{ outOfStockCount() }}</strong>
                      <small>Out of Stock</small>
                    </div>
                  </div>
                </div>
                <button class="btn btn-sm btn-primary mt-3 w-100" (click)="viewInventory()">
                  View Inventory Details
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- Quick Actions -->
        <div class="quick-actions mt-4">
          <h5 class="mb-3">Quick Actions</h5>
          <div class="row g-2">
            <div class="col-md-3">
              <button class="btn btn-outline-primary w-100" (click)="createInvoice()">
                <i class="bi bi-file-earmark-plus"></i> New Invoice
              </button>
            </div>
            <div class="col-md-3">
              <button class="btn btn-outline-primary w-100" (click)="recordPayment()">
                <i class="bi bi-cash"></i> Record Payment
              </button>
            </div>
            <div class="col-md-3">
              <button class="btn btn-outline-primary w-100" (click)="viewTrialBalance()">
                <i class="bi bi-list-check"></i> Trial Balance
              </button>
            </div>
            <div class="col-md-3">
              <button class="btn btn-outline-primary w-100" (click)="viewReports()">
                <i class="bi bi-file-bar-graph"></i> Financial Reports
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .dashboard-container {
      padding: 2rem;
    }

    .header {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .header h2 {
      margin: 0;
      font-size: 2rem;
      font-weight: 700;
    }

    .kpi-card {
      padding: 1.5rem;
      border-radius: 12px;
      display: flex;
      align-items: center;
      gap: 1rem;
      transition: transform 0.2s, box-shadow 0.2s;
    }

    .kpi-card:hover {
      transform: translateY(-2px);
      box-shadow: 0 4px 12px rgba(0,0,0,0.1);
    }

    .kpi-icon {
      font-size: 2.5rem;
    }

    .kpi-content h6 {
      margin: 0;
      font-size: 0.875rem;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      color: #6c757d;
    }

    .kpi-content h3 {
      margin: 0.5rem 0;
      font-size: 1.75rem;
      font-weight: 700;
    }

    .kpi-content small {
      font-size: 0.75rem;
    }

    .card {
      border: none;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
      border-radius: 8px;
    }

    .card-header {
      background: white;
      border-bottom: 1px solid #e9ecef;
      padding: 1rem 1.5rem;
    }

    .card-header h5 {
      margin: 0;
      font-size: 1.1rem;
      font-weight: 600;
    }

    .aging-summary {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
    }

    .aging-item {
      display: flex;
      justify-content: space-between;
      padding: 0.5rem;
      background: #f8f9fa;
      border-radius: 4px;
    }

    .inventory-stats {
      display: flex;
      flex-direction: column;
      gap: 1rem;
    }

    .stat-item {
      display: flex;
      align-items: center;
      gap: 1rem;
      padding: 0.75rem;
      background: #f8f9fa;
      border-radius: 6px;
    }

    .stat-item i {
      font-size: 1.5rem;
    }

    .stat-item strong {
      display: block;
      font-size: 1.25rem;
    }

    .stat-item small {
      display: block;
      color: #6c757d;
    }

    .quick-actions {
      padding: 1.5rem;
      background: white;
      border-radius: 8px;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
    }
  `]
})
export class DashboardComponent implements OnInit {
  private journalService = inject(JournalEntryService);
  private arService = inject(AccountsReceivableService);

  currentDate = new Date();

  // Signals
  loading = signal(true);
  stats = signal<DashboardStats | null>(null);
  productCount = signal(0);
  lowStockCount = signal(0);
  outOfStockCount = signal(0);

  netIncomePositive = computed(() => {
    const s = this.stats();
    return s ? s.netIncome >= 0 : true;
  });

  profitMargin = computed(() => {
    const s = this.stats();
    if (!s || s.totalRevenue === 0) return '0.00';
    return ((s.netIncome / s.totalRevenue) * 100).toFixed(2);
  });

  assetPercentage = computed(() => {
    const s = this.stats();
    if (!s) return 0;
    const total = s.totalAssets + s.totalLiabilities + s.equity;
    return total > 0 ? Math.round((s.totalAssets / total) * 100) : 0;
  });

  liabilityPercentage = computed(() => {
    const s = this.stats();
    if (!s) return 0;
    const total = s.totalAssets + s.totalLiabilities + s.equity;
    return total > 0 ? Math.round((s.totalLiabilities / total) * 100) : 0;
  });

  equityPercentage = computed(() => {
    const s = this.stats();
    if (!s) return 0;
    const total = s.totalAssets + s.totalLiabilities + s.equity;
    return total > 0 ? Math.round((s.equity / total) * 100) : 0;
  });

  async ngOnInit() {
    await this.loadDashboardData();
  }

  async loadDashboardData() {
    try {
      this.loading.set(true);
      
      const tenantId = 'tenant-123'; // TODO: Get from auth
      
      // Load trial balance for financial data
      const tb = await this.journalService.generateTrialBalance(tenantId, new Date());
      
      // Calculate stats from trial balance
      let totalRevenue = 0;
      let totalExpenses = 0;
      let totalAssets = 0;
      let totalLiabilities = 0;
      let equity = 0;
      let accountsReceivable = 0;

      for (const entry of tb.entries) {
        const balance = entry.closingBalance;
        
        switch (entry.category) {
          case 'REVENUE':
            totalRevenue += Math.abs(balance);
            break;
          case 'EXPENSE':
            totalExpenses += Math.abs(balance);
            break;
          case 'ASSET':
            totalAssets += balance;
            if (entry.accountNumber === '1200') {
              accountsReceivable = balance;
            }
            break;
          case 'LIABILITY':
            totalLiabilities += Math.abs(balance);
            break;
          case 'EQUITY':
            equity += Math.abs(balance);
            break;
        }
      }

      // Get overdue invoices count
      const invoices = await db.invoices
        .where('dueDate')
        .below(new Date())
        .and(inv => inv.status === InvoiceStatus.OVERDUE)
        .count();

      // Get inventory stats
      const products = await db.products.count();
      const lowStock = await db.stockLevels
        .where('quantityOnHand')
        .belowOrEqual(10)
        .count();
      const outOfStock = await db.stockLevels
        .where('quantityOnHand')
        .equals(0)
        .count();

      // Calculate inventory value
      const levels = await db.stockLevels.toArray();
      const inventoryValue = levels.reduce((sum, level) => {
        return sum + (level.quantityOnHand * level.averageCost);
      }, 0);

      this.stats.set({
        totalRevenue,
        totalExpenses,
        netIncome: totalRevenue - totalExpenses,
        totalAssets,
        totalLiabilities,
        equity,
        accountsReceivable,
        overdueInvoices: invoices,
        inventoryValue
      });

      this.productCount.set(products);
      this.lowStockCount.set(lowStock);
      this.outOfStockCount.set(outOfStock);

    } catch (error) {
      console.error('Failed to load dashboard data:', error);
    } finally {
      this.loading.set(false);
    }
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
    }).format(date);
  }

  // Navigation methods
  createInvoice() { console.log('Navigate to invoice form'); }
  recordPayment() { console.log('Navigate to payment form'); }
  viewTrialBalance() { console.log('Navigate to trial balance'); }
  viewReports() { console.log('Navigate to reports'); }
  viewAgingReport() { console.log('Navigate to aging report'); }
  viewInventory() { console.log('Navigate to inventory'); }
}

function inject(service: any) {
  return new service();
}
