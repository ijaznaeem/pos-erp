/**
 * Inventory Management Models
 * Supports FIFO and Weighted Average Costing
 */

export enum ValuationMethod {
  FIFO = 'FIFO',                           // First In, First Out
  WEIGHTED_AVERAGE = 'WEIGHTED_AVERAGE',   // Weighted Average Cost
  SPECIFIC_IDENTIFICATION = 'SPECIFIC_IDENTIFICATION'
}

export enum StockMovementType {
  PURCHASE = 'PURCHASE',             // Stock in from supplier
  SALE = 'SALE',                     // Stock out to customer
  ADJUSTMENT = 'ADJUSTMENT',         // Manual adjustment (stock take)
  TRANSFER = 'TRANSFER',             // Between warehouses
  RETURN = 'RETURN',                 // Customer return
  DAMAGE = 'DAMAGE',                 // Damaged/spoiled goods
  PRODUCTION = 'PRODUCTION'          // Manufacturing
}

export enum ProductType {
  FINISHED_GOODS = 'FINISHED_GOODS',
  RAW_MATERIAL = 'RAW_MATERIAL',
  WORK_IN_PROGRESS = 'WORK_IN_PROGRESS',
  SERVICE = 'SERVICE'
}

/**
 * Product Master Data
 */
export interface Product {
  id: string;                        // UUID
  tenantId: string;
  
  // Basic info
  sku: string;                       // Stock Keeping Unit
  barcode?: string;
  productName: string;
  description?: string;
  productType: ProductType;
  
  // Categories
  categoryId?: string;
  brandId?: string;
  
  // Pricing
  costPrice: number;                 // Purchase cost
  sellingPrice: number;              // Default selling price
  currency: string;
  
  // Inventory
  unit: string;                      // e.g., "pcs", "kg", "liter"
  minStockLevel: number;             // Reorder point
  maxStockLevel: number;
  
  // Accounting
  inventoryAccountNumber: number;    // e.g., 1301
  cogsAccountNumber: number;         // e.g., 5100
  salesAccountNumber: number;        // e.g., 4100
  
  // Settings
  isActive: boolean;
  trackInventory: boolean;           // False for services
  allowNegativeStock: boolean;
  
  // Metadata
  createdAt: Date;
  createdBy: string;
  lastModifiedAt: Date;
  version: number;
}

/**
 * Warehouse/Location
 */
export interface Warehouse {
  id: string;
  tenantId: string;
  code: string;                      // e.g., "WH001"
  name: string;
  address?: string;
  isActive: boolean;
  isDefault: boolean;
}

/**
 * Stock Level
 * Current quantity at a warehouse
 */
export interface StockLevel {
  id: string;
  tenantId: string;
  productId: string;
  warehouseId: string;
  
  // Quantities
  quantityOnHand: number;            // Physical stock
  quantityAllocated: number;         // Reserved for orders
  quantityAvailable: number;         // OnHand - Allocated
  
  // Valuation
  totalValue: number;                // Current inventory value
  averageCost: number;               // For Weighted Average method
  
  // Metadata
  lastCountDate?: Date;
  lastMovementDate?: Date;
}

/**
 * Stock Movement (Transaction)
 */
export interface StockMovement {
  id: string;
  tenantId: string;
  
  // What moved
  productId: string;
  productSku: string;                // Denormalized for display
  productName: string;
  
  // Where
  warehouseId: string;
  warehouseName: string;
  
  // Movement details
  movementType: StockMovementType;
  movementDate: Date;
  quantity: number;                  // Positive for IN, Negative for OUT
  unitCost: number;                  // Cost per unit
  totalCost: number;                 // quantity * unitCost
  
  // References
  referenceType?: string;            // e.g., "INVOICE", "PURCHASE_ORDER"
  referenceId?: string;
  referenceNumber?: string;
  
  // Accounting link
  journalEntryId?: string;           // Linked journal entry
  
  // Metadata
  notes?: string;
  createdAt: Date;
  createdBy: string;
  
  // Sync
  version: number;
  syncStatus?: 'synced' | 'pending';
}

/**
 * FIFO Layer
 * Tracks cost layers for FIFO costing
 */
export interface FIFOLayer {
  id: string;
  tenantId: string;
  productId: string;
  warehouseId: string;
  
  // Layer details
  purchaseDate: Date;
  purchaseMovementId: string;        // Reference to original purchase
  unitCost: number;
  
  // Quantities
  originalQuantity: number;
  remainingQuantity: number;
  
  // Status
  isFullyConsumed: boolean;
  consumedAt?: Date;
}

/**
 * Stock Valuation Report
 */
export interface StockValuationEntry {
  productId: string;
  productSku: string;
  productName: string;
  warehouseId: string;
  warehouseName: string;
  
  quantityOnHand: number;
  unitCost: number;
  totalValue: number;
  
  // For FIFO
  fifoLayers?: {
    quantity: number;
    unitCost: number;
    value: number;
  }[];
}

export interface StockValuationReport {
  tenantId: string;
  asOfDate: Date;
  valuationMethod: ValuationMethod;
  entries: StockValuationEntry[];
  totalInventoryValue: number;
  generatedAt: Date;
}

/**
 * COGS Calculation Result
 * When selling inventory, calculate the cost
 */
export interface COGSCalculation {
  productId: string;
  quantitySold: number;
  totalCOGS: number;
  averageCostPerUnit: number;
  
  // For FIFO - which layers were consumed
  layersConsumed?: {
    layerId: string;
    quantity: number;
    unitCost: number;
    totalCost: number;
  }[];
  
  // Journal entry to post
  journalEntry: {
    debitAccount: number;            // COGS account
    creditAccount: number;           // Inventory account
    amount: number;
    description: string;
  };
}

/**
 * Stock Adjustment DTO
 */
export interface CreateStockAdjustmentDto {
  tenantId: string;
  productId: string;
  warehouseId: string;
  movementType: StockMovementType;
  quantity: number;                  // Can be negative for decreases
  unitCost?: number;                 // Required for purchases
  notes?: string;
  referenceType?: string;
  referenceId?: string;
}

/**
 * Low Stock Alert
 */
export interface LowStockAlert {
  productId: string;
  productSku: string;
  productName: string;
  warehouseId: string;
  currentQuantity: number;
  minStockLevel: number;
  quantityNeeded: number;            // minStock - currentQuantity
  daysOfStockRemaining?: number;     // Based on average daily usage
}
