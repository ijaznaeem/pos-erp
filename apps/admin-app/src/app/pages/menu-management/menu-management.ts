import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';

interface MenuItem {
  id: number;
  title: string;
  path?: string;
  icon?: string;
  parent?: number;
  order: number;
  isActive: boolean;
  hasSubmenu: boolean;
  groupIds: number[];
  createdAt: Date;
}

interface MenuItemDisplay extends MenuItem {
  parentTitle?: string;
  level: number;
}

@Component({
  selector: 'app-menu-management',
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  templateUrl: './menu-management.html',
  styleUrl: './menu-management.css',
})
export class MenuManagement implements OnInit {
  menuItems: MenuItem[] = [];
  filteredMenuItems: MenuItemDisplay[] = [];
  selectedMenuItem: MenuItem | null = null;
  menuForm!: FormGroup;
  
  // Modal states
  showModal = false;
  showDeleteModal = false;
  modalMode: 'add' | 'edit' = 'add';
  menuToDelete: MenuItem | null = null;
  
  // Filters
  searchTerm = '';
  statusFilter = '';
  parentFilter = '';
  
  // Pagination
  currentPage = 1;
  pageSize = 10;
  totalPages = 0;
  
  // Sorting
  sortColumn = 'order';
  sortDirection: 'asc' | 'desc' = 'asc';

  Math = Math;
  private fb = inject(FormBuilder);

  constructor() {
    this.initForm();
  }

  ngOnInit(): void {
    this.loadMenuItems();
  }

  initForm(): void {
    this.menuForm = this.fb.group({
      title: ['', Validators.required],
      path: [''],
      icon: ['bi bi-circle'],
      parent: [''],
      order: [0, [Validators.required, Validators.min(0)]],
      isActive: [true],
      groupIds: [[]]
    });
  }

  loadMenuItems(): void {
    // Mock data - matches the menu service data
    this.menuItems = [
      { id: 1, title: 'Dashboard', path: '/dashboard', icon: 'bi bi-speedometer2', order: 1, isActive: true, hasSubmenu: false, groupIds: [1, 2, 3], createdAt: new Date('2024-01-01') },
      { id: 2, title: 'Users', path: '/users', icon: 'bi bi-people', order: 2, isActive: true, hasSubmenu: false, groupIds: [1, 2], createdAt: new Date('2024-01-01') },
      { id: 3, title: 'User Groups', path: '/user-groups', icon: 'bi bi-people-fill', order: 3, isActive: true, hasSubmenu: false, groupIds: [1], createdAt: new Date('2024-01-01') },
      { id: 4, title: 'Menu Items', path: '/menu-items', icon: 'bi bi-list', order: 4, isActive: true, hasSubmenu: false, groupIds: [1], createdAt: new Date('2024-01-01') },
      { id: 5, title: 'Menu Assignment', path: '/menu-assignment', icon: 'bi bi-diagram-3', order: 5, isActive: true, hasSubmenu: false, groupIds: [1], createdAt: new Date('2024-01-01') },
      { id: 6, title: 'Reports', path: '/reports', icon: 'bi bi-file-earmark-text', order: 6, isActive: true, hasSubmenu: false, groupIds: [1, 2], createdAt: new Date('2024-01-01') },
      { id: 7, title: 'Settings', icon: 'bi bi-gear', order: 7, isActive: true, hasSubmenu: true, groupIds: [1, 2, 3], createdAt: new Date('2024-01-01') },
      { id: 8, title: 'Profile', path: '/profile', icon: 'bi bi-person', parent: 7, order: 1, isActive: true, hasSubmenu: false, groupIds: [1, 2, 3], createdAt: new Date('2024-01-01') },
      { id: 9, title: 'System Settings', path: '/settings', icon: 'bi bi-sliders', parent: 7, order: 2, isActive: true, hasSubmenu: false, groupIds: [1], createdAt: new Date('2024-01-01') },
      { id: 10, title: 'Library Demos', icon: 'bi bi-code-square', order: 8, isActive: true, hasSubmenu: true, groupIds: [1, 2, 3], createdAt: new Date('2024-01-01') },
      { id: 11, title: 'Form Builder', path: '/demo/form-builder', icon: 'bi bi-ui-checks', parent: 10, order: 1, isActive: true, hasSubmenu: false, groupIds: [1, 2, 3], createdAt: new Date('2024-01-15') },
      { id: 12, title: 'Data Table', path: '/demo/data-table', icon: 'bi bi-table', parent: 10, order: 2, isActive: true, hasSubmenu: false, groupIds: [1, 2, 3], createdAt: new Date('2024-01-15') },
      { id: 13, title: 'Modal', path: '/demo/modal', icon: 'bi bi-window', parent: 10, order: 3, isActive: true, hasSubmenu: false, groupIds: [1, 2, 3], createdAt: new Date('2024-01-15') },
      { id: 14, title: 'Utilities', path: '/demo/utilities', icon: 'bi bi-tools', parent: 10, order: 4, isActive: true, hasSubmenu: false, groupIds: [1, 2, 3], createdAt: new Date('2024-01-15') }
    ];
    
    this.applyFilters();
  }

  applyFilters(): void {
    let filtered = [...this.menuItems];

    // Search filter
    if (this.searchTerm) {
      const term = this.searchTerm.toLowerCase();
      filtered = filtered.filter(m => 
        m.title.toLowerCase().includes(term) || 
        (m.path && m.path.toLowerCase().includes(term))
      );
    }

    // Status filter
    if (this.statusFilter === 'active') {
      filtered = filtered.filter(m => m.isActive);
    } else if (this.statusFilter === 'inactive') {
      filtered = filtered.filter(m => !m.isActive);
    }

    // Parent filter
    if (this.parentFilter === 'root') {
      filtered = filtered.filter(m => !m.parent);
    } else if (this.parentFilter === 'child') {
      filtered = filtered.filter(m => m.parent);
    }

    // Add display properties
    this.filteredMenuItems = filtered.map(item => {
      const parent = item.parent ? this.menuItems.find(m => m.id === item.parent) : null;
      return {
        ...item,
        parentTitle: parent?.title,
        level: this.getMenuLevel(item)
      };
    });

    this.calculatePagination();
  }

  getMenuLevel(item: MenuItem, level = 0): number {
    if (!item.parent) return level;
    const parent = this.menuItems.find(m => m.id === item.parent);
    if (!parent) return level;
    return this.getMenuLevel(parent, level + 1);
  }

  calculatePagination(): void {
    this.totalPages = Math.ceil(this.filteredMenuItems.length / this.pageSize);
    if (this.currentPage > this.totalPages) {
      this.currentPage = 1;
    }
  }

  get paginatedMenuItems(): MenuItemDisplay[] {
    const start = (this.currentPage - 1) * this.pageSize;
    return this.filteredMenuItems.slice(start, start + this.pageSize);
  }

  get parentMenuItems(): MenuItem[] {
    return this.menuItems.filter(m => !m.parent);
  }

  sort(column: string): void {
    if (this.sortColumn === column) {
      this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortColumn = column;
      this.sortDirection = 'asc';
    }

    this.filteredMenuItems.sort((a, b) => {
      const aVal = a[column as keyof MenuItemDisplay];
      const bVal = b[column as keyof MenuItemDisplay];
      
      if (aVal === undefined || bVal === undefined) return 0;
      if (aVal < bVal) return this.sortDirection === 'asc' ? -1 : 1;
      if (aVal > bVal) return this.sortDirection === 'asc' ? 1 : -1;
      return 0;
    });
  }

  openAddModal(): void {
    this.modalMode = 'add';
    this.selectedMenuItem = null;
    this.menuForm.reset({
      icon: 'bi bi-circle',
      order: 0,
      isActive: true,
      groupIds: []
    });
    this.showModal = true;
  }

  openEditModal(menuItem: MenuItem): void {
    this.modalMode = 'edit';
    this.selectedMenuItem = menuItem;
    this.menuForm.patchValue({
      ...menuItem,
      parent: menuItem.parent || ''
    });
    this.showModal = true;
  }

  openDeleteModal(menuItem: MenuItem): void {
    this.menuToDelete = menuItem;
    this.showDeleteModal = true;
  }

  closeModal(): void {
    this.showModal = false;
    this.selectedMenuItem = null;
  }

  closeDeleteModal(): void {
    this.showDeleteModal = false;
    this.menuToDelete = null;
  }

  saveMenuItem(): void {
    if (this.menuForm.invalid) {
      Object.keys(this.menuForm.controls).forEach(key => {
        this.menuForm.get(key)?.markAsTouched();
      });
      return;
    }

    const formValue = this.menuForm.value;
    const parent = formValue.parent ? parseInt(formValue.parent) : undefined;
    const hasSubmenu = this.menuItems.some(m => m.parent === (this.selectedMenuItem?.id || 0));

    if (this.modalMode === 'add') {
      // Add new menu item
      const newMenuItem: MenuItem = {
        id: Math.max(...this.menuItems.map(m => m.id)) + 1,
        title: formValue.title,
        path: formValue.path || undefined,
        icon: formValue.icon,
        parent: parent,
        order: formValue.order,
        isActive: formValue.isActive,
        hasSubmenu: false,
        groupIds: formValue.groupIds || [],
        createdAt: new Date()
      };
      
      // Update parent hasSubmenu
      if (parent) {
        const parentItem = this.menuItems.find(m => m.id === parent);
        if (parentItem) {
          parentItem.hasSubmenu = true;
        }
      }
      
      this.menuItems.push(newMenuItem);
    } else {
      // Update existing menu item
      const index = this.menuItems.findIndex(m => m.id === this.selectedMenuItem?.id);
      if (index !== -1) {
        this.menuItems[index] = {
          ...this.menuItems[index],
          title: formValue.title,
          path: formValue.path || undefined,
          icon: formValue.icon,
          parent: parent,
          order: formValue.order,
          isActive: formValue.isActive,
          hasSubmenu: hasSubmenu,
          groupIds: formValue.groupIds || []
        };
      }
    }

    this.applyFilters();
    this.closeModal();
  }

  deleteMenuItem(): void {
    if (this.menuToDelete) {
      // Check if menu has children
      const hasChildren = this.menuItems.some(m => m.parent === this.menuToDelete?.id);
      if (hasChildren) {
        alert('Cannot delete menu item with children. Please delete child items first.');
        return;
      }
      
      this.menuItems = this.menuItems.filter(m => m.id !== this.menuToDelete?.id);
      
      // Update parent hasSubmenu if no more children
      if (this.menuToDelete.parent) {
        const hasOtherChildren = this.menuItems.some(m => m.parent === this.menuToDelete?.parent);
        if (!hasOtherChildren) {
          const parent = this.menuItems.find(m => m.id === this.menuToDelete?.parent);
          if (parent) {
            parent.hasSubmenu = false;
          }
        }
      }
      
      this.applyFilters();
      this.closeDeleteModal();
    }
  }

  toggleStatus(menuItem: MenuItem): void {
    const index = this.menuItems.findIndex(m => m.id === menuItem.id);
    if (index !== -1) {
      this.menuItems[index].isActive = !this.menuItems[index].isActive;
      this.applyFilters();
    }
  }

  getStatusBadgeClass(isActive: boolean): string {
    return isActive ? 'bg-success' : 'bg-secondary';
  }

  previousPage(): void {
    if (this.currentPage > 1) {
      this.currentPage--;
    }
  }

  nextPage(): void {
    if (this.currentPage < this.totalPages) {
      this.currentPage++;
    }
  }

  goToPage(page: number): void {
    this.currentPage = page;
  }
}
