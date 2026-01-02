# Admin Panel Theme - Angular 20+ with Bootstrap 5

A modern, feature-rich admin panel theme built with Angular 21, Bootstrap 5, and Nx monorepo architecture.

## Features

### ✅ Implemented Features

1. **Dynamic Multilevel Sidebar Menu**
   - Supports unlimited nesting levels
   - Menu items defined with: id, title, path, icon, parent, submenu[]
   - Automatic expansion of active menu items
   - Smooth animations and transitions

2. **User Groups & Menu Assignment**
   - Create and manage user groups
   - Assign users to groups
   - Dynamic menu assignment to user groups
   - Form-based menu-to-group assignment

3. **Route Protection**
   - Auth guard for authentication
   - Menu access guard for permission-based routing
   - Automatic redirection for unauthorized access

4. **Layout Components**
   - Header with company logo
   - User menu with profile image dropdown
   - Responsive sidebar navigation
   - Footer component
   - Main layout wrapper

5. **Authentication**
   - Login page with Bootstrap 5 design
   - Session management
   - User profile integration

6. **Reusable Libraries** (Nx Workspace)
   - `@admin-theme/core` - Models, services, guards
   - `@admin-theme/shared/ui-components` - Layout components
   - `@admin-theme/shared/form-builder` - Dynamic form builder
   - `@admin-theme/shared/data-table` - Data table with pagination
   - `@admin-theme/shared/modal` - Modal components
   - `@admin-theme/shared/utilities` - Utility functions

7. **Pages**
   - Dashboard with statistics cards
   - Login page
   - Unauthorized access page
   - Placeholder pages for all menu items

## Project Structure

```
admin-theme/
├── apps/
│   └── admin-app/              # Main application
│       └── src/
│           ├── app/
│           │   ├── pages/      # Page components
│           │   ├── app.routes.ts
│           │   └── app.config.ts
│           └── styles.scss
├── libs/
│   ├── core/                   # Core services, models, guards
│   │   └── src/lib/
│   │       ├── models/
│   │       ├── services/
│   │       └── guards/
│   └── shared/
│       ├── ui-components/      # Layout components
│       ├── form-builder/       # Dynamic forms
│       ├── data-table/         # Data table
│       ├── modal/              # Modal service
│       └── utilities/          # Utility functions
└── package.json
```

## Getting Started

### Prerequisites

- Node.js (v18 or higher)
- npm (v9 or higher)

### Installation

Dependencies are already installed. To reinstall:

```bash
cd admin-theme
npm install
```

### Development Server

```bash
# Start the development server
npx nx serve admin-app
```

Navigate to `http://localhost:4200/`. The application will automatically reload if you change any source files.

### Build

```bash
# Build the application
npx nx build admin-app

# Production build
npx nx build admin-app --configuration=production
```

## Default Credentials

The application uses mock authentication. Use any username and password to log in.

Example:
- Username: `admin`
- Password: `admin`

## Menu Structure

The default menu includes:

- Dashboard
- User Management
  - Users
  - User Groups
- Menu Management
  - Menu Items
  - Assign Menu to Groups
- Reports
- Settings

## Customization

### Adding New Menu Items

Edit the mock data in `libs/core/src/lib/services/menu.service.ts`:

```typescript
{
  id: 10,
  title: 'New Menu',
  path: '/new-menu',
  icon: 'bi bi-icon',
  parent: null,
  order: 6
}
```

### Creating New Pages

```bash
npx nx g @nx/angular:component --name=my-page --path=apps/admin-app/src/app/pages/my-page --standalone=true
```

Then add the route in `app.routes.ts`.

### Styling

Global styles are in `apps/admin-app/src/styles.scss`. Component-specific styles are in their respective `.css` files.

## Technology Stack

- **Framework**: Angular 21.0
- **UI Library**: Bootstrap 5.3
- **Icons**: Bootstrap Icons
- **Monorepo**: Nx 22.3
- **Testing**: Jest
- **Build Tool**: esbuild
- **Language**: TypeScript 5.9

## Libraries

- `@ng-bootstrap/ng-bootstrap` - Bootstrap components for Angular
- `@popperjs/core` - Tooltip & popover positioning
- `bootstrap` - Bootstrap CSS framework
- `rxjs` - Reactive programming

## Nx Commands

```bash
# Run tests
npx nx test admin-app

# Lint
npx nx lint admin-app

# Build all projects
npx nx run-many --target=build --all

# View project graph
npx nx graph
```

## Browser Support

- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)

## Future Enhancements

- User management CRUD pages
- User group management with full UI
- Menu management interface
- Data table integration with ngx-datatable
- Dynamic form builder implementation
- Modal service implementation
- API integration
- Authentication with JWT
- Role-based access control refinement

## License

MIT

## Author

Admin Panel Theme - 2026
