import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { SupplierService } from '../../services/supplier.service';
import { Supplier, SupplierStatus, SupplierType } from '../../models/supplier.model';

@Component({
  selector: 'app-supplier-list',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './supplier-list.html',
  styleUrls: ['./supplier-list.scss']
})
export class SupplierListComponent implements OnInit {
  suppliers = signal<Supplier[]>([]);
  filteredSuppliers = signal<Supplier[]>([]);
  loading = signal(false);
  
  // Filter options
  searchTerm = signal('');
  statusFilter = signal<SupplierStatus | 'ALL'>('ALL');
  typeFilter = signal<SupplierType | 'ALL'>('ALL');
  
  // Enum references for template
  SupplierStatus = SupplierStatus;
  SupplierType = SupplierType;
  
  // Statistics
  stats = signal({
    total: 0,
    active: 0,
    inactive: 0,
    blocked: 0
  });

  constructor(
    private supplierService: SupplierService,
    private router: Router
  ) {}

  async ngOnInit() {
    await this.loadSuppliers();
  }

  async loadSuppliers() {
    this.loading.set(true);
    try {
      const allSuppliers = await this.supplierService.getSuppliers();
      this.suppliers.set(allSuppliers);
      this.applyFilters();
      this.calculateStats();
    } catch (error) {
      console.error('Error loading suppliers:', error);
    } finally {
      this.loading.set(false);
    }
  }

  applyFilters() {
    let filtered = this.suppliers();
    
    // Apply search term
    const search = this.searchTerm().toLowerCase();
    if (search) {
      filtered = filtered.filter(s =>
        s.supplierName.toLowerCase().includes(search) ||
        s.supplierCode.toLowerCase().includes(search) ||
        s.email?.toLowerCase().includes(search) ||
        s.phone?.includes(search)
      );
    }
    
    // Apply status filter
    if (this.statusFilter() !== 'ALL') {
      filtered = filtered.filter(s => s.status === this.statusFilter());
    }
    
    // Apply type filter
    if (this.typeFilter() !== 'ALL') {
      filtered = filtered.filter(s => s.supplierType === this.typeFilter());
    }
    
    this.filteredSuppliers.set(filtered);
  }

  calculateStats() {
    const all = this.suppliers();
    this.stats.set({
      total: all.length,
      active: all.filter(s => s.status === SupplierStatus.ACTIVE).length,
      inactive: all.filter(s => s.status === SupplierStatus.INACTIVE).length,
      blocked: all.filter(s => s.status === SupplierStatus.BLOCKED).length
    });
  }

  onSearchChange() {
    this.applyFilters();
  }

  onStatusFilterChange() {
    this.applyFilters();
  }

  onTypeFilterChange() {
    this.applyFilters();
  }

  createSupplier() {
    this.router.navigate(['/procurement/suppliers/new']);
  }

  editSupplier(supplier: Supplier) {
    this.router.navigate(['/procurement/suppliers/edit', supplier.id]);
  }

  viewSupplier(supplier: Supplier) {
    this.router.navigate(['/procurement/suppliers/view', supplier.id]);
  }

  async toggleSupplierStatus(supplier: Supplier) {
    try {
      const newStatus = supplier.status === SupplierStatus.ACTIVE 
        ? SupplierStatus.INACTIVE 
        : SupplierStatus.ACTIVE;
      
      await this.supplierService.updateSupplierStatus(supplier.id, newStatus);
      await this.loadSuppliers();
    } catch (error) {
      console.error('Error updating supplier status:', error);
    }
  }

  async blockSupplier(supplier: Supplier) {
    if (confirm(`Are you sure you want to block ${supplier.supplierName}?`)) {
      try {
        await this.supplierService.updateSupplierStatus(
          supplier.id, 
          SupplierStatus.BLOCKED
        );
        await this.loadSuppliers();
      } catch (error) {
        console.error('Error blocking supplier:', error);
      }
    }
  }

  async deleteSupplier(supplier: Supplier) {
    if (confirm(`Are you sure you want to delete ${supplier.supplierName}? This action cannot be undone.`)) {
      try {
        await this.supplierService.deleteSupplier(supplier.id);
        await this.loadSuppliers();
      } catch (error) {
        console.error('Error deleting supplier:', error);
      }
    }
  }

  getStatusBadgeClass(status: SupplierStatus): string {
    switch (status) {
      case SupplierStatus.ACTIVE:
        return 'bg-success';
      case SupplierStatus.INACTIVE:
        return 'bg-secondary';
      case SupplierStatus.BLOCKED:
        return 'bg-danger';
      default:
        return 'bg-secondary';
    }
  }

  getTypeBadgeClass(type: SupplierType): string {
    switch (type) {
      case SupplierType.MANUFACTURER:
        return 'bg-primary';
      case SupplierType.DISTRIBUTOR:
        return 'bg-info';
      case SupplierType.WHOLESALER:
        return 'bg-warning';
      case SupplierType.IMPORTER:
        return 'bg-dark';
      case SupplierType.SERVICE_PROVIDER:
        return 'bg-secondary';
      default:
        return 'bg-secondary';
    }
  }

  formatCurrency(amount: number): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  }

  getBalanceClass(balance: number): string {
    if (balance === 0) return 'text-muted';
    return balance > 0 ? 'text-danger' : 'text-success';
  }
}
