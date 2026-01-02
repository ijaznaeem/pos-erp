import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, of } from 'rxjs';
import { MenuItem } from '../models';

@Injectable({
  providedIn: 'root'
})
export class MenuService {
  private menuItemsSubject: BehaviorSubject<MenuItem[]>;
  public menuItems: Observable<MenuItem[]>;

  // Mock menu items
  private mockMenuItems: MenuItem[] = [
    {
      id: 1,
      title: 'Dashboard',
      path: '/dashboard',
      icon: 'bi bi-speedometer2',
      parent: null,
      order: 1
    },
    {
      id: 2,
      title: 'User Management',
      icon: 'bi bi-people',
      parent: null,
      order: 2,
      submenu: [
        {
          id: 3,
          title: 'Users',
          path: '/users',
          icon: 'bi bi-person',
          parent: 2,
          order: 1
        },
        {
          id: 4,
          title: 'User Groups',
          path: '/user-groups',
          icon: 'bi bi-people-fill',
          parent: 2,
          order: 2
        }
      ]
    },
    {
      id: 5,
      title: 'Menu Management',
      icon: 'bi bi-list',
      parent: null,
      order: 3,
      submenu: [
        {
          id: 6,
          title: 'Menu Items',
          path: '/menu-items',
          icon: 'bi bi-list-ul',
          parent: 5,
          order: 1
        },
        {
          id: 7,
          title: 'Assign Menu to Groups',
          path: '/menu-assignment',
          icon: 'bi bi-link-45deg',
          parent: 5,
          order: 2
        }
      ]
    },
    {
      id: 10,
      title: 'Library Demos',
      icon: 'bi bi-collection',
      parent: null,
      order: 4,
      submenu: [
        {
          id: 11,
          title: 'Form Builder',
          path: '/demo/form-builder',
          icon: 'bi bi-file-text',
          parent: 10,
          order: 1
        },
        {
          id: 12,
          title: 'Data Table',
          path: '/demo/data-table',
          icon: 'bi bi-table',
          parent: 10,
          order: 2
        },
        {
          id: 13,
          title: 'Modals',
          path: '/demo/modal',
          icon: 'bi bi-window',
          parent: 10,
          order: 3
        },
        {
          id: 14,
          title: 'Utilities',
          path: '/demo/utilities',
          icon: 'bi bi-tools',
          parent: 10,
          order: 4
        },
        {
          id: 15,
          title: 'Print Library',
          path: '/demo/print',
          icon: 'bi bi-printer',
          parent: 10,
          order: 5
        }
      ]
    },
    {
      id: 8,
      title: 'Reports',
      path: '/reports',
      icon: 'bi bi-file-earmark-text',
      parent: null,
      order: 5
    },
    {
      id: 9,
      title: 'Settings',
      path: '/settings',
      icon: 'bi bi-gear',
      parent: null,
      order: 6
    }
  ];

  constructor() {
    this.menuItemsSubject = new BehaviorSubject<MenuItem[]>(this.mockMenuItems);
    this.menuItems = this.menuItemsSubject.asObservable();
  }

  getAllMenuItems(): Observable<MenuItem[]> {
    return of(this.mockMenuItems);
  }

  getMenuItemById(id: number): Observable<MenuItem | undefined> {
    const item = this.findMenuItemById(this.mockMenuItems, id);
    return of(item);
  }

  private findMenuItemById(items: MenuItem[], id: number): MenuItem | undefined {
    for (const item of items) {
      if (item.id === id) {
        return item;
      }
      if (item.submenu) {
        const found = this.findMenuItemById(item.submenu, id);
        if (found) {
          return found;
        }
      }
    }
    return undefined;
  }

  getUserMenuItems(groupIds: number[]): Observable<MenuItem[]> {
    // Mock implementation - Filter menu items based on user's groups
    // In real app, this would call API with user's group IDs
    return of(this.mockMenuItems);
  }

  buildMenuTree(flatItems: MenuItem[]): MenuItem[] {
    const itemMap = new Map<number, MenuItem>();
    const tree: MenuItem[] = [];

    // First pass: create map of all items
    flatItems.forEach(item => {
      itemMap.set(item.id, { ...item, submenu: [] });
    });

    // Second pass: build tree structure
    flatItems.forEach(item => {
      const menuItem = itemMap.get(item.id);
      if (menuItem) {
        if (item.parent === null || item.parent === undefined) {
          tree.push(menuItem);
        } else {
          const parentItem = itemMap.get(item.parent);
          if (parentItem) {
            if (!parentItem.submenu) {
              parentItem.submenu = [];
            }
            parentItem.submenu.push(menuItem);
          }
        }
      }
    });

    return tree;
  }
}
