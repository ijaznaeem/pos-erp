import { Injectable } from '@angular/core';
import Dexie from 'dexie';
import { 
  Supplier, 
  CreateSupplierDto, 
  UpdateSupplierDto,
  SupplierStatus 
} from '../models/supplier.model';
import { db } from '../../../shared/database/erp-database';

/**
 * Supplier Service
 * Manages supplier master data
 */
@Injectable({
  providedIn: 'root'
})
export class SupplierService {

  /**
   * Get all suppliers for tenant
   */
  async getSuppliers(tenantId: string, includeInactive = false): Promise<Supplier[]> {
    const query = db.suppliers.where('tenantId').equals(tenantId);
    
    const suppliers = await query.toArray();
    
    if (!includeInactive) {
      return suppliers.filter(s => !s.isDeleted && s.status === SupplierStatus.ACTIVE);
    }
    
    return suppliers.filter(s => !s.isDeleted);
  }

  /**
   * Get supplier by ID
   */
  async getSupplierById(id: string): Promise<Supplier | undefined> {
    return db.suppliers.get(id);
  }

  /**
   * Get supplier by code
   */
  async getSupplierByCode(tenantId: string, supplierCode: string): Promise<Supplier | undefined> {
    return db.suppliers
      .where('[tenantId+supplierCode]')
      .equals([tenantId, supplierCode])
      .first();
  }

  /**
   * Create new supplier
   */
  async createSupplier(tenantId: string, dto: CreateSupplierDto, userId: string): Promise<Supplier> {
    // Generate supplier code
    const supplierCode = await this.generateSupplierCode(tenantId);
    
    const supplier: Supplier = {
      id: `supplier-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      tenantId,
      supplierCode,
      supplierName: dto.supplierName,
      supplierType: dto.supplierType,
      status: SupplierStatus.ACTIVE,
      email: dto.email,
      phone: dto.phone,
      address: dto.address,
      city: dto.city,
      country: dto.country,
      paymentTerms: dto.paymentTerms,
      creditLimit: dto.creditLimit,
      currentBalance: 0,
      contacts: dto.contacts || [],
      bankAccounts: dto.bankAccounts || [],
      productCategories: dto.productCategories || [],
      taxIdNumber: dto.taxIdNumber,
      notes: dto.notes,
      createdAt: new Date(),
      updatedAt: new Date(),
      createdBy: userId,
      isDeleted: false
    };

    await db.suppliers.add(supplier);
    return supplier;
  }

  /**
   * Update supplier
   */
  async updateSupplier(id: string, dto: UpdateSupplierDto): Promise<void> {
    const updates: Partial<Supplier> = {
      ...dto,
      updatedAt: new Date()
    };

    await db.suppliers.update(id, updates);
  }

  /**
   * Update supplier balance
   */
  async updateSupplierBalance(supplierId: string, amount: number): Promise<void> {
    const supplier = await this.getSupplierById(supplierId);
    if (!supplier) {
      throw new Error('Supplier not found');
    }

    await db.suppliers.update(supplierId, {
      currentBalance: supplier.currentBalance + amount,
      updatedAt: new Date()
    });
  }

  /**
   * Block/Unblock supplier
   */
  async updateSupplierStatus(id: string, status: SupplierStatus): Promise<void> {
    await db.suppliers.update(id, {
      status,
      updatedAt: new Date()
    });
  }

  /**
   * Delete supplier (soft delete)
   */
  async deleteSupplier(id: string): Promise<void> {
    await db.suppliers.update(id, {
      isDeleted: true,
      status: SupplierStatus.INACTIVE,
      updatedAt: new Date()
    });
  }

  /**
   * Search suppliers
   */
  async searchSuppliers(tenantId: string, searchTerm: string): Promise<Supplier[]> {
    const suppliers = await this.getSuppliers(tenantId, false);
    const term = searchTerm.toLowerCase();
    
    return suppliers.filter(s => 
      s.supplierName.toLowerCase().includes(term) ||
      s.supplierCode.toLowerCase().includes(term) ||
      s.email.toLowerCase().includes(term) ||
      s.phone.includes(term)
    );
  }

  /**
   * Get suppliers by category
   */
  async getSuppliersByCategory(tenantId: string, category: string): Promise<Supplier[]> {
    const suppliers = await this.getSuppliers(tenantId, false);
    return suppliers.filter(s => s.productCategories.includes(category));
  }

  /**
   * Get supplier statistics
   */
  async getSupplierStats(supplierId: string): Promise<{
    totalPurchaseOrders: number;
    totalPurchaseAmount: number;
    averageOrderValue: number;
    onTimeDeliveryRate: number;
    qualityRating: number;
  }> {
    // This would integrate with purchase orders
    // Simplified for now
    return {
      totalPurchaseOrders: 0,
      totalPurchaseAmount: 0,
      averageOrderValue: 0,
      onTimeDeliveryRate: 0,
      qualityRating: 0
    };
  }

  /**
   * Generate unique supplier code
   */
  private async generateSupplierCode(tenantId: string): Promise<string> {
    const suppliers = await db.suppliers
      .where('tenantId')
      .equals(tenantId)
      .toArray();
    
    const maxNumber = suppliers.reduce((max, s) => {
      const match = s.supplierCode.match(/SUP(\d{5})/);
      if (match) {
        const num = parseInt(match[1], 10);
        return num > max ? num : max;
      }
      return max;
    }, 0);
    
    const nextNumber = maxNumber + 1;
    return `SUP${nextNumber.toString().padStart(5, '0')}`;
  }
}
