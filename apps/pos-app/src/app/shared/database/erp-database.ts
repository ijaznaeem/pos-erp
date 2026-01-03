import Dexie, { Table } from 'dexie';
import { ChartOfAccount } from '../../modules/accounting/models/chart-of-accounts.model';
import { JournalEntry } from '../../modules/accounting/models/journal-entry.model';
import { Product, StockMovement, StockLevel, FIFOLayer } from '../../modules/inventory/models/inventory.model';
import { Customer, Invoice, Payment } from '../../modules/credit-sales/models/credit-sales.model';
import { Supplier } from '../../modules/procurement/models/supplier.model';
import { PurchaseOrder, GoodsReceipt } from '../../modules/procurement/models/purchase-order.model';
import { SalesOrder, OrderFulfillment } from '../../modules/sales/models/sales-order.model';
import { SyncOperation, SyncConflict } from '../models/sync-operation.model';
import { Tenant } from '../../modules/core/models/tenant.model';

/**
 * ERP Database Schema using Dexie.js
 * 
 * This is the offline-first database that stores all ERP data locally.
 * Data is synced with the server when online.
 */
export class ERPDatabase extends Dexie {
  // Core tables
  tenants!: Table<Tenant, string>;
  
  // Accounting tables
  chartOfAccounts!: Table<ChartOfAccount, string>;
  journalEntries!: Table<JournalEntry, string>;
  
  // Inventory tables
  products!: Table<Product, string>;
  stockMovements!: Table<StockMovement, string>;
  stockLevels!: Table<StockLevel, string>;
  fifoLayers!: Table<FIFOLayer, string>;
  
  // Credit/Sales tables
  customers!: Table<Customer, string>;
  invoices!: Table<Invoice, string>;
  payments!: Table<Payment, string>;
  
  // Procurement tables
  suppliers!: Table<Supplier, string>;
  purchaseOrders!: Table<PurchaseOrder, string>;
  goodsReceipts!: Table<GoodsReceipt, string>;
  
  // Sales Order tables
  salesOrders!: Table<SalesOrder, string>;
  orderFulfillments!: Table<OrderFulfillment, string>;
  
  // Sync infrastructure
  syncQueue!: Table<SyncOperation, string>;
  syncConflicts!: Table<SyncConflict, string>;
  
  // Metadata table for system settings
  metadata!: Table<{ key: string; value: any }, string>;

  constructor() {
    super('ERPDatabase');
    
    this.version(3).stores({
      // Core
      tenants: 'id, subdomain, subscriptionStatus',
      
      // Accounting
      chartOfAccounts: 'id, tenantId, accountNumber, [tenantId+accountNumber], category, isActive',
      journalEntries: 'id, tenantId, journalNumber, [tenantId+fiscalPeriod], status, entryDate, postingDate, fiscalYear',
      
      // Inventory
      products: 'id, tenantId, sku, [tenantId+sku], barcode, isActive, productType',
      stockMovements: 'id, tenantId, productId, [tenantId+productId], warehouseId, movementDate, movementType',
      stockLevels: 'id, tenantId, [tenantId+productId+warehouseId], productId, warehouseId',
      fifoLayers: 'id, tenantId, [tenantId+productId+warehouseId], productId, warehouseId, isFullyConsumed',
      
      // Credit/Sales
      customers: 'id, tenantId, customerNumber, [tenantId+customerNumber], isActive',
      invoices: 'id, tenantId, invoiceNumber, [tenantId+customerId], customerId, invoiceDate, status',
      payments: 'id, tenantId, paymentNumber, [tenantId+customerId], customerId, paymentDate',
      
      // Procurement
      suppliers: 'id, tenantId, supplierCode, [tenantId+supplierCode], status, isDeleted',
      purchaseOrders: 'id, tenantId, poNumber, [tenantId+supplierId], supplierId, poDate, status, isDeleted',
      goodsReceipts: 'id, tenantId, receiptNumber, [tenantId+purchaseOrderId], purchaseOrderId, receiptDate',
      
      // Sales Orders
      salesOrders: 'id, tenantId, orderNumber, [tenantId+customerId], customerId, orderDate, status, isDeleted',
      orderFulfillments: 'id, tenantId, fulfillmentNumber, [tenantId+salesOrderId], salesOrderId, fulfillmentDate',
      
      // Sync
      syncQueue: 'id, tenantId, status, [tenantId+status], priority, createdAt, scheduledAt, entityType',
      syncConflicts: 'id, tenantId, operationId, isResolved, [tenantId+isResolved], detectedAt',
      
      // Metadata
      metadata: 'key'
    });
  }

  /**
   * Get current tenant ID from session
   */
  async getCurrentTenantId(): Promise<string> {
    const metadata = await this.metadata.get('currentTenantId');
    return metadata?.value || '';
  }

  /**
   * Set current tenant ID
   */
  async setCurrentTenantId(tenantId: string): Promise<void> {
    await this.metadata.put({ key: 'currentTenantId', value: tenantId });
  }

  /**
   * Clear all data for a tenant (useful for logout or switching tenants)
   */
  async clearTenantData(tenantId: string): Promise<void> {
    // Delete in multiple transactions to avoid Dexie's transaction limit
    await this.chartOfAccounts.where('tenantId').equals(tenantId).delete();
    await this.journalEntries.where('tenantId').equals(tenantId).delete();
    await this.products.where('tenantId').equals(tenantId).delete();
    await this.stockMovements.where('tenantId').equals(tenantId).delete();
    await this.suppliers.where('tenantId').equals(tenantId).delete();
    await this.purchaseOrders.where('tenantId').equals(tenantId).delete();
    await this.goodsReceipts.where('tenantId').equals(tenantId).delete();    await this.salesOrders.where('tenantId').equals(tenantId).delete();
    await this.orderFulfillments.where('tenantId').equals(tenantId).delete();    await this.stockLevels.where('tenantId').equals(tenantId).delete();
    await this.fifoLayers.where('tenantId').equals(tenantId).delete();
    await this.customers.where('tenantId').equals(tenantId).delete();
    await this.invoices.where('tenantId').equals(tenantId).delete();
    await this.payments.where('tenantId').equals(tenantId).delete();
    await this.syncQueue.where('tenantId').equals(tenantId).delete();
    await this.syncConflicts.where('tenantId').equals(tenantId).delete();
  }

  /**
   * Get database statistics
   */
  async getStatistics(): Promise<{
    totalRecords: number;
    byTable: Record<string, number>;
    estimatedSizeMB: number;
  }> {
    const counts = {
      tenants: await this.tenants.count(),
      chartOfAccounts: await this.chartOfAccounts.count(),
      journalEntries: await this.journalEntries.count(),
      products: await this.products.count(),
      stockMovements: await this.stockMovements.count(),
      stockLevels: await this.stockLevels.count(),
      fifoLayers: await this.fifoLayers.count(),
      suppliers: await this.suppliers.count(),
      purchaseOrders: await this.purchaseOrders.count(),
      goodsReceipts: await this.goodsReceipts.count(),
      salesOrders: await this.salesOrders.count(),
      orderFulfillments: await this.orderFulfillments.count(),
      customers: await this.customers.count(),
      invoices: await this.invoices.count(),
      payments: await this.payments.count(),
      syncQueue: await this.syncQueue.count(),
      syncConflicts: await this.syncConflicts.count()
    };

    const totalRecords = Object.values(counts).reduce((sum, count) => sum + count, 0);

    // Rough estimate: average 1KB per record
    const estimatedSizeMB = (totalRecords * 1024) / (1024 * 1024);

    return {
      totalRecords,
      byTable: counts,
      estimatedSizeMB
    };
  }

  /**
   * Export data for backup
   */
  async exportData(tenantId: string): Promise<any> {
    return {
      exportDate: new Date().toISOString(),
      tenantId,
      data: {
        chartOfAccounts: await this.chartOfAccounts.where('tenantId').equals(tenantId).toArray(),
        journalEntries: await this.journalEntries.where('tenantId').equals(tenantId).toArray(),
        products: await this.products.where('tenantId').equals(tenantId).toArray(),
        stockMovements: await this.stockMovements.where('tenantId').equals(tenantId).toArray(),
        suppliers: await this.suppliers.where('tenantId').equals(tenantId).toArray(),
        purchaseOrders: await this.purchaseOrders.where('tenantId').equals(tenantId).toArray(),
        goodsReceipts: await this.goodsReceipts.where('tenantId').equals(tenantId).toArray(),
        salesOrders: await this.salesOrders.where('tenantId').equals(tenantId).toArray(),
        orderFulfillments: await this.orderFulfillments.where('tenantId').equals(tenantId).toArray(),
        customers: await this.customers.where('tenantId').equals(tenantId).toArray(),
        invoices: await this.invoices.where('tenantId').equals(tenantId).toArray(),
        payments: await this.payments.where('tenantId').equals(tenantId).toArray()
      }
    };
  }

  /**
   * Health check - verify database is accessible
   */
  async healthCheck(): Promise<boolean> {
    try {
      await this.metadata.get('healthCheck');
      return true;
    } catch (error) {
      console.error('[ERPDatabase] Health check failed:', error);
      return false;
    }
  }
}

// Create singleton instance
export const db = new ERPDatabase();

/**
 * Initialize database
 * Should be called during app bootstrap
 */
export async function initializeDatabase(): Promise<void> {
  try {
    await db.open();
    console.log('[ERPDatabase] Database opened successfully');
    
    // Run health check
    const isHealthy = await db.healthCheck();
    if (!isHealthy) {
      throw new Error('Database health check failed');
    }
    
    // Set initial metadata if not exists
    const version = await db.metadata.get('schemaVersion');
    if (!version) {
      await db.metadata.put({ key: 'schemaVersion', value: 1 });
      await db.metadata.put({ key: 'createdAt', value: new Date().toISOString() });
    }
  } catch (error) {
    console.error('[ERPDatabase] Failed to initialize database:', error);
    throw error;
  }
}

/**
 * Close database connection
 */
export async function closeDatabase(): Promise<void> {
  try {
    await db.close();
    console.log('[ERPDatabase] Database closed successfully');
  } catch (error) {
    console.error('[ERPDatabase] Failed to close database:', error);
  }
}
