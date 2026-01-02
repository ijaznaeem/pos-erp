import { Route } from '@angular/router';
import { authGuard, menuAccessGuard } from '@admin-theme/core';
import { Layout } from '@admin-theme/shared/ui-components';

export const appRoutes: Route[] = [
  // Public routes
  {
    path: 'login',
    loadComponent: () => import('./pages/login/login').then(m => m.Login)
  },
  {
    path: 'unauthorized',
    loadComponent: () => import('./pages/unauthorized/unauthorized').then(m => m.Unauthorized)
  },
  
  // Protected routes with layout
  {
    path: '',
    component: Layout,
    canActivate: [authGuard],
    children: [
      {
        path: '',
        redirectTo: 'dashboard',
        pathMatch: 'full'
      },
      {
        path: 'dashboard',
        loadComponent: () => import('./pages/dashboard/dashboard').then(m => m.Dashboard),
        canActivate: [menuAccessGuard]
      },
      {
        path: 'users',
        loadComponent: () => import('./pages/user-management/user-management').then(m => m.UserManagement),
        canActivate: [menuAccessGuard]
      },
      {
        path: 'user-groups',
        loadComponent: () => import('./pages/user-groups/user-groups').then(m => m.UserGroups),
        canActivate: [menuAccessGuard]
      },
      {
        path: 'menu-items',
        loadComponent: () => import('./pages/menu-management/menu-management').then(m => m.MenuManagement),
        canActivate: [menuAccessGuard]
      },
      {
        path: 'menu-assignment',
        loadComponent: () => import('./pages/menu-assignment/menu-assignment').then(m => m.MenuAssignment),
        canActivate: [menuAccessGuard]
      },
      {
        path: 'reports',
        loadComponent: () => import('./pages/reports/reports').then(m => m.Reports),
        canActivate: [menuAccessGuard]
      },
      {
        path: 'settings',
        loadComponent: () => import('./pages/settings/settings').then(m => m.Settings),
        canActivate: [menuAccessGuard]
      },
      {
        path: 'profile',
        loadComponent: () => import('./pages/profile/profile').then(m => m.Profile),
        canActivate: [menuAccessGuard]
      },
      // Demo pages
      {
        path: 'demo/form-builder',
        loadComponent: () => import('./pages/form-builder-demo/form-builder-demo').then(m => m.FormBuilderDemo),
        canActivate: [menuAccessGuard]
      },
      {
        path: 'demo/data-table',
        loadComponent: () => import('./pages/data-table-demo/data-table-demo').then(m => m.DataTableDemo),
        canActivate: [menuAccessGuard]
      },
      {
        path: 'demo/modal',
        loadComponent: () => import('./pages/modal-demo/modal-demo').then(m => m.ModalDemo),
        canActivate: [menuAccessGuard]
      },
      {
        path: 'demo/utilities',
        loadComponent: () => import('./pages/utilities-demo/utilities-demo').then(m => m.UtilitiesDemo),
        canActivate: [menuAccessGuard]
      },
      {
        path: 'demo/print',
        loadComponent: () => import('./pages/print-demo/print-demo').then(m => m.PrintDemo),
        canActivate: [menuAccessGuard]
      }
    ]
  },
  
  // Wildcard route
  {
    path: '**',
    redirectTo: 'dashboard'
  }
];

