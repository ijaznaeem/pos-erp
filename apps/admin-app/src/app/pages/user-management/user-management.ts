import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';

interface User {
  id: number;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  status: 'Active' | 'Inactive' | 'Suspended';
  avatar: string;
  groupIds: number[];
  createdAt: Date;
  lastLogin: Date;
}

@Component({
  selector: 'app-user-management',
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  templateUrl: './user-management.html',
  styleUrl: './user-management.css',
})
export class UserManagement implements OnInit {
  users: User[] = [];
  filteredUsers: User[] = [];
  selectedUser: User | null = null;
  userForm!: FormGroup;
  
  // Modal states
  showModal = false;
  showDeleteModal = false;
  modalMode: 'add' | 'edit' = 'add';
  userToDelete: User | null = null;
  
  // Filters
  searchTerm = '';
  statusFilter = '';
  roleFilter = '';
  
  // Pagination
  currentPage = 1;
  pageSize = 10;
  totalPages = 0;
  
  // Sorting
  sortColumn = 'username';
  sortDirection: 'asc' | 'desc' = 'asc';

  Math = Math;
  private fb = inject(FormBuilder);

  constructor() {
    this.initForm();
  }

  ngOnInit(): void {
    this.loadUsers();
  }

  initForm(): void {
    this.userForm = this.fb.group({
      username: ['', [Validators.required, Validators.minLength(3)]],
      email: ['', [Validators.required, Validators.email]],
      firstName: ['', Validators.required],
      lastName: ['', Validators.required],
      role: ['Viewer', Validators.required],
      status: ['Active', Validators.required],
      groupIds: [[]]
    });
  }

  loadUsers(): void {
    // Mock data - replace with actual API call
    const roles = ['Administrator', 'Manager', 'Editor', 'Viewer'];
    const statuses: ('Active' | 'Inactive' | 'Suspended')[] = ['Active', 'Inactive', 'Suspended'];
    
    for (let i = 1; i <= 30; i++) {
      const avatarNum = (i % 26) + 1;
      this.users.push({
        id: i,
        username: `user${i}`,
        email: `user${i}@example.com`,
        firstName: `FirstName${i}`,
        lastName: `LastName${i}`,
        role: roles[Math.floor(Math.random() * roles.length)],
        status: statuses[Math.floor(Math.random() * statuses.length)],
        avatar: `assets/images/users/avatar-s-${avatarNum}.png`,
        groupIds: [Math.floor(Math.random() * 5) + 1],
        createdAt: new Date(Date.now() - Math.random() * 365 * 24 * 60 * 60 * 1000),
        lastLogin: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000)
      });
    }
    
    this.applyFilters();
  }

  applyFilters(): void {
    let filtered = [...this.users];

    // Search filter
    if (this.searchTerm) {
      const term = this.searchTerm.toLowerCase();
      filtered = filtered.filter(u => 
        u.username.toLowerCase().includes(term) || 
        u.email.toLowerCase().includes(term) ||
        u.firstName.toLowerCase().includes(term) ||
        u.lastName.toLowerCase().includes(term)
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

    this.filteredUsers = filtered;
    this.calculatePagination();
  }

  calculatePagination(): void {
    this.totalPages = Math.ceil(this.filteredUsers.length / this.pageSize);
    if (this.currentPage > this.totalPages) {
      this.currentPage = 1;
    }
  }

  get paginatedUsers(): User[] {
    const start = (this.currentPage - 1) * this.pageSize;
    return this.filteredUsers.slice(start, start + this.pageSize);
  }

  sort(column: string): void {
    if (this.sortColumn === column) {
      this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortColumn = column;
      this.sortDirection = 'asc';
    }

    this.filteredUsers.sort((a, b) => {
      const aVal = a[column as keyof User];
      const bVal = b[column as keyof User];
      
      if (aVal < bVal) return this.sortDirection === 'asc' ? -1 : 1;
      if (aVal > bVal) return this.sortDirection === 'asc' ? 1 : -1;
      return 0;
    });
  }

  openAddModal(): void {
    this.modalMode = 'add';
    this.selectedUser = null;
    this.userForm.reset({
      role: 'Viewer',
      status: 'Active',
      groupIds: []
    });
    this.showModal = true;
  }

  openEditModal(user: User): void {
    this.modalMode = 'edit';
    this.selectedUser = user;
    this.userForm.patchValue(user);
    this.showModal = true;
  }

  openDeleteModal(user: User): void {
    this.userToDelete = user;
    this.showDeleteModal = true;
  }

  closeModal(): void {
    this.showModal = false;
    this.selectedUser = null;
  }

  closeDeleteModal(): void {
    this.showDeleteModal = false;
    this.userToDelete = null;
  }

  saveUser(): void {
    if (this.userForm.invalid) {
      Object.keys(this.userForm.controls).forEach(key => {
        this.userForm.get(key)?.markAsTouched();
      });
      return;
    }

    const formValue = this.userForm.value;

    if (this.modalMode === 'add') {
      // Add new user
      const newUser: User = {
        id: Math.max(...this.users.map(u => u.id)) + 1,
        ...formValue,
        avatar: `assets/images/users/avatar-s-${Math.floor(Math.random() * 26) + 1}.png`,
        createdAt: new Date(),
        lastLogin: new Date()
      };
      this.users.push(newUser);
    } else {
      // Update existing user
      const index = this.users.findIndex(u => u.id === this.selectedUser?.id);
      if (index !== -1) {
        this.users[index] = {
          ...this.users[index],
          ...formValue
        };
      }
    }

    this.applyFilters();
    this.closeModal();
  }

  deleteUser(): void {
    if (this.userToDelete) {
      this.users = this.users.filter(u => u.id !== this.userToDelete?.id);
      this.applyFilters();
      this.closeDeleteModal();
    }
  }

  changeStatus(user: User, newStatus: 'Active' | 'Inactive' | 'Suspended'): void {
    const index = this.users.findIndex(u => u.id === user.id);
    if (index !== -1) {
      this.users[index].status = newStatus;
      this.applyFilters();
    }
  }

  getStatusBadgeClass(status: string): string {
    switch(status) {
      case 'Active': return 'bg-success';
      case 'Inactive': return 'bg-secondary';
      case 'Suspended': return 'bg-danger';
      default: return 'bg-secondary';
    }
  }

  getRoleBadgeClass(role: string): string {
    switch(role) {
      case 'Administrator': return 'bg-danger';
      case 'Manager': return 'bg-primary';
      case 'Editor': return 'bg-info';
      case 'Viewer': return 'bg-secondary';
      default: return 'bg-secondary';
    }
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
