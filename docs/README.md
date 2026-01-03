# ERP System Documentation

Welcome to the comprehensive documentation for the POS/ERP System built with Angular 19.

---

## Documentation Index

### 📋 Planning & Management
- **[Development Roadmap](./DEVELOPMENT_ROADMAP.md)** - Complete project roadmap with phases, features, and timelines
- **[Completed Phases](./COMPLETED_PHASES.md)** - Detailed documentation of all implemented features

### 🏗️ Architecture & Design
- **[Architecture Documentation](./ARCHITECTURE.md)** - System architecture, data flow, and technical design

### 📚 Additional Documentation
- **[API Documentation](./API.md)** _(Coming Soon)_ - Backend API endpoints and integration
- **[User Guide](./USER_GUIDE.md)** _(Coming Soon)_ - End-user documentation
- **[Developer Guide](./DEVELOPER_GUIDE.md)** _(Coming Soon)_ - Setup and development guidelines

---

## Quick Start

### Prerequisites
- Node.js 20.x or higher
- npm or yarn
- Modern web browser (Chrome, Firefox, Edge, Safari)

### Installation
```bash
# Clone the repository
git clone <repository-url>

# Install dependencies
npm install

# Start development server
npx nx serve pos-app

# Build for production
npx nx build pos-app --configuration=production
```

### Access
- **Development**: http://localhost:4200
- **Default Login**: (No auth currently - direct access)

---

## Project Structure

```
admin-theme/
├── apps/
│   └── pos-app/                    # Main POS/ERP application
│       ├── src/
│       │   ├── app/
│       │   │   ├── modules/       # Feature modules
│       │   │   │   ├── accounting/    # Financial accounting
│       │   │   │   ├── credit-sales/  # AR & invoicing
│       │   │   │   ├── core/          # Core services
│       │   │   │   └── dashboard/     # Dashboard
│       │   │   ├── shared/        # Shared functionality
│       │   │   │   ├── components/    # Shared components
│       │   │   │   ├── database/      # IndexedDB setup
│       │   │   │   ├── models/        # Common models
│       │   │   │   └── services/      # Common services
│       │   │   └── pages/         # Route pages
│       │   └── styles.scss        # Global styles
│       └── project.json           # Project configuration
├── libs/                          # Shared libraries
│   ├── core/                      # Core library
│   └── shared/                    # Shared UI components
│       ├── data-table/
│       ├── form-builder/
│       ├── modal/
│       ├── print/
│       ├── ui-components/
│       └── utilities/
├── docs/                          # Documentation (this folder)
├── nx.json                        # Nx configuration
├── package.json                   # Dependencies
└── tsconfig.base.json            # TypeScript config
```

---

## Key Features

### ✅ Implemented
- **Double-Entry Bookkeeping** - Complete accounting system
- **Chart of Accounts** - Hierarchical COA with tree view
- **Journal Entries** - Manual and automatic entries
- **Accounts Receivable** - Credit sales and payment tracking
- **Aging Reports** - 30/60/90 day aging analysis
- **Offline-First** - Works completely offline with sync queue
- **Multi-Tenancy** - Support for multiple companies
- **Financial Dashboard** - Real-time KPIs and metrics

### 🚧 In Progress
- **Inventory Management** - Stock tracking and valuation
- **FIFO Costing** - Inventory valuation method

### 📋 Planned
- **Purchase Orders** - Procurement management
- **Point of Sale** - Cash sales interface
- **Financial Reports** - Balance sheet, P&L, cash flow
- **Multi-Currency** - Foreign currency support
- **Backend API** - Server synchronization

---

## Technology Highlights

### Frontend
- **Angular 19** - Latest Angular with standalone components
- **TypeScript 5.7** - Type-safe development
- **Bootstrap 5.3** - Responsive UI framework
- **Angular Signals** - Modern reactive state management
- **Nx Monorepo** - Efficient build system

### Database
- **IndexedDB** - Client-side NoSQL database
- **Dexie.js** - Type-safe IndexedDB wrapper
- **Offline Support** - Full functionality without network

### Architecture
- **Offline-First** - Network-independent operation
- **Multi-Tenant** - Multiple companies in one database
- **Signal-Based** - Reactive programming with signals
- **Modular** - Feature-based architecture

---

## Key Concepts

### Double-Entry Bookkeeping
Every financial transaction creates a journal entry with:
- At least two lines (one debit, one credit)
- Debits must equal credits (balanced entry)
- Automatic posting to chart of accounts
- Immutable once posted

### Offline-First Architecture
- All operations work offline
- Changes queued for synchronization
- Automatic conflict resolution
- Retry mechanism with exponential backoff

### Multi-Tenancy
- Single application serves multiple companies
- Tenant ID in every record
- Secure data isolation
- Easy tenant switching

---

## Development Guidelines

### Code Standards
- TypeScript strict mode
- ESLint for code quality
- Consistent naming conventions
- Comprehensive type definitions
- Signal-based state management

### Component Patterns
- Standalone components
- Signal-based reactivity
- Reactive forms for input
- Template control flow (@if, @for)
- Lazy loading for performance

### Service Patterns
- Injectable with providedIn: 'root'
- Async/await for async operations
- Error handling and logging
- Transaction support
- Clear method naming

---

## Testing

### Current Status
- Build: ✅ Passing
- Linting: ✅ Passing
- Unit Tests: ⏳ Pending
- E2E Tests: ⏳ Pending

### Test Commands
```bash
# Run unit tests
npx nx test pos-app

# Run linting
npx nx lint pos-app

# Run E2E tests
npx nx e2e pos-app-e2e
```

---

## Contributing

### Workflow
1. Create feature branch
2. Implement changes
3. Write tests
4. Run linting
5. Submit pull request
6. Code review
7. Merge to main

### Commit Message Format
```
<type>(<scope>): <subject>

<body>

<footer>
```

Types: feat, fix, docs, style, refactor, test, chore

---

## Support & Resources

### Documentation
- [Angular Documentation](https://angular.dev)
- [Nx Documentation](https://nx.dev)
- [Bootstrap Documentation](https://getbootstrap.com)
- [Dexie.js Documentation](https://dexie.org)

### Internal Documentation
- Development Roadmap - See DEVELOPMENT_ROADMAP.md
- Architecture Guide - See ARCHITECTURE.md
- Completed Features - See COMPLETED_PHASES.md

---

## Version History

### v1.0.0 (Current - January 2026)
- Initial release
- Core accounting module
- Credit sales module
- Offline-first architecture
- Dashboard and reporting

### Upcoming v1.1.0
- Complete inventory management
- Purchase order module
- Enhanced reporting
- API backend (Phase 1)

---

## License

[To be determined]

---

## Contact

**Project Lead**: [Your Name]
**Email**: [Your Email]
**Repository**: [Repository URL]

---

**Last Updated**: January 3, 2026
**Documentation Version**: 1.0.0
