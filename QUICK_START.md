# Admin Panel Theme - Quick Start Guide

## 🚀 Application is Running!

**URL**: http://localhost:4201/

## 📝 Default Credentials

The application uses mock authentication. Use any username and password to login:
- Username: `admin`
- Password: `admin`

## ✅ Implemented Features

### 1. Dynamic Multilevel Sidebar Menu
- Location: `libs/shared/ui-components/src/lib/sidebar/`
- Service: `libs/core/src/lib/services/menu.service.ts`
- Supports unlimited nesting levels
- Auto-expands active menu items
- Smooth animations

### 2. Menu Structure
```typescript
{
  id: number;
  title: string;
  path?: string;
  icon?: string;  // Bootstrap Icons class
  parent?: number | null;
  submenu?: MenuItem[];
  order?: number;
}
```

### 3. User Groups System
- Model: `libs/core/src/lib/models/user-group.model.ts`
- Service: `libs/core/src/lib/services/user-group.service.ts`
- Features:
  - Create/manage user groups
  - Assign users to groups
  - Link menu items to groups

### 4. Route Protection
- **Auth Guard**: `libs/core/src/lib/guards/auth.guard.ts`
  - Checks if user is authenticated
  - Redirects to login if not
  
- **Menu Access Guard**: `libs/core/src/lib/guards/menu-access.guard.ts`
  - Checks if user's group has access to menu item
  - Redirects to unauthorized page if access denied

### 5. Layout Structure
```
Layout Component
├── Header (with logo & user menu)
├── Sidebar (dynamic menu)
├── Main Content (router-outlet)
└── Footer
```

### 6. Pages
- **Login**: `/login` (public)
- **Dashboard**: `/dashboard` (protected)
- **Unauthorized**: `/unauthorized` (public)
- Additional placeholder pages for all menu items

## 🎨 Styling

### Bootstrap 5
- Fully integrated with Bootstrap 5.3
- Bootstrap Icons for all icons
- Responsive design

### Custom Styles
- Global: `apps/admin-app/src/styles.scss`
- Components: Individual `.css` files

## 📁 Project Structure

```
admin-theme/
├── apps/admin-app/           # Main application
├── libs/
│   ├── core/                 # Services, models, guards
│   │   ├── models/
│   │   ├── services/
│   │   └── guards/
│   └── shared/
│       ├── ui-components/    # Layout components
│       ├── form-builder/     # (stub for future)
│       ├── data-table/       # (stub for future)
│       ├── modal/            # (stub for future)
│       └── utilities/        # (stub for future)
```

## 🔧 Common Tasks

### Add New Menu Item
Edit `libs/core/src/lib/services/menu.service.ts`:
```typescript
{
  id: 10,
  title: 'New Page',
  path: '/new-page',
  icon: 'bi bi-star',
  parent: null,
  order: 10
}
```

### Create New Page
```bash
cd admin-theme
npx nx g @nx/angular:component --name=new-page --path=apps/admin-app/src/app/pages/new-page --standalone=true
```

### Add Route
Edit `apps/admin-app/src/app/app.routes.ts`:
```typescript
{
  path: 'new-page',
  loadComponent: () => import('./pages/new-page').then(m => m.NewPage),
  canActivate: [menuAccessGuard]
}
```

### Assign Menu to User Group
Edit `libs/core/src/lib/services/user-group.service.ts` and add menu item ID to group's `menuItemIds` array.

## 🛠️ Development Commands

```bash
# Start dev server
npx nx serve admin-app --port 4201

# Build
npx nx build admin-app

# Run tests
npx nx test admin-app

# Lint
npx nx lint admin-app

# View project graph
npx nx graph
```

## 📊 Mock Data

### Default Users
- Any username/password combination works for demo

### Default Groups
1. **Administrators** (ID: 1) - Full access to all menus
2. **Managers** (ID: 2) - Limited access
3. **Users** (ID: 3) - Basic access

### Default Menu Items
1. Dashboard
2. User Management (parent)
   - Users
   - User Groups
3. Menu Management (parent)
   - Menu Items
   - Assign Menu to Groups
4. Reports
5. Settings

## 🎯 Next Steps

### To implement full functionality:

1. **User Management Pages**
   - Create CRUD operations for users
   - User list with data table
   - User form with role assignment

2. **User Group Management**
   - Group CRUD operations
   - Menu assignment interface
   - User-to-group assignment

3. **Dynamic Form Builder**
   - Implement in `libs/shared/form-builder/`
   - Support various field types
   - Validation

4. **Data Table**
   - Integrate ngx-datatable
   - Server-side pagination
   - Sorting and filtering

5. **Modal Service**
   - Generic modal component
   - Service to open components in modal
   - Bootstrap modal integration

6. **API Integration**
   - Replace mock services with HTTP calls
   - Error handling
   - Loading states

7. **Authentication**
   - JWT token handling
   - Token refresh
   - Secure storage

## 📖 Documentation

See `PROJECT_README.md` for complete documentation.

## 🐛 Known Issues

- Budget warnings on build (can be adjusted in project.json)
- Placeholder images are SVG placeholders (replace with actual images)
- Mock authentication (replace with real auth system)

## 💡 Tips

1. Use Bootstrap Icons: https://icons.getbootstrap.com/
2. Bootstrap 5 Docs: https://getbootstrap.com/docs/5.3/
3. Nx Documentation: https://nx.dev/
4. Angular Docs: https://angular.dev/

---

**Built with**: Angular 21 • Bootstrap 5 • Nx 22 • TypeScript 5.9

**Development Server**: http://localhost:4201/
