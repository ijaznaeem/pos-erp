# ERP System Architecture Documentation

## System Overview

The ERP system is built as a modern, offline-first, single-page application using Angular 19 with a focus on financial accounting, inventory management, and credit sales management.

---

## Architecture Principles

### 1. Offline-First
- All data stored locally in IndexedDB
- Full CRUD operations work offline
- Sync queue for pending server operations
- Automatic conflict resolution

### 2. Multi-Tenancy
- Single database instance supports multiple tenants
- Tenant ID in all records
- Tenant-based data isolation
- Secure tenant switching

### 3. Double-Entry Accounting
- Every transaction creates balanced journal entries
- Debit always equals Credit
- Real-time balance updates
- Immutable posted entries

### 4. Signal-Based Reactivity
- Angular Signals for state management
- Computed signals for derived state
- Reactive UI updates
- Efficient change detection

### 5. Modular Design
- Feature-based modules
- Lazy loading for performance
- Shared libraries for common functionality
- Clear separation of concerns

---

## Technology Stack

### Frontend Framework
- **Angular 19**
  - Standalone components
  - Signal-based state management
  - Modern template syntax (@if, @for, @defer)
  - Reactive forms
  - Router with guards

### UI Framework
- **Bootstrap 5.3.8**
  - Responsive grid system
  - Pre-built components
  - Utility classes
  - Customizable themes

- **Bootstrap Icons 1.11.3**
  - 2000+ SVG icons
  - Consistent visual language

### Database
- **IndexedDB (via Dexie.js 4.0.11)**
  - Client-side NoSQL database
  - Transactional operations
  - Indexed queries
  - Type-safe wrapper

### Build System
- **Nx 20.2.2**
  - Monorepo management
  - Build caching
  - Affected commands
  - Code generation

### Development Tools
- **TypeScript 5.7.2** (strict mode)
- **ESLint** for code quality
- **Prettier** for formatting
- **Angular CLI** for scaffolding

---

## System Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                        Angular Application                       │
├─────────────────────────────────────────────────────────────────┤
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐          │
│  │    Pages     │  │  Components  │  │   Services   │          │
│  │              │  │              │  │              │          │
│  │ - Dashboard  │  │ - Tree View  │  │ - COA Svc    │          │
│  │ - Login      │  │ - Forms      │  │ - Journal    │          │
│  │ - Reports    │  │ - Tables     │  │ - AR Svc     │          │
│  └──────────────┘  └──────────────┘  └──────────────┘          │
│         │                  │                  │                  │
│         └──────────────────┴──────────────────┘                  │
│                           │                                      │
│                           ▼                                      │
│  ┌────────────────────────────────────────────────────┐         │
│  │              State Management Layer                 │         │
│  │          (Angular Signals + RxJS)                  │         │
│  └────────────────────────────────────────────────────┘         │
│                           │                                      │
│                           ▼                                      │
│  ┌────────────────────────────────────────────────────┐         │
│  │           Database Abstraction Layer                │         │
│  │              (ERP Database Service)                 │         │
│  └────────────────────────────────────────────────────┘         │
│                           │                                      │
└───────────────────────────┼──────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│                      IndexedDB (Dexie.js)                        │
├─────────────────────────────────────────────────────────────────┤
│  ┌───────────┐  ┌───────────┐  ┌───────────┐  ┌────────────┐  │
│  │    COA    │  │ Journals  │  │ Products  │  │ Customers  │  │
│  └───────────┘  └───────────┘  └───────────┘  └────────────┘  │
│  ┌───────────┐  ┌───────────┐  ┌───────────┐  ┌────────────┐  │
│  │  Invoices │  │ Payments  │  │   Stock   │  │ Sync Queue │  │
│  └───────────┘  └───────────┘  └───────────┘  └────────────┘  │
└─────────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│                     Sync Layer (Future)                          │
│                                                                  │
│  ┌──────────────┐         Network         ┌──────────────┐     │
│  │ Sync Queue   │ ◄───────────────────────► │ REST API     │     │
│  │ Service      │                          │ Backend      │     │
│  └──────────────┘                          └──────────────┘     │
│                                                                  │
│  - Conflict Resolution                                           │
│  - Retry Logic                                                   │
│  - Priority Queue                                                │
└─────────────────────────────────────────────────────────────────┘
```

---

## Module Architecture

### Core Modules

#### 1. Accounting Module
**Purpose**: Financial accounting and double-entry bookkeeping

**Components**:
- Chart of Accounts Tree
- Journal Entry Form
- Trial Balance Report

**Services**:
- ChartOfAccountsService
- JournalEntryService

**Models**:
- ChartOfAccount
- JournalEntry
- JournalEntryLine
- AccountType enums

**Key Features**:
- Hierarchical COA
- Balanced entries validation
- Automatic posting
- Balance calculations

#### 2. Credit Sales Module
**Purpose**: Accounts receivable and credit management

**Components**:
- Aging Report Component
- Invoice Form (planned)
- Payment Form (planned)

**Services**:
- AccountsReceivableService

**Models**:
- Customer
- Invoice
- Payment
- AgingReport

**Key Features**:
- Credit limit enforcement
- Invoice generation
- Payment allocation
- Aging analysis

#### 3. Inventory Module (In Progress)
**Purpose**: Stock management and valuation

**Models**:
- Product
- StockLevel
- StockMovement
- FIFOLayer

**Key Features**:
- Multi-location tracking
- FIFO costing
- Stock movements
- Reorder alerts

#### 4. Shared Module
**Purpose**: Common functionality and infrastructure

**Components**:
- Sync Status Indicator
- Layout Components

**Services**:
- OfflineDetectionService
- SyncQueueService
- Database Service

**Models**:
- SyncOperation
- SyncConflict

---

## Database Schema

### Entity Relationship Overview

```
┌─────────────────┐
│  ChartOfAccount │
│  (Self-referencing)
└────────┬────────┘
         │ 1:N
         │
         ▼
┌─────────────────┐
│ JournalEntry    │
└────────┬────────┘
         │ 1:N
         │
         ▼
┌─────────────────┐       ┌─────────────┐
│JournalEntryLine │──────►│ Product     │
└─────────────────┘  N:1  └─────────────┘
                                  │
                                  │ 1:N
                                  ▼
┌─────────────────┐       ┌─────────────┐
│  Customer       │       │ StockLevel  │
└────────┬────────┘       └─────────────┘
         │ 1:N                   │ 1:N
         │                       │
         ▼                       ▼
┌─────────────────┐       ┌─────────────┐
│    Invoice      │       │StockMovement│
└────────┬────────┘       └─────────────┘
         │ 1:N                   │ 1:1
         │                       │
         ▼                       ▼
┌─────────────────┐       ┌─────────────┐
│InvoiceLineItem  │       │ FIFOLayer   │
└─────────────────┘       └─────────────┘
         │
         │ N:N
         ▼
┌─────────────────┐
│    Payment      │
└────────┬────────┘
         │ 1:N
         │
         ▼
┌─────────────────┐
│PaymentAllocation│
└─────────────────┘
```

### Key Relationships

1. **Chart of Accounts**
   - Self-referencing (parent-child hierarchy)
   - Referenced by JournalEntryLine

2. **Journal Entries**
   - Has many JournalEntryLines
   - Created by various transactions (sales, payments, etc.)

3. **Products**
   - Has many StockLevels (one per location)
   - Has many StockMovements
   - Has many FIFOLayers

4. **Customers**
   - Has many Invoices
   - Has many Payments

5. **Invoices**
   - Has many InvoiceLineItems
   - Linked to JournalEntry (via reference)
   - Linked to Payments through PaymentAllocation

---

## Data Flow Patterns

### 1. Credit Sale Transaction Flow

```
User Input (Invoice Form)
         │
         ▼
┌──────────────────────┐
│ Validation           │
│ - Customer credit OK │
│ - Product available  │
│ - Prices valid       │
└──────────┬───────────┘
           │
           ▼
┌──────────────────────┐
│ Create Invoice       │
│ - Generate number    │
│ - Calculate totals   │
│ - Set due date       │
└──────────┬───────────┘
           │
           ▼
┌──────────────────────┐
│ Create Journal Entry │
│ Dr. AR               │
│    Cr. Revenue       │
│    Cr. Tax Payable   │
└──────────┬───────────┘
           │
           ▼
┌──────────────────────┐
│ Update Stock         │
│ - Reduce quantity    │
│ - Consume FIFO layers│
│ - Calculate COGS     │
└──────────┬───────────┘
           │
           ▼
┌──────────────────────┐
│ Add to Sync Queue    │
│ - Priority: HIGH     │
│ - Type: INSERT       │
└──────────┬───────────┘
           │
           ▼
┌──────────────────────┐
│ Return Invoice       │
│ - Invoice object     │
│ - Journal entry ref  │
└──────────────────────┘
```

### 2. Payment Recording Flow

```
User Input (Payment Form)
         │
         ▼
┌──────────────────────┐
│ Validation           │
│ - Amount > 0         │
│ - Customer exists    │
│ - Allocation valid   │
└──────────┬───────────┘
           │
           ▼
┌──────────────────────┐
│ Create Payment       │
│ - Generate numbers   │
│ - Record details     │
└──────────┬───────────┘
           │
           ▼
┌──────────────────────┐
│ Allocate to Invoices │
│ - Full/partial       │
│ - Update status      │
└──────────┬───────────┘
           │
           ▼
┌──────────────────────┐
│ Create Journal Entry │
│ Dr. Cash/Bank        │
│    Cr. AR            │
└──────────┬───────────┘
           │
           ▼
┌──────────────────────┐
│ Update Balances      │
│ - Customer balance   │
│ - AR account         │
└──────────┬───────────┘
           │
           ▼
┌──────────────────────┐
│ Add to Sync Queue    │
└──────────────────────┘
```

### 3. Sync Operation Flow

```
┌──────────────────────┐
│ Trigger Sync         │
│ - Auto (30s)         │
│ - Manual             │
│ - On reconnect       │
└──────────┬───────────┘
           │
           ▼
┌──────────────────────┐
│ Check Network        │
│ Is Online?           │
└──────────┬───────────┘
           │
           ├─No─► Queue for later
           │
           ▼ Yes
┌──────────────────────┐
│ Get Pending Ops      │
│ - By priority        │
│ - By dependencies    │
│ - Max 50 batch       │
└──────────┬───────────┘
           │
           ▼
┌──────────────────────┐
│ Send to Server       │
│ - Batch request      │
└──────────┬───────────┘
           │
           ├─Error─► Retry logic
           │
           ▼ Success
┌──────────────────────┐
│ Process Response     │
│ - Update versions    │
│ - Detect conflicts   │
└──────────┬───────────┘
           │
           ├─Conflict─► Conflict resolution
           │
           ▼ No conflict
┌──────────────────────┐
│ Mark as Synced       │
│ - Update status      │
│ - Record timestamp   │
└──────────────────────┘
```

---

## State Management

### Signal-Based Architecture

```typescript
// Service with signals
export class DataService {
  // Private writable signal
  private dataSignal = signal<Data[]>([]);
  
  // Public readonly signal
  public data = this.dataSignal.asReadonly();
  
  // Computed signal
  public filteredData = computed(() => {
    return this.data().filter(item => item.active);
  });
  
  // Update method
  async loadData() {
    const data = await this.fetchData();
    this.dataSignal.set(data);
  }
}

// Component consumption
export class MyComponent {
  private service = inject(DataService);
  
  // Direct signal access in template
  // Template: {{ service.data() }}
}
```

### Benefits
- Automatic change detection
- Efficient rendering
- Easy to test
- Type-safe
- Composable

---

## Security Considerations

### Current Implementation
- Client-side only (no server yet)
- Route guards for navigation
- Menu access control
- Tenant data isolation

### Future Enhancements
- JWT authentication
- Role-based access control (RBAC)
- Field-level security
- Audit logging
- Data encryption
- HTTPS only
- CSRF protection
- XSS prevention

---

## Performance Optimization

### Implemented
- Lazy loading routes
- Signal-based change detection
- Indexed database queries
- Component standalone architecture
- Tree-shakeable code

### Planned
- Virtual scrolling for large lists
- Pagination for reports
- Web Workers for heavy calculations
- Service Worker caching
- Bundle size optimization
- Compression

---

## Scalability Considerations

### Current Design
- Multi-tenant ready
- Modular architecture
- Lazy loading
- Efficient database queries

### Future Scaling
- Backend API with load balancing
- Database sharding by tenant
- CDN for static assets
- Caching layers
- Microservices architecture
- Event-driven processing

---

## Testing Strategy

### Unit Testing
- Services (business logic)
- Components (UI logic)
- Utilities and helpers
- Models and validators

### Integration Testing
- Database operations
- Service interactions
- Component communication
- Route guards

### E2E Testing
- Critical user flows
- Transaction processing
- Report generation
- Sync operations

### Performance Testing
- Load testing
- Stress testing
- Database query performance
- Bundle size monitoring

---

## Deployment Architecture (Future)

```
┌─────────────────────────────────────────────────────────┐
│                    CDN / Static Assets                   │
│                  (Angular SPA Build)                     │
└────────────────────────┬────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────┐
│                   Load Balancer                          │
└────────┬───────────────────────────────────┬────────────┘
         │                                   │
         ▼                                   ▼
┌──────────────────┐              ┌──────────────────┐
│  API Server 1    │              │  API Server 2    │
│  (Node.js/NestJS)│              │  (Node.js/NestJS)│
└────────┬─────────┘              └────────┬─────────┘
         │                                  │
         └──────────────┬───────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────────┐
│              Database Cluster                            │
│          (PostgreSQL with Replication)                   │
└─────────────────────────────────────────────────────────┘
```

---

## Development Workflow

### Local Development
1. `nx serve pos-app` - Start dev server
2. `nx build pos-app` - Build for production
3. `nx test pos-app` - Run tests
4. `nx lint pos-app` - Run linting

### CI/CD Pipeline (Future)
1. Code commit
2. Automated tests
3. Linting and formatting
4. Build
5. Deploy to staging
6. E2E tests
7. Deploy to production

---

## Error Handling Strategy

### Layers
1. **UI Layer**: User-friendly messages
2. **Service Layer**: Business logic validation
3. **Database Layer**: Transaction rollback
4. **Sync Layer**: Retry with backoff

### Error Types
- Validation errors
- Business rule violations
- Database errors
- Network errors
- Conflict errors

---

## Monitoring & Logging (Planned)

### Metrics to Track
- Page load time
- Transaction processing time
- Database query performance
- Error rates
- Sync success rates
- User engagement

### Logging Levels
- ERROR: Critical failures
- WARN: Potential issues
- INFO: Important events
- DEBUG: Detailed traces

---

**Document Version**: 1.0
**Last Updated**: January 3, 2026
**Next Review**: February 2026
