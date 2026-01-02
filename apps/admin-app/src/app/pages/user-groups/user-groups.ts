import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';

interface UserGroup {
  id: number;
  name: string;
  description: string;
  menuIds: number[];
  userCount: number;
  isActive: boolean;
  createdAt: Date;
}

@Component({
  selector: 'app-user-groups',
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  templateUrl: './user-groups.html',
  styleUrl: './user-groups.css',
})
export class UserGroups implements OnInit {
  groups: UserGroup[] = [];
  filteredGroups: UserGroup[] = [];
  selectedGroup: UserGroup | null = null;
  groupForm!: FormGroup;
  
  showModal = false;
  showDeleteModal = false;
  modalMode: 'add' | 'edit' = 'add';
  groupToDelete: UserGroup | null = null;
  
  searchTerm = '';
  statusFilter = '';
  
  currentPage = 1;
  pageSize = 10;
  totalPages = 0;
  
  Math = Math;
  private fb = inject(FormBuilder);

  constructor() {
    this.initForm();
  }

  ngOnInit(): void {
    this.loadGroups();
  }

  initForm(): void {
    this.groupForm = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(3)]],
      description: ['', Validators.required],
      isActive: [true],
      menuIds: [[]]
    });
  }

  loadGroups(): void {
    this.groups = [
      { id: 1, name: 'Administrators', description: 'Full system access', menuIds: [1,2,3,4,5,6,7,8,9], userCount: 5, isActive: true, createdAt: new Date('2024-01-01') },
      { id: 2, name: 'Managers', description: 'Management level access', menuIds: [1,2,6,7,8], userCount: 12, isActive: true, createdAt: new Date('2024-01-15') },
      { id: 3, name: 'Editors', description: 'Content editing access', menuIds: [1,7,8], userCount: 25, isActive: true, createdAt: new Date('2024-02-01') },
      { id: 4, name: 'Viewers', description: 'Read-only access', menuIds: [1], userCount: 50, isActive: true, createdAt: new Date('2024-02-15') },
      { id: 5, name: 'Support Team', description: 'Customer support access', menuIds: [1,2,6], userCount: 8, isActive: true, createdAt: new Date('2024-03-01') }
    ];
    
    this.applyFilters();
  }

  applyFilters(): void {
    let filtered = [...this.groups];

    if (this.searchTerm) {
      const term = this.searchTerm.toLowerCase();
      filtered = filtered.filter(g => 
        g.name.toLowerCase().includes(term) || 
        g.description.toLowerCase().includes(term)
      );
    }

    if (this.statusFilter === 'active') {
      filtered = filtered.filter(g => g.isActive);
    } else if (this.statusFilter === 'inactive') {
      filtered = filtered.filter(g => !g.isActive);
    }

    this.filteredGroups = filtered;
    this.calculatePagination();
  }

  calculatePagination(): void {
    this.totalPages = Math.ceil(this.filteredGroups.length / this.pageSize);
    if (this.currentPage > this.totalPages) {
      this.currentPage = 1;
    }
  }

  get paginatedGroups(): UserGroup[] {
    const start = (this.currentPage - 1) * this.pageSize;
    return this.filteredGroups.slice(start, start + this.pageSize);
  }

  openAddModal(): void {
    this.modalMode = 'add';
    this.selectedGroup = null;
    this.groupForm.reset({ isActive: true, menuIds: [] });
    this.showModal = true;
  }

  openEditModal(group: UserGroup): void {
    this.modalMode = 'edit';
    this.selectedGroup = group;
    this.groupForm.patchValue(group);
    this.showModal = true;
  }

  openDeleteModal(group: UserGroup): void {
    this.groupToDelete = group;
    this.showDeleteModal = true;
  }

  closeModal(): void {
    this.showModal = false;
    this.selectedGroup = null;
  }

  closeDeleteModal(): void {
    this.showDeleteModal = false;
    this.groupToDelete = null;
  }

  saveGroup(): void {
    if (this.groupForm.invalid) {
      Object.keys(this.groupForm.controls).forEach(key => {
        this.groupForm.get(key)?.markAsTouched();
      });
      return;
    }

    const formValue = this.groupForm.value;

    if (this.modalMode === 'add') {
      const newGroup: UserGroup = {
        id: Math.max(...this.groups.map(g => g.id)) + 1,
        ...formValue,
        userCount: 0,
        createdAt: new Date()
      };
      this.groups.push(newGroup);
    } else {
      const index = this.groups.findIndex(g => g.id === this.selectedGroup?.id);
      if (index !== -1) {
        this.groups[index] = {
          ...this.groups[index],
          ...formValue
        };
      }
    }

    this.applyFilters();
    this.closeModal();
  }

  deleteGroup(): void {
    if (this.groupToDelete) {
      this.groups = this.groups.filter(g => g.id !== this.groupToDelete?.id);
      this.applyFilters();
      this.closeDeleteModal();
    }
  }

  toggleStatus(group: UserGroup): void {
    const index = this.groups.findIndex(g => g.id === group.id);
    if (index !== -1) {
      this.groups[index].isActive = !this.groups[index].isActive;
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
