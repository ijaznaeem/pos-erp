import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

interface User {
  id: number;
  name: string;
  email: string;
  role: string;
  status: string;
  lastLogin: Date;
  avatar: string;
}

@Component({
  selector: 'app-data-table-demo',
  imports: [CommonModule, FormsModule],
  templateUrl: './data-table-demo.html',
  styleUrl: './data-table-demo.css',
})
export class DataTableDemo implements OnInit {
  users: User[] = [];
  filteredUsers: User[] = [];
  
  // Pagination
  currentPage = 1;
  pageSize = 10;
  totalPages = 0;
  
  // Sorting
  sortColumn = 'name';
  sortDirection: 'asc' | 'desc' = 'asc';
  
  // Filtering
  searchTerm = '';
  statusFilter = '';
  roleFilter = '';

  // Expose Math to template
  Math = Math;

  ngOnInit(): void {
    this.generateMockData();
    this.applyFilters();
  }

  generateMockData(): void {
    const roles = ['Admin', 'Manager', 'User', 'Viewer'];
    const statuses = ['Active', 'Inactive', 'Pending'];
    
    for (let i = 1; i <= 50; i++) {
      const avatarNum = (i % 26) + 1;
      this.users.push({
        id: i,
        name: `User ${i}`,
        email: `user${i}@example.com`,
        role: roles[Math.floor(Math.random() * roles.length)],
        status: statuses[Math.floor(Math.random() * statuses.length)],
        lastLogin: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000),
        avatar: `assets/images/users/avatar-s-${avatarNum}.png`
      });
    }
  }

  applyFilters(): void {
    let filtered = [...this.users];

    // Search filter
    if (this.searchTerm) {
      const term = this.searchTerm.toLowerCase();
      filtered = filtered.filter(u => 
        u.name.toLowerCase().includes(term) || 
        u.email.toLowerCase().includes(term)
      );
    }

    // Status filter
    if (this.statusFilter) {
      filtered = filtered.filter(u => u.status === this.statusFilter);
    }

    // Role filter
    if (this.roleFilter) {
      filtered = filtered.filter(u => u.role === this.roleFilter);
    }

    // Sort
    filtered.sort((a, b) => {
      const aVal = a[this.sortColumn as keyof User];
      const bVal = b[this.sortColumn as keyof User];
      
      if (aVal < bVal) return this.sortDirection === 'asc' ? -1 : 1;
      if (aVal > bVal) return this.sortDirection === 'asc' ? 1 : -1;
      return 0;
    });

    this.filteredUsers = filtered;
    this.totalPages = Math.ceil(this.filteredUsers.length / this.pageSize);
    this.currentPage = 1;
  }

  get paginatedUsers(): User[] {
    const start = (this.currentPage - 1) * this.pageSize;
    const end = start + this.pageSize;
    return this.filteredUsers.slice(start, end);
  }

  sort(column: string): void {
    if (this.sortColumn === column) {
      this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortColumn = column;
      this.sortDirection = 'asc';
    }
    this.applyFilters();
  }

  getSortIcon(column: string): string {
    if (this.sortColumn !== column) return 'bi-arrow-down-up';
    return this.sortDirection === 'asc' ? 'bi-arrow-up' : 'bi-arrow-down';
  }

  changePage(page: number): void {
    if (page >= 1 && page <= this.totalPages) {
      this.currentPage = page;
    }
  }

  changePageSize(): void {
    this.applyFilters();
  }

  getPageNumbers(): number[] {
    const pages: number[] = [];
    const maxVisible = 5;
    
    let start = Math.max(1, this.currentPage - Math.floor(maxVisible / 2));
    let end = Math.min(this.totalPages, start + maxVisible - 1);
    
    if (end - start < maxVisible - 1) {
      start = Math.max(1, end - maxVisible + 1);
    }
    
    for (let i = start; i <= end; i++) {
      pages.push(i);
    }
    
    return pages;
  }

  getStatusBadgeClass(status: string): string {
    switch (status) {
      case 'Active': return 'bg-success';
      case 'Inactive': return 'bg-secondary';
      case 'Pending': return 'bg-warning';
      default: return 'bg-secondary';
    }
  }

  getRoleBadgeClass(role: string): string {
    switch (role) {
      case 'Admin': return 'bg-danger';
      case 'Manager': return 'bg-primary';
      case 'User': return 'bg-info';
      case 'Viewer': return 'bg-secondary';
      default: return 'bg-secondary';
    }
  }

  viewUser(user: User): void {
    alert(`View user: ${user.name}`);
  }

  editUser(user: User): void {
    alert(`Edit user: ${user.name}`);
  }

  deleteUser(user: User): void {
    if (confirm(`Delete user ${user.name}?`)) {
      this.users = this.users.filter(u => u.id !== user.id);
      this.applyFilters();
    }
  }
}
