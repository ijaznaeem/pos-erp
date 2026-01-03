# POS-App: Modern Offline-First SaaS ERP System

## Overview

This is a comprehensive, offline-first SaaS ERP application built with Angular 18+, focusing on:
- **Inventory Management** with FIFO/Weighted Average costing
- **Accounts Receivable** with credit management
- **Double-Entry Bookkeeping** with automated journal entries
- **Financial Reporting** (Trial Balance, P&L, Balance Sheet)
- **Year-End Closing** automation
- **Offline-First Architecture** with conflict resolution

---

## 🏗️ Architecture

### Module Structure

```
pos-app/
├── modules/
│   ├── core/               # Multi-tenancy, Auth, Offline Detection
│   ├── accounting/         # Chart of Accounts, Journal Entries, Trial Balance
│   ├── inventory/          # Stock Management, FIFO/WAC Valuation, COGS
│   ├── credit-sales/       # Invoicing, AR, Aging Reports, Credit Checks
│   └── year-end/           # Automated Period Closing
│
└── shared/
    ├── database/           # IndexedDB (Dexie.js) Schema
    ├── services/           # Sync Queue, Conflict Resolution
    └── models/             # Shared data models
```

---

## 📊 Financial System

### Chart of Accounts (COA)

Standard hierarchical structure with 5 main categories:

| Category    | Range      | Normal Balance | Statement      |
|-------------|------------|----------------|----------------|
| Assets      | 1000-1999  | Debit          | Balance Sheet  |
| Liabilities | 2000-2999  | Credit         | Balance Sheet  |
| Equity      | 3000-3999  | Credit         | Balance Sheet  |
| Revenue     | 4000-4999  | Credit         | Profit & Loss  |
| Expenses    | 5000-5999  | Debit          | Profit & Loss  |

**Special Accounts:**
- `1301` - Finished Goods Inventory
- `3900` - Retained Earnings
- `3999` - Income Summary (closing)
- `5100` - Cost of Goods Sold (COGS)

### Double-Entry Bookkeeping

Every transaction creates balanced journal entries:
- **Debits = Credits** (enforced by validation)
- Automatic journal entries for inventory movements
- Trial Balance always balanced
- Real-time P&L using accrual basis

---

## 📦 Inventory Management

### Valuation Methods

#### FIFO (First-In, First-Out)
- Tracks cost layers by purchase date
- Oldest costs consumed first
- Ideal for perishable goods

#### Weighted Average Cost
- Calculates average cost across all units
- Simpler, smoother cost recognition
- Good for commodities

### Automatic COGS

When an item is sold:
```
Dr. Cost of Goods Sold (5100)    $100
  Cr. Inventory (1301)                 $100
```

---

## 💳 Credit Sales & AR

### Features
- Credit limit validation (online & offline)
- Aging reports (0-30, 31-60, 61-90, 90+ days)
- Automatic AR journal entries
- Customer statements
- Dunning process support

### Credit Check Flow
1. Check customer status (active, not blocked)
2. Verify current balance + new sale ≤ credit limit
3. Flag overdue invoices as warnings
4. Allow override with approval (configurable)

---

## 💾 Offline-First Architecture

### Data Flow

```
User Action → IndexedDB (Immediate) → Sync Queue → Server (When Online)
```

### Sync Queue

Operations are queued with:
- **Priority** (1-10, higher = more urgent)
- **Retry logic** (exponential backoff)
- **Conflict detection** (version numbers)
- **Status tracking** (pending, syncing, success, failed, conflict)

### Conflict Resolution Strategies

| Strategy     | Use Case                        | Description                    |
|--------------|---------------------------------|--------------------------------|
| Server Wins  | Period closings, locked periods | Server version always prevails |
| Client Wins  | User overrides                  | Local changes take precedence  |
| Merge        | Inventory adjustments           | Additive/cumulative changes    |
| Manual       | Complex conflicts               | User must resolve              |

---

## 🗃️ IndexedDB Schema

### Core Tables
- `tenants` - Multi-tenant isolation
- `chartOfAccounts` - Financial account structure
- `journalEntries` - All financial transactions
- `products` - Inventory master data
- `stockMovements` - Inventory transactions
- `stockLevels` - Current quantities by warehouse
- `fifoLayers` - FIFO costing layers
- `customers` - Customer master data
- `invoices` - Sales invoices
- `payments` - AR payments
- `syncQueue` - Operations waiting to sync
- `syncConflicts` - Detected conflicts

### Indexes
Optimized for:
- Tenant isolation (`tenantId`)
- Period queries (`fiscalPeriod`, `fiscalYear`)
- SKU/account number lookups
- Status filters

---

## 📈 Financial Reports

### Trial Balance
Real-time summary of all account balances:
- Opening Balance
- Period Debits/Credits
- Closing Balance
- **Always balanced** (enforced)

### Profit & Loss Statement
```
Revenue                          $10,000
  - Cost of Goods Sold            (4,000)
────────────────────────────────────────
Gross Profit                      $6,000
  - Operating Expenses            (3,000)
────────────────────────────────────────
Net Income                        $3,000
```

### Balance Sheet
```
ASSETS
  Current Assets
    Cash                          $5,000
    Accounts Receivable           $2,000
    Inventory                     $3,000
                                 ───────
Total Assets                     $10,000

LIABILITIES
  Current Liabilities
    Accounts Payable              $1,500
                                 ───────
Total Liabilities                 $1,500

EQUITY
  Retained Earnings               $8,500
                                 ───────
Total Equity                      $8,500

Total Liabilities + Equity       $10,000
```

---

## 🔒 Year-End Closing

### Automated Process

**Step 1: Validation**
- ✅ All journal entries posted
- ✅ Trial balance balanced
- ✅ No pending sync operations

**Step 2: Close Revenue Accounts**
```
Dr. Sales Revenue (4100)         $10,000
  Cr. Income Summary (3999)              $10,000
```

**Step 3: Close Expense Accounts**
```
Dr. Income Summary (3999)         $7,000
  Cr. COGS (5100)                         $4,000
  Cr. Operating Expenses (5200)           $3,000
```

**Step 4: Transfer to Retained Earnings**
```
Dr. Income Summary (3999)         $3,000
  Cr. Retained Earnings (3900)            $3,000
```

**Step 5: Lock Period**
- Mark all entries as `isLocked: true`
- Prevent further modifications
- Sync lock status across devices

---

## 🚀 Getting Started

### Prerequisites
```bash
- Node.js 20+
- Angular CLI 21+
- Nx CLI 22+
```

### Installation

1. **Install dependencies:**
```bash
npm install
```

2. **Initialize database:**
The IndexedDB will be automatically created on first app load.

3. **Serve the application:**
```bash
npx nx serve pos-app
```

---

## 🧪 Testing

### Unit Tests
```bash
npx nx test pos-app
```

### E2E Tests
```bash
npx nx e2e pos-app-e2e
```

---

## 📝 Usage Examples

### 1. Initialize Chart of Accounts
```typescript
const coaService = inject(ChartOfAccountsService);
await coaService.initializeStandardCOA(tenantId, userId);
```

### 2. Create a Sale Invoice
```typescript
const arService = inject(AccountsReceivableService);

const invoice = await arService.createInvoice({
  tenantId: 'tenant-123',
  customerId: 'customer-456',
  invoiceDate: new Date(),
  lines: [
    {
      productId: 'product-789',
      quantity: 10,
      unitPrice: 50.00,
      taxPercent: 10,
      warehouseId: 'warehouse-1'
    }
  ]
});
```

This will automatically:
- ✅ Check credit limit
- ✅ Create invoice record
- ✅ Generate AR journal entry
- ✅ Calculate and post COGS
- ✅ Update inventory levels
- ✅ Add to sync queue

### 3. Execute Year-End Close
```typescript
const yearEndService = inject(YearEndClosingService);

const result = await yearEndService.executeYearEndClose(tenantId, 2026);

console.log(`Net Income: $${result.netIncome}`);
console.log(`Journal Entries: ${result.journalEntries.join(', ')}`);
```

---

## 🔐 Security Features

### Multi-Tenancy
- Every record tagged with `tenantId`
- Database queries automatically filtered
- No cross-tenant data leakage

### Row-Level Security (RLS)
- Implemented at API gateway level
- Tenant context validated on every request
- JWT tokens contain tenant information

### Local Data Encryption
- Sensitive fields encrypted in IndexedDB
- Uses Web Crypto API
- Keys derived from session tokens

---

## 🌐 Offline Features

### What Works Offline?
- ✅ View all cached data
- ✅ Create invoices
- ✅ Adjust inventory
- ✅ Record journal entries
- ✅ Generate reports (from local data)
- ✅ Credit checks (using last synced balance)

### Auto-Sync Triggers
- Coming back online (immediate)
- Every 30 seconds (when online)
- Manual trigger
- Before critical operations

### Status Indicators
- 🟢 **Online & Synced** - All good
- 🟡 **Online & Syncing** - Working...
- 🟠 **Offline** - Changes will sync later
- 🔴 **Conflict** - Manual resolution needed

---

## 📚 Key Services

### ChartOfAccountsService
Manages COA structure, account creation, and hierarchy.

### JournalEntryService
Double-entry bookkeeping engine, trial balance generation.

### InventoryValuationService
FIFO/WAC costing, COGS calculation, stock movements.

### AccountsReceivableService
Invoicing, credit checks, aging reports, AR management.

### YearEndClosingService
Automated year-end closing, period locking, retained earnings.

### SyncQueueService
Offline sync management, conflict detection, retry logic.

### OfflineDetectionService
Network monitoring, connectivity testing, status tracking.

---

## 🔧 Configuration

### Tenant Settings
Configure per tenant:
- Base currency
- Fiscal year dates
- Inventory valuation method (FIFO vs WAC)
- Accounting method (accrual vs cash)
- Credit limit policies

### Sync Settings
- Sync interval (default: 30 seconds)
- Max batch size (default: 50 operations)
- Max retries (default: 3)
- Backoff strategy (exponential)

---

## 📖 API Documentation

See [ARCHITECTURE.md](./ARCHITECTURE.md) for detailed technical documentation.

---

## 🤝 Contributing

This is a monorepo project. Follow these guidelines:
- Keep services focused and single-purpose
- Write unit tests for business logic
- Use TypeScript strict mode
- Follow Angular style guide
- Document complex algorithms

---

## 📄 License

MIT License - See LICENSE file for details

---

## 🙏 Acknowledgments

Built with:
- **Angular 21** - Modern web framework
- **Nx** - Monorepo tooling
- **Dexie.js** - IndexedDB wrapper
- **RxJS** - Reactive programming
- **TypeScript** - Type safety

---

## 🐛 Known Limitations

1. **Browser Storage**: IndexedDB limited by browser (~50% of available disk)
2. **Conflict Resolution**: Manual conflicts require user intervention
3. **Offline Duration**: Recommend syncing within 7 days
4. **Concurrent Editing**: Last-write-wins for most operations

---

## 🔮 Future Enhancements

- [ ] Service Worker for true PWA
- [ ] Background Sync API integration
- [ ] Multi-currency support
- [ ] Advanced financial dimensions
- [ ] Machine learning for fraud detection
- [ ] Real-time collaboration
- [ ] Mobile apps (iOS/Android)

---

## 📞 Support

For questions or issues:
- Check [ARCHITECTURE.md](./ARCHITECTURE.md)
- Review inline code documentation
- Open an issue on GitHub

---

**Built with ❤️ for modern accounting professionals**
