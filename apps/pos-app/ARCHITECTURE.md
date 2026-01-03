# Modern SaaS ERP Architecture - POS Application

**System Focus:** Inventory, Credit, and Financial Accounting  
**Core Technology:** Angular (Latest), IndexedDB, Service Workers  
**Last Updated:** January 2, 2026

---

## 1. Executive Summary

The objective is to build a robust **SaaS ERP** that addresses the two biggest pain points in cloud business software: **Financial Accuracy** and **Connectivity Dependency**. By utilizing an **Offline-First** approach, users can continue critical operations (sales, stock takes) in low-connectivity environments, with automated reconciliation once back online.

---

## 2. Functional Requirements: The "Financial Core"

### 2.1 Chart of Accounts (COA) & General Ledger

To ensure a standard professional grade, the system implements a **Double-Entry Bookkeeping** engine.

**COA Structure:**
| Category   | Range      | Report Type    | Normal Balance |
|------------|------------|----------------|----------------|
| Assets     | 1000–1999  | Balance Sheet  | Debit          |
| Liabilities| 2000–2999  | Balance Sheet  | Credit         |
| Equity     | 3000–3999  | Balance Sheet  | Credit         |
| Revenue    | 4000–4999  | Profit & Loss  | Credit         |
| Expenses   | 5000–5999  | Profit & Loss  | Debit          |

**Key Features:**
- **Automatic Trial Balance:** Every transaction triggers a balanced Debit/Credit entry
- **Real-time P&L:** Calculated using Accrual Basis - revenue recognized at invoice point
- **Hierarchical Structure:** Supports multi-level account categorization for detailed reporting

### 2.2 Inventory & Credit Management

**Inventory Features:**
- **Valuation Methods:** FIFO (First-In, First-Out) or Weighted Average
- **Automatic COGS:** System triggers journal entries on sales:
  - Debit: Cost of Goods Sold (Expense)
  - Credit: Inventory (Asset)
- **Real-time Stock Levels:** Multi-warehouse support with location tracking

**Credit Management:**
- **Credit Limit Validation:** Real-time checking during offline state using last synced balance
- **Aging Reports:** Automated receivables tracking (30/60/90 days)
- **Dunning Process:** Automated reminder system for overdue accounts

---

## 3. Technical Strategy: Offline-First & Data Cache

### 3.1 Data Residency Layer

Triple-layer data strategy:

```
┌─────────────────────────────────────────┐
│  Level 1: Memory (Angular Signals)     │  ← Immediate UI reactivity
├─────────────────────────────────────────┤
│  Level 2: IndexedDB (Dexie.js)         │  ← Persistent local storage (GB scale)
├─────────────────────────────────────────┤
│  Level 3: Cloud Database (PostgreSQL)   │  ← Source of Truth
└─────────────────────────────────────────┘
```

### 3.2 Caching Strategies by Data Type

#### A. Static & Reference Data (Cache-First)
- **What:** Chart of Accounts, Tax Rates, Currency definitions
- **Strategy:** Load once, store in IndexedDB, update only on version change
- **TTL:** Until manual refresh or version mismatch detected

#### B. Transactional Data (Network-First / Write-Behind)
- **What:** Invoices, Inventory Adjustments, Journal Entries
- **Strategy:**
  1. User saves transaction
  2. Write immediately to IndexedDB (Optimistic UI)
  3. Add operation to Sync Queue
  4. Background process pushes to server when online

### 3.3 Synchronization & Conflict Resolution

**The Sync Queue Architecture:**
```typescript
interface SyncOperation {
  id: string;
  type: 'INSERT' | 'UPDATE' | 'DELETE';
  entity: 'journal-entry' | 'invoice' | 'stock-adjustment';
  data: any;
  timestamp: number;
  version: number;
  tenantId: string;
  retryCount: number;
  status: 'pending' | 'syncing' | 'success' | 'conflict';
}
```

**Conflict Resolution Rules:**

1. **Financial Transactions (Server Wins):**
   - If a period is closed server-side, reject local changes
   - Alert user to "Re-reconcile" with current data

2. **Inventory (Cumulative):**
   - Stock counts: Last-Write-Wins
   - Sales/Adjustments: Additive approach to prevent overselling
   - Server validates final stock levels

3. **Vector Clocks:**
   - Each record has a version number
   - Detects concurrent modifications
   - Triggers manual conflict resolution UI when needed

---

## 4. Module Architecture (Domain-Driven Design)

```
apps/pos-app/src/app/
├── modules/
│   ├── core/                    # Multi-tenancy, Auth, Global Settings
│   │   ├── services/
│   │   │   ├── tenant.service.ts
│   │   │   ├── auth.service.ts
│   │   │   └── offline-detection.service.ts
│   │   ├── guards/
│   │   └── interceptors/
│   │
│   ├── accounting/              # Financial Core (General Ledger)
│   │   ├── models/
│   │   │   ├── chart-of-accounts.model.ts
│   │   │   ├── journal-entry.model.ts
│   │   │   └── trial-balance.model.ts
│   │   ├── services/
│   │   │   ├── coa.service.ts
│   │   │   ├── journal.service.ts
│   │   │   ├── trial-balance.service.ts
│   │   │   └── financial-reports.service.ts
│   │   ├── components/
│   │   └── pages/
│   │
│   ├── inventory/               # Stock Management
│   │   ├── models/
│   │   │   ├── product.model.ts
│   │   │   ├── stock-movement.model.ts
│   │   │   └── valuation.model.ts
│   │   ├── services/
│   │   │   ├── inventory.service.ts
│   │   │   ├── valuation.service.ts (FIFO/WAC)
│   │   │   └── warehouse.service.ts
│   │   └── components/
│   │
│   ├── credit-sales/            # Accounts Receivable
│   │   ├── models/
│   │   │   ├── invoice.model.ts
│   │   │   ├── credit-limit.model.ts
│   │   │   └── aging-report.model.ts
│   │   ├── services/
│   │   │   ├── ar.service.ts
│   │   │   ├── credit-check.service.ts
│   │   │   └── dunning.service.ts
│   │   └── components/
│   │
│   └── year-end/                # Period Closing
│       ├── services/
│       │   ├── closing.service.ts
│       │   └── validation.service.ts
│       └── components/
│
├── shared/                      # Offline Infrastructure
│   ├── database/
│   │   ├── erp-database.ts      # Dexie.js configuration
│   │   └── schema.ts
│   ├── services/
│   │   ├── sync-queue.service.ts
│   │   ├── conflict-resolver.service.ts
│   │   └── encryption.service.ts
│   └── models/
│       └── sync-operation.model.ts
│
└── app.config.ts                # PWA & Service Worker config
```

---

## 5. Financial Year Closing (Automation)

**One-Click Close Philosophy:**

### Step 1: Pre-Close Validation
```typescript
- Check for unposted transactions
- Verify trial balance (Debits = Credits)
- Ensure all inventory is valued
- Confirm no pending sync operations
```

### Step 2: Automated Closing Entries
```typescript
1. Net all Revenue accounts → Closing Account (3999)
2. Net all Expense accounts → Closing Account (3999)
3. Calculate Net Profit/Loss
4. Transfer balance to Retained Earnings (3900)
```

### Step 3: Period Locking
- Mark financial year as "Closed" in database
- Set all related records to Read-Only
- Sync lock status across all tenant devices
- Generate archival reports (PDF snapshots)

---

## 6. Technology Stack Details

| Component | Technology | Purpose |
|-----------|------------|---------|
| **Frontend Framework** | Angular 18+ | Modern reactive UI with Signals |
| **State Management** | Angular Signals + NgRx | Local UI state + Complex financial state |
| **Local Database** | IndexedDB (Dexie.js) | Structured offline storage (multi-GB) |
| **Offline Support** | Service Workers (@angular/pwa) | App shell caching, background sync |
| **Data Grid** | AG-Grid Enterprise | High-performance ledger tables |
| **Charts** | Highcharts | Financial trends visualization |
| **Security** | Web Crypto API | Local data encryption |
| **Build Tool** | Nx Monorepo | Module organization, build optimization |

---

## 7. Security & Multi-Tenancy

### Row-Level Security (RLS)
- Every database query filtered by `tenantId`
- API gateway validates tenant context
- No cross-tenant data leakage

### Local Data Encryption
```typescript
- Sensitive fields (e.g., credit limits, balances) encrypted in IndexedDB
- Uses Web Crypto API with tenant-specific keys
- Keys never stored locally (derived from session token)
```

### Role-Based Access Control (RBAC)
- Permissions stored in Core module
- Synced at login, cached locally
- Financial operations validate roles before execution

---

## 8. Development Phases

| Phase | Focus | Deliverables | Duration |
|-------|-------|--------------|----------|
| **Phase 1** | Core Accounting | COA, Journal Entries, Trial Balance, P&L | 3-4 weeks |
| **Phase 2** | Offline Engine | IndexedDB, Sync Queue, Service Worker | 2-3 weeks |
| **Phase 3** | ERP Modules | Inventory (FIFO/WAC), Credit/Sales, Aging | 4-5 weeks |
| **Phase 4** | SaaS & Security | Multi-tenancy, RBAC, Year-End Closing | 2-3 weeks |
| **Phase 5** | Testing & Optimization | E2E tests, Performance tuning, UAT | 2-3 weeks |

---

## 9. Key Architectural Decisions

### Decision 1: Offline Credit Limit Validation
**Problem:** Should we allow sales if offline credit limit is unknown?  
**Decision:** ✅ Allow with "Pending Approval" flag  
**Rationale:** Maintains business continuity; server validates on sync

### Decision 2: Sync Frequency
**Problem:** Sync on every change or interval-based?  
**Decision:** ✅ Hybrid approach  
- Critical: Immediate (financial transactions)  
- Bulk data: Every 5 minutes or manual trigger  
**Rationale:** Balances data freshness with battery/bandwidth

### Decision 3: COGS Calculation Method
**Problem:** FIFO vs Weighted Average?  
**Decision:** ✅ Support both, tenant-configurable  
**Rationale:** Different industries have different requirements

---

## 10. Performance Targets

- **App Load Time:** < 2 seconds (PWA cached)
- **Transaction Save:** < 100ms (local write)
- **Trial Balance Calculation:** < 500ms (for 10,000 entries)
- **Sync Queue Processing:** 100 operations/second
- **Offline Capability:** Full functionality for 30 days without sync

---

## 11. Next Steps

1. ✅ Review and approve architecture
2. ⏳ Set up development environment
3. ⏳ Install dependencies (Dexie.js, AG-Grid, etc.)
4. ⏳ Implement Phase 1: Core Accounting Models
5. ⏳ Build IndexedDB schema and sync infrastructure

---

## Appendix A: Sample COA Structure

```json
{
  "1000": { "name": "Assets", "type": "header" },
  "1100": { "name": "Current Assets", "type": "header", "parent": "1000" },
  "1110": { "name": "Cash and Cash Equivalents", "type": "header", "parent": "1100" },
  "1111": { "name": "Petty Cash", "type": "account", "parent": "1110", "balance": "debit" },
  "1112": { "name": "Bank - Operating Account", "type": "account", "parent": "1110", "balance": "debit" },
  "1200": { "name": "Accounts Receivable", "type": "header", "parent": "1100" },
  "1201": { "name": "Trade Debtors", "type": "account", "parent": "1200", "balance": "debit" },
  "1300": { "name": "Inventory", "type": "header", "parent": "1100" },
  "1301": { "name": "Finished Goods", "type": "account", "parent": "1300", "balance": "debit" }
}
```

---

**Document Version:** 1.0  
**Prepared By:** Development Team  
**Date:** January 2, 2026
