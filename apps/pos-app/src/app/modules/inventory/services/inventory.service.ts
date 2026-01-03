import { Injectable } from '@angular/core';
import { db } from '../../../shared/database/erp-database';
import {
  StockAdjustment,
  PhysicalCount,
  PhysicalCountLine,
  StockTransfer,
  CreateStockAdjustmentDto,
  CreatePhysicalCountDto,
  CreateStockTransferDto,
  AdjustmentType,
  PhysicalCountStatus,
  TransferStatus,
  InventoryValuationReport,
  InventoryValuationItem,
  CategoryValuation,
  SlowMovingItem,
  CostVarianceReport,
  CostVarianceItem
} from '../models/inventory.model';
import { JournalEntryService } from '../../accounting/services/journal-entry.service';
import { TransactionSource } from '../../accounting/models/journal-entry.model';

/**
 * Inventory Service
 * Handles stock adjustments, physical counts, transfers, and valuation
 */
@Injectable({
  providedIn: 'root'
})
export class InventoryService {
  constructor(
    private journalService: JournalEntryService
  ) {}

  /**
   * Create stock adjustment
   */
  async createStockAdjustment(dto: CreateStockAdjustmentDto): Promise<StockAdjustment> {
    // Get current stock level
    const stockLevel = await db.stockLevels
      .where(['tenantId+productId+locationId'])
      .equals([dto.tenantId, dto.productId, dto.locationId])
      .first();

    if (!stockLevel) {
      throw new Error('Stock level not found');
    }

    // Get product
    const product = await db.products.get(dto.productId);
    if (!product) {
      throw new Error('Product not found');
    }

    const systemQuantity = stockLevel.quantityOnHand;
    const newQuantity = dto.adjustmentType === AdjustmentType.INCREASE
      ? systemQuantity + dto.adjustmentQuantity
      : systemQuantity - dto.adjustmentQuantity;

    // Generate adjustment number
    const adjustmentNumber = await this.generateAdjustmentNumber(dto.tenantId);

    const adjustment: StockAdjustment = {
      id: this.generateId(),
      tenantId: dto.tenantId,
      adjustmentNumber,
      adjustmentDate: dto.adjustmentDate,
      productId: dto.productId,
      productSKU: product.sku,
      productName: product.name,
      locationId: dto.locationId,
      locationName: 'Main Warehouse', // TODO: Get from location master
      adjustmentType: dto.adjustmentType,
      reason: dto.reason,
      reasonNotes: dto.reasonNotes,
      systemQuantity,
      adjustmentQuantity: dto.adjustmentQuantity,
      newQuantity,
      unitCost: dto.unitCost,
      totalCost: dto.adjustmentQuantity * dto.unitCost,
      status: 'DRAFT',
      referenceNumber: dto.referenceNumber,
      createdBy: dto.createdBy,
      createdAt: new Date()
    };

    // TODO: Save to IndexedDB
    console.log('Stock adjustment created:', adjustment);

    return adjustment;
  }

  /**
   * Post stock adjustment (update stock and create journal entry)
   */
  async postStockAdjustment(adjustmentId: string): Promise<void> {
    // TODO: Implement
    // 1. Update stock level
    // 2. Create journal entry (Dr/Cr Inventory account)
    // 3. Update adjustment status to POSTED
    // 4. Add to sync queue
  }

  /**
   * Create physical count
   */
  async createPhysicalCount(dto: CreatePhysicalCountDto): Promise<PhysicalCount> {
    const countNumber = await this.generateCountNumber(dto.tenantId);

    // Get all products in location
    const stockLevels = await db.stockLevels
      .where(['tenantId+locationId'])
      .equals([dto.tenantId, dto.locationId])
      .toArray();

    const physicalCount: PhysicalCount = {
      id: this.generateId(),
      tenantId: dto.tenantId,
      countNumber,
      countDate: dto.countDate,
      locationId: dto.locationId,
      locationName: 'Main Warehouse', // TODO: Get from location master
      status: PhysicalCountStatus.DRAFT,
      totalItems: stockLevels.length,
      countedItems: 0,
      varianceItems: 0,
      counters: dto.counters,
      supervisor: dto.supervisor,
      notes: dto.notes,
      adjustmentIds: [],
      createdBy: dto.createdBy,
      createdAt: new Date()
    };

    // Create count lines for each product
    const countLines: PhysicalCountLine[] = stockLevels.map((stock, index) => ({
      id: this.generateId(),
      physicalCountId: physicalCount.id,
      lineNumber: index + 1,
      productId: stock.productId,
      productSKU: stock.productSKU,
      productName: stock.productName,
      systemQuantity: stock.quantityOnHand,
      countedQuantity: 0,
      varianceQuantity: 0,
      variancePercentage: 0,
      unitCost: stock.averageCost,
      varianceValue: 0,
      verified: false,
      requiresAdjustment: false
    }));

    // TODO: Save to IndexedDB
    console.log('Physical count created:', physicalCount);
    console.log('Count lines:', countLines.length);

    return physicalCount;
  }

  /**
   * Update count line with counted quantity
   */
  async updateCountLine(lineId: string, countedQuantity: number, countedBy: string): Promise<void> {
    // TODO: Implement
    // 1. Load count line
    // 2. Update counted quantity
    // 3. Calculate variance
    // 4. Update count progress
  }

  /**
   * Reconcile physical count (create adjustments for variances)
   */
  async reconcilePhysicalCount(countId: string, reconciledBy: string): Promise<string[]> {
    // TODO: Implement
    // 1. Load count and lines
    // 2. For each line with variance, create adjustment
    // 3. Post adjustments
    // 4. Update count status to RECONCILED
    // 5. Return adjustment IDs

    return [];
  }

  /**
   * Create stock transfer
   */
  async createStockTransfer(dto: CreateStockTransferDto): Promise<StockTransfer> {
    const transferNumber = await this.generateTransferNumber(dto.tenantId);

    let totalValue = 0;
    const lines = await Promise.all(
      dto.lines.map(async (line, index) => {
        const product = await db.products.get(line.productId);
        if (!product) {
          throw new Error(`Product not found: ${line.productId}`);
        }

        const stockLevel = await db.stockLevels
          .where(['tenantId+productId+locationId'])
          .equals([dto.tenantId, line.productId, dto.fromLocationId])
          .first();

        if (!stockLevel || stockLevel.quantityOnHand < line.requestedQuantity) {
          throw new Error(`Insufficient stock for ${product.name}`);
        }

        const lineCost = line.requestedQuantity * stockLevel.averageCost;
        totalValue += lineCost;

        return {
          id: this.generateId(),
          transferId: '',
          lineNumber: index + 1,
          productId: line.productId,
          productSKU: product.sku,
          productName: product.name,
          requestedQuantity: line.requestedQuantity,
          shippedQuantity: 0,
          receivedQuantity: 0,
          unitCost: stockLevel.averageCost,
          totalCost: lineCost,
          lineStatus: 'PENDING' as const,
          notes: undefined
        };
      })
    );

    const transfer: StockTransfer = {
      id: this.generateId(),
      tenantId: dto.tenantId,
      transferNumber,
      transferDate: dto.transferDate,
      fromLocationId: dto.fromLocationId,
      fromLocationName: 'Main Warehouse', // TODO: Get from location master
      toLocationId: dto.toLocationId,
      toLocationName: 'Branch Store', // TODO: Get from location master
      status: TransferStatus.PENDING,
      lines,
      totalItems: lines.length,
      totalValue,
      referenceNumber: dto.referenceNumber,
      notes: dto.notes,
      shippingNotes: dto.shippingNotes,
      createdBy: dto.createdBy,
      createdAt: new Date()
    };

    // Update transfer ID in lines
    transfer.lines.forEach(line => {
      line.transferId = transfer.id;
    });

    // TODO: Save to IndexedDB
    console.log('Stock transfer created:', transfer);

    return transfer;
  }

  /**
   * Ship transfer (reduce stock at source location)
   */
  async shipTransfer(transferId: string, shippedBy: string): Promise<void> {
    // TODO: Implement
    // 1. Load transfer
    // 2. Reduce stock at from location
    // 3. Update transfer status to IN_TRANSIT
    // 4. Record shipped date and by
  }

  /**
   * Receive transfer (increase stock at destination location)
   */
  async receiveTransfer(transferId: string, receivedBy: string): Promise<void> {
    // TODO: Implement
    // 1. Load transfer
    // 2. Increase stock at to location
    // 3. Update transfer status to RECEIVED
    // 4. Record received date and by
    // 5. Create journal entry if needed (inter-location transfer)
  }

  /**
   * Generate inventory valuation report
   */
  async generateValuationReport(tenantId: string, locationId?: string): Promise<InventoryValuationReport> {
    let query = db.stockLevels.where('tenantId').equals(tenantId);
    
    if (locationId) {
      query = db.stockLevels
        .where(['tenantId+locationId'])
        .equals([tenantId, locationId]);
    }

    const stockLevels = await query.toArray();
    
    const items: InventoryValuationItem[] = await Promise.all(
      stockLevels.map(async (stock) => {
        const product = await db.products.get(stock.productId);
        
        return {
          productId: stock.productId,
          productSKU: stock.productSKU,
          productName: stock.productName,
          category: product?.category || 'Uncategorized',
          locationId: stock.locationId,
          locationName: 'Location', // TODO: Get from location master
          quantity: stock.quantityOnHand,
          averageCost: stock.averageCost,
          totalValue: stock.quantityOnHand * stock.averageCost,
          lastCost: stock.lastCost,
          reorderPoint: stock.reorderPoint,
          isLowStock: stock.quantityOnHand <= stock.reorderPoint,
          isOutOfStock: stock.quantityOnHand === 0,
          daysOfStock: undefined // TODO: Calculate based on sales velocity
        };
      })
    );

    // Group by category
    const byCategory = new Map<string, CategoryValuation>();
    let totalQuantity = 0;
    let totalValue = 0;

    items.forEach(item => {
      totalQuantity += item.quantity;
      totalValue += item.totalValue;

      const existing = byCategory.get(item.category);
      if (existing) {
        existing.totalQuantity += item.quantity;
        existing.totalValue += item.totalValue;
        existing.itemCount++;
      } else {
        byCategory.set(item.category, {
          category: item.category,
          totalQuantity: item.quantity,
          totalValue: item.totalValue,
          itemCount: 1,
          percentageOfTotal: 0
        });
      }
    });

    // Calculate percentages
    byCategory.forEach(cat => {
      cat.percentageOfTotal = totalValue > 0 ? (cat.totalValue / totalValue) * 100 : 0;
    });

    return {
      tenantId,
      reportDate: new Date(),
      locationId,
      items,
      totalQuantity,
      totalValue,
      byCategory,
      generatedAt: new Date()
    };
  }

  /**
   * Generate slow moving inventory report
   */
  async generateSlowMovingReport(tenantId: string, daysThreshold: number = 90): Promise<SlowMovingItem[]> {
    const stockLevels = await db.stockLevels
      .where('tenantId')
      .equals(tenantId)
      .toArray();

    const slowMovingItems: SlowMovingItem[] = [];

    for (const stock of stockLevels) {
      // TODO: Get last sale date from sales transactions
      const lastSaleDate = new Date(Date.now() - 120 * 24 * 60 * 60 * 1000); // Mock: 120 days ago
      const daysSinceLastSale = Math.floor(
        (Date.now() - lastSaleDate.getTime()) / (24 * 60 * 60 * 1000)
      );

      if (daysSinceLastSale >= daysThreshold && stock.quantityOnHand > 0) {
        const product = await db.products.get(stock.productId);
        
        slowMovingItems.push({
          productId: stock.productId,
          productSKU: stock.productSKU,
          productName: stock.productName,
          category: product?.category || 'Uncategorized',
          quantity: stock.quantityOnHand,
          value: stock.quantityOnHand * stock.averageCost,
          averageCost: stock.averageCost,
          lastSaleDate,
          daysSinceLastSale,
          lastPurchaseDate: undefined, // TODO: Get from purchase transactions
          daysOfStock: 999, // TODO: Calculate based on average daily sales
          turnoverRate: 0.5, // TODO: Calculate actual turnover
          locationId: stock.locationId,
          locationName: 'Location' // TODO: Get from location master
        });
      }
    }

    // Sort by days since last sale (descending)
    slowMovingItems.sort((a, b) => b.daysSinceLastSale - a.daysSinceLastSale);

    return slowMovingItems;
  }

  /**
   * Generate cost variance report
   */
  async generateCostVarianceReport(
    tenantId: string,
    periodStart: Date,
    periodEnd: Date
  ): Promise<CostVarianceReport> {
    // TODO: Implement full cost variance analysis
    // This requires tracking standard costs and actual costs from purchases

    const items: CostVarianceItem[] = [];
    let favorableVariance = 0;
    let unfavorableVariance = 0;

    // Mock data for demonstration
    const products = await db.products
      .where('tenantId')
      .equals(tenantId)
      .limit(10)
      .toArray();

    products.forEach(product => {
      const standardCost = product.standardCost;
      const actualCost = standardCost * (0.9 + Math.random() * 0.2); // Mock: ±10% variance
      const variance = actualCost - standardCost;
      const isFavorable = variance < 0;

      if (isFavorable) {
        favorableVariance += Math.abs(variance);
      } else {
        unfavorableVariance += variance;
      }

      items.push({
        productId: product.id,
        productSKU: product.sku,
        productName: product.name,
        standardCost,
        actualCost,
        variance,
        variancePercentage: standardCost > 0 ? (variance / standardCost) * 100 : 0,
        quantitySold: 10, // Mock
        totalVariance: variance * 10,
        isFavorable
      });
    });

    return {
      tenantId,
      periodStart,
      periodEnd,
      items,
      totalVariance: unfavorableVariance - favorableVariance,
      favorableVariance,
      unfavorableVariance,
      generatedAt: new Date()
    };
  }

  /**
   * Helper methods
   */
  private async generateAdjustmentNumber(tenantId: string): Promise<string> {
    const year = new Date().getFullYear();
    const count = 1; // TODO: Get actual count from database
    return `ADJ-${year}-${count.toString().padStart(6, '0')}`;
  }

  private async generateCountNumber(tenantId: string): Promise<string> {
    const year = new Date().getFullYear();
    const count = 1; // TODO: Get actual count from database
    return `CNT-${year}-${count.toString().padStart(6, '0')}`;
  }

  private async generateTransferNumber(tenantId: string): Promise<string> {
    const year = new Date().getFullYear();
    const count = 1; // TODO: Get actual count from database
    return `TRF-${year}-${count.toString().padStart(6, '0')}`;
  }

  private generateId(): string {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }
}
