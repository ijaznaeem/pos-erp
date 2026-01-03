# UI Components Implementation Guide

## Overview
This document describes the Angular UI components created for the ERP system. All components are standalone and use Angular 18+ patterns with Signals.

## Components Created

### 1. Dashboard Component
**Location:** `apps/pos-app/src/app/modules/dashboard/components/dashboard.component.ts`

**Features:**
- Real-time financial KPIs (Revenue, Expenses, Net Income, Overdue Invoices)
- Financial position cards (Assets, Liabilities, Equity)
- Accounts Receivable summary with aging percentages
- Inventory summary with stock alerts
- Quick action buttons for common tasks

**Usage:**
```typescript
import { DashboardComponent } from './modules/dashboard/components/dashboard.component';

// In your route or component
<app-dashboard></app-dashboard>
```

**Dependencies:**
- JournalEntryService (for financial data)
- AccountsReceivableService (for AR data)
- IndexedDB (for inventory and customer data)

---

### 2. Chart of Accounts Tree Component
**Location:** `apps/pos-app/src/app/modules/accounting/components/chart-of-accounts-tree.component.ts`

**Features:**
- Hierarchical COA display with expand/collapse
- Category filtering (Assets, Liabilities, Equity, Revenue, Expenses)
- Account balance display with debit/credit indicators
- System account badges
- Expand All / Collapse All functionality
- Edit and delete actions (respects system accounts)

**Usage:**
```typescript
import { ChartOfAccountsTreeComponent } from './modules/accounting/components/chart-of-accounts-tree.component';

<app-chart-of-accounts-tree></app-chart-of-accounts-tree>
```

**Key Methods:**
- `loadAccounts()` - Fetches hierarchy from ChartOfAccountsService
- `toggleNode(nodeId)` - Expands/collapses tree nodes
- `filterByCategory()` - Filters by account category

---

### 3. Trial Balance Component
**Location:** `apps/pos-app/src/app/modules/accounting/components/trial-balance.component.ts`

**Features:**
- Real-time trial balance generation
- Date range selection
- Balance validation (Debits = Credits check)
- Opening balance, period activity, and closing balance columns
- Category badges for account types
- Export to PDF and Excel (placeholder)
- Drill-down to account details (click on rows)

**Usage:**
```typescript
import { TrialBalanceComponent } from './modules/accounting/components/trial-balance.component';

<app-trial-balance></app-trial-balance>
```

**Key Features:**
- Visual indicator when trial balance is out of balance
- Summary cards for total debits, credits, and balance status
- Generated timestamp tracking

---

### 4. Journal Entry Form Component
**Location:** `apps/pos-app/src/app/modules/accounting/components/journal-entry-form.component.ts`

**Features:**
- Manual journal entry creation
- Real-time debit/credit balance validation
- Minimum 2 lines required
- Automatic mutual exclusion (entering debit zeros out credit)
- Account balance display for each line
- Entry type selection (Manual, Adjustment, Accrual, Reversal, Closing)
- Validation summary panel

**Usage:**
```typescript
import { JournalEntryFormComponent } from './modules/accounting/components/journal-entry-form.component';

<app-journal-entry-form></app-journal-entry-form>
```

**Validation Rules:**
- Debits must equal Credits (within 0.01 for rounding)
- Minimum 2 lines required
- All lines must have an account selected
- All lines must have either debit or credit amount (not both)

---

### 5. Invoice Form Component
**Location:** `apps/pos-app/src/app/modules/credit-sales/components/invoice-form.component.ts`

**Features:**
- Customer selection with credit limit display
- Dynamic line items with product selection
- Automatic credit check when customer changes
- Real-time calculation of subtotal, discount, tax, and total
- Quantity, unit price, discount %, and tax % per line
- Credit warnings (soft warnings vs hard blocks)

**Usage:**
```typescript
import { InvoiceFormComponent } from './modules/credit-sales/components/invoice-form.component';

<app-invoice-form></app-invoice-form>
```

**Calculations:**
- Line Total = (Quantity × Unit Price) - Discount + Tax
- Discount = Line Total × Discount %
- Tax = (Line Total - Discount) × Tax %
- Invoice Total = Sum of all Line Totals

---

### 6. Aging Report Component
**Location:** `apps/pos-app/src/app/modules/credit-sales/components/aging-report.component.ts`

**Features:**
- AR aging analysis with 4 buckets (Current, 31-60, 61-90, Over 90)
- Summary cards showing totals and percentages per bucket
- Customer-level detail with status badges
- Risk analysis section (high-risk customers with over 90 days outstanding)
- Collection priority list (top 5 by total due)
- Export to PDF (placeholder)

**Usage:**
```typescript
import { AgingReportComponent } from './modules/credit-sales/components/aging-report.component';

<app-aging-report></app-aging-report>
```

**Status Badges:**
- **Good**: Current only
- **Watch**: 31-60 days outstanding
- **At Risk**: 61-90 days outstanding  
- **High Risk**: Over 90 days outstanding

---

### 7. Sync Status Component
**Location:** `apps/pos-app/src/app/shared/components/sync-status.component.ts`

**Features:**
- Fixed position indicator (bottom-right corner)
- Real-time online/offline status
- Pending operations count badge
- Expandable details panel
- Offline duration tracking
- Last sync timestamp
- Manual "Sync Now" button
- Error count display
- Visual indicators (spinning icon when syncing, wifi-off when offline)

**Usage:**
```typescript
import { SyncStatusComponent } from './shared/components/sync-status.component';

// Add to main app layout
<app-sync-status></app-sync-status>
```

**States:**
- **Online + Synced**: Green cloud check icon
- **Online + Pending**: Yellow cloud upload icon with badge
- **Syncing**: Blue spinning arrow
- **Offline**: Red wifi-off icon

---

## Integration Steps

### Step 1: Import Components into Routes

Update `apps/pos-app/src/app/app.routes.ts`:

```typescript
import { Routes } from '@angular/router';
import { DashboardComponent } from './modules/dashboard/components/dashboard.component';
import { ChartOfAccountsTreeComponent } from './modules/accounting/components/chart-of-accounts-tree.component';
import { TrialBalanceComponent } from './modules/accounting/components/trial-balance.component';
import { JournalEntryFormComponent } from './modules/accounting/components/journal-entry-form.component';
import { InvoiceFormComponent } from './modules/credit-sales/components/invoice-form.component';
import { AgingReportComponent } from './modules/credit-sales/components/aging-report.component';

export const routes: Routes = [
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  { path: 'dashboard', component: DashboardComponent },
  { 
    path: 'accounting', 
    children: [
      { path: 'coa', component: ChartOfAccountsTreeComponent },
      { path: 'trial-balance', component: TrialBalanceComponent },
      { path: 'journal-entry', component: JournalEntryFormComponent }
    ]
  },
  {
    path: 'sales',
    children: [
      { path: 'invoices/new', component: InvoiceFormComponent },
      { path: 'aging-report', component: AgingReportComponent }
    ]
  }
];
```

### Step 2: Add Sync Status to App Layout

Update `apps/pos-app/src/app/app.ts`:

```typescript
import { Component } from '@angular/core';
import { RouterModule } from '@angular/router';
import { SyncStatusComponent } from './shared/components/sync-status.component';

@Component({
  standalone: true,
  imports: [RouterModule, SyncStatusComponent],
  selector: 'app-root',
  template: `
    <div class="app-container">
      <nav class="navbar">
        <!-- Your navigation here -->
      </nav>
      <main class="content">
        <router-outlet></router-outlet>
      </main>
      <app-sync-status></app-sync-status>
    </div>
  `
})
export class AppComponent {}
```

### Step 3: Add Bootstrap Icons

Ensure Bootstrap Icons are included in `apps/pos-app/src/index.html`:

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.0/font/bootstrap-icons.css">
```

### Step 4: Fix Angular Inject Function

All components use a placeholder `inject()` function. Replace with Angular's actual inject:

```typescript
// Remove this at the bottom of each component file:
function inject(service: any) {
  return new service();
}

// Replace with proper Angular inject at the top:
import { inject } from '@angular/core';

// Then use it like this:
private journalService = inject(JournalEntryService);
```

### Step 5: Add FormsModule for Two-Way Binding

The Chart of Accounts Tree uses `[(ngModel)]`. Add FormsModule:

```typescript
import { FormsModule } from '@angular/forms';

@Component({
  imports: [CommonModule, FormsModule],
  // ...
})
```

## Styling Notes

All components use:
- **Bootstrap 5** utility classes for layout
- **Bootstrap Icons** for icons
- **Custom CSS** for component-specific styling
- **Responsive design** with Bootstrap grid system

## Next Steps

1. **Navigation Menu**: Create a sidebar/navbar component with links to all views
2. **Authentication**: Add auth guard and inject real tenant ID from UserContext
3. **Modals**: Convert forms to modals for better UX (using Bootstrap Modal or Angular Material Dialog)
4. **Charts**: Add Chart.js or D3.js for visual financial dashboards
5. **Export Functions**: Implement PDF and Excel export using libraries like jsPDF and ExcelJS
6. **Real-time Updates**: Add RxJS subscriptions to IndexedDB changes for live updates

## Component Dependencies

```
Dashboard
├── JournalEntryService (trial balance data)
├── AccountsReceivableService (AR data)
└── IndexedDB (direct queries)

Chart of Accounts Tree
└── ChartOfAccountsService

Trial Balance
└── JournalEntryService

Journal Entry Form
├── JournalEntryService
└── ChartOfAccountsService

Invoice Form
├── AccountsReceivableService
└── IndexedDB (customers, products)

Aging Report
└── AccountsReceivableService

Sync Status
├── OfflineDetectionService
└── SyncQueueService
```

## Testing Checklist

- [ ] All components load without errors
- [ ] Date pickers work correctly
- [ ] Forms validate properly
- [ ] Calculations are accurate (invoice totals, journal entry balance)
- [ ] Signals update reactively
- [ ] Offline indicator shows correct status
- [ ] Components are responsive on mobile devices
- [ ] Icons and styles render correctly
