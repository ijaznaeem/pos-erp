import { inject } from '@angular/core';
import { Router, CanActivateFn } from '@angular/router';
import { AuthService, MenuService, UserGroupService } from '../services';
import { map, Observable } from 'rxjs';

export const menuAccessGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthService);
  const menuService = inject(MenuService);
  const userGroupService = inject(UserGroupService);
  const router = inject(Router);

  const currentUser = authService.currentUserValue;
  
  if (!currentUser) {
    router.navigate(['/login']);
    return false;
  }

  // Get the route path
  const routePath = state.url;

  // Check if user has access to this menu item
  return new Observable<boolean>(observer => {
    menuService.getAllMenuItems().subscribe(menuItems => {
      // Flatten menu items to include submenu items
      const flatMenuItems = flattenMenuItems(menuItems);
      
      // Find menu item for this route
      const menuItem = flatMenuItems.find(item => item.path === routePath);
      
      if (!menuItem) {
        // If no menu item found for this route, allow access (public route)
        observer.next(true);
        observer.complete();
        return;
      }

      // Get user's groups and check if they have access to this menu item
      const userGroupIds = currentUser.groupIds;
      let hasAccess = false;

      userGroupService.getAllUserGroups().subscribe(groups => {
        const userGroups = groups.filter(g => userGroupIds.includes(g.id));
        
        for (const group of userGroups) {
          if (group.menuItemIds.includes(menuItem.id)) {
            hasAccess = true;
            break;
          }
        }

        if (!hasAccess) {
          router.navigate(['/unauthorized']);
        }
        
        observer.next(hasAccess);
        observer.complete();
      });
    });
  });
};

function flattenMenuItems(items: any[]): any[] {
  const result: any[] = [];
  
  for (const item of items) {
    result.push(item);
    if (item.submenu && item.submenu.length > 0) {
      result.push(...flattenMenuItems(item.submenu));
    }
  }
  
  return result;
}
