import { Component, OnInit } from '@angular/core';
import { Router, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs/operators';
import { AuthService, MenuService, MenuItem, UserGroupService } from '@admin-theme/core';

@Component({
  selector: 'lib-sidebar',
  standalone: false,
  templateUrl: './sidebar.html',
  styleUrl: './sidebar.css',
})
export class Sidebar implements OnInit {
  menuItems: MenuItem[] = [];
  activeMenuItems: Set<number> = new Set();
  currentRoute: string = '';

  constructor(
    private menuService: MenuService,
    private authService: AuthService,
    private userGroupService: UserGroupService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadUserMenu();
    
    // Track current route
    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd)
    ).subscribe((event: any) => {
      this.currentRoute = event.url;
      this.updateActiveMenuItems();
    });
  }

  loadUserMenu(): void {
    const currentUser = this.authService.currentUserValue;
    if (!currentUser) {
      return;
    }

    this.menuService.getAllMenuItems().subscribe(allMenuItems => {
      this.userGroupService.getAllUserGroups().subscribe(groups => {
        const userGroups = groups.filter(g => currentUser.groupIds.includes(g.id));
        const allowedMenuIds = new Set<number>();
        
        userGroups.forEach(group => {
          group.menuItemIds.forEach(id => allowedMenuIds.add(id));
        });

        // Filter menu items based on user's access
        this.menuItems = this.filterMenuItems(allMenuItems, allowedMenuIds);
        this.updateActiveMenuItems();
      });
    });
  }

  filterMenuItems(items: MenuItem[], allowedIds: Set<number>): MenuItem[] {
    return items.filter(item => {
      if (!allowedIds.has(item.id)) {
        return false;
      }
      
      if (item.submenu && item.submenu.length > 0) {
        item.submenu = this.filterMenuItems(item.submenu, allowedIds);
      }
      
      return true;
    });
  }

  toggleSubmenu(menuItem: MenuItem): void {
    if (this.activeMenuItems.has(menuItem.id)) {
      this.activeMenuItems.delete(menuItem.id);
    } else {
      this.activeMenuItems.add(menuItem.id);
    }
  }

  isMenuItemActive(menuItem: MenuItem): boolean {
    return this.activeMenuItems.has(menuItem.id);
  }

  isCurrentRoute(path?: string): boolean {
    if (!path) return false;
    return this.currentRoute === path || this.currentRoute.startsWith(path + '/');
  }

  hasSubmenu(menuItem: MenuItem): boolean {
    return !!(menuItem.submenu && menuItem.submenu.length > 0);
  }

  navigateTo(path?: string): void {
    if (path) {
      this.router.navigate([path]);
    }
  }

  private updateActiveMenuItems(): void {
    // Expand parent menus for current route
    this.expandActiveParents(this.menuItems);
  }

  private expandActiveParents(items: MenuItem[]): boolean {
    let hasActiveChild = false;
    
    for (const item of items) {
      if (item.path && this.isCurrentRoute(item.path)) {
        hasActiveChild = true;
      }
      
      if (item.submenu && item.submenu.length > 0) {
        const submenuHasActive = this.expandActiveParents(item.submenu);
        if (submenuHasActive) {
          this.activeMenuItems.add(item.id);
          hasActiveChild = true;
        }
      }
    }
    
    return hasActiveChild;
  }
}

