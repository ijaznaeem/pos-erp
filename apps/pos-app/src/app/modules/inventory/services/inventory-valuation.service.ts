import { Injectable } from '@angular/core';
import {
  COGSCalculation,
  FIFOLayer,
  StockMovement,
  StockMovementType,
  ValuationMethod,
  CreateStockAdjustmentDto,
  StockLevel
} from '../models/inventory.model';
import { db } from '../../../shared/database/erp-database';
import { JournalEntryService } from '../../accounting/services/journal-entry.service';
import { JournalEntryType, TransactionSource } from '../../accounting/models/journal-entry.model';
import { SPECIAL_ACCOUNTS } from '../../accounting/models/account-type.enum';

/**
 * Inventory Valuation Service
 * Implements FIFO and Weighted Average costing methods
 * Automatically generates COGS journal entries
 */
@Injectable({
  providedIn: 'root'
})
export class InventoryValuationService {
  constructor(
    private journalService: JournalEntryService
  ) {}

  /**
   * Record a stock movement (purchase or sale)
   */
  async recordStockMovement(dto: CreateStockAdjustmentDto): Promise<StockMovement> {
    const movement: StockMovement = {
      id: this.generateId(),
      tenantId: dto.tenantId,
      productId: dto.productId,
      productSku: '', // TODO: Fetch from product
      productName: '',
      warehouseId: dto.warehouseId,
      warehouseName: '',
      movementType: dto.movementType,
      movementDate: new Date(),
      quantity: dto.quantity,
      unitCost: dto.unitCost || 0,
      totalCost: dto.quantity * (dto.unitCost || 0),
      referenceType: dto.referenceType,
      referenceId: dto.referenceId,
      notes: dto.notes,
      createdAt: new Date(),
      createdBy: 'system', // TODO: Get from auth
      version: 1,
      syncStatus: 'pending'
    };

    // Save movement
    await db.stockMovements.add(movement);

    // Update stock level
    await this.updateStockLevel(dto.tenantId, dto.productId, dto.warehouseId, dto.quantity);

    // Handle FIFO layers for purchases
    if (dto.movementType === StockMovementType.PURCHASE && dto.unitCost) {
      await this.createFIFOLayer(movement);
    }

    // Generate journal entry for purchases
    if (dto.movementType === StockMovementType.PURCHASE) {
      await this.generatePurchaseJournalEntry(movement);
    }

    return movement;
  }

  /**
   * Calculate COGS for a sale using specified valuation method
   */
  async calculateCOGS(
    tenantId: string,
    productId: string,
    warehouseId: string,
    quantitySold: number,
    method: ValuationMethod
  ): Promise<COGSCalculation> {
    if (method === ValuationMethod.FIFO) {
      return this.calculateCOGSFIFO(tenantId, productId, warehouseId, quantitySold);
    } else {
      return this.calculateCOGSWeightedAverage(tenantId, productId, warehouseId, quantitySold);
    }
  }

  /**
   * Calculate COGS using FIFO method
   */
  private async calculateCOGSFIFO(
    tenantId: string,
    productId: string,
    warehouseId: string,
    quantitySold: number
  ): Promise<COGSCalculation> {
    // Get available FIFO layers (oldest first)
    const layers = await db.fifoLayers
      .where('[tenantId+productId+warehouseId]')
      .equals([tenantId, productId, warehouseId])
      .and(layer => !layer.isFullyConsumed && layer.remainingQuantity > 0)
      .sortBy('purchaseDate');

    let remainingToAllocate = quantitySold;
    let totalCOGS = 0;
    const layersConsumed: COGSCalculation['layersConsumed'] = [];

    // Consume layers in FIFO order
    for (const layer of layers) {
      if (remainingToAllocate <= 0) break;

      const quantityFromThisLayer = Math.min(remainingToAllocate, layer.remainingQuantity);
      const costFromThisLayer = quantityFromThisLayer * layer.unitCost;

      totalCOGS += costFromThisLayer;
      remainingToAllocate -= quantityFromThisLayer;

      layersConsumed.push({
        layerId: layer.id,
        quantity: quantityFromThisLayer,
        unitCost: layer.unitCost,
        totalCost: costFromThisLayer
      });

      // Update layer
      layer.remainingQuantity -= quantityFromThisLayer;
      if (layer.remainingQuantity <= 0) {
        layer.isFullyConsumed = true;
        layer.consumedAt = new Date();
      }
      await db.fifoLayers.put(layer);
    }

    if (remainingToAllocate > 0) {
      console.warn(`[Inventory] FIFO: Not enough stock to cover ${quantitySold} units. Short by ${remainingToAllocate}`);
      // In a real system, this might trigger an alert or prevent the sale
    }

    const product = await db.products.get(productId);

    return {
      productId,
      quantitySold,
      totalCOGS,
      averageCostPerUnit: totalCOGS / quantitySold,
      layersConsumed,
      journalEntry: {
        debitAccount: product?.cogsAccountNumber || SPECIAL_ACCOUNTS.COGS,
        creditAccount: product?.inventoryAccountNumber || SPECIAL_ACCOUNTS.INVENTORY,
        amount: totalCOGS,
        description: `COGS for sale of ${quantitySold} units (FIFO method)`
      }
    };
  }

  /**
   * Calculate COGS using Weighted Average method
   */
  private async calculateCOGSWeightedAverage(
    tenantId: string,
    productId: string,
    warehouseId: string,
    quantitySold: number
  ): Promise<COGSCalculation> {
    // Get current stock level with average cost
    const stockLevel = await db.stockLevels
      .where('[tenantId+productId+warehouseId]')
      .equals([tenantId, productId, warehouseId])
      .first();

    if (!stockLevel || stockLevel.quantityOnHand < quantitySold) {
      console.warn(`[Inventory] Weighted Average: Insufficient stock for ${quantitySold} units`);
    }

    const averageCost = stockLevel?.averageCost || 0;
    const totalCOGS = quantitySold * averageCost;

    const product = await db.products.get(productId);

    return {
      productId,
      quantitySold,
      totalCOGS,
      averageCostPerUnit: averageCost,
      journalEntry: {
        debitAccount: product?.cogsAccountNumber || SPECIAL_ACCOUNTS.COGS,
        creditAccount: product?.inventoryAccountNumber || SPECIAL_ACCOUNTS.INVENTORY,
        amount: totalCOGS,
        description: `COGS for sale of ${quantitySold} units (Weighted Average method)`
      }
    };
  }

  /**
   * Post COGS journal entry
   */
  async postCOGSJournalEntry(tenantId: string, cogs: COGSCalculation): Promise<void> {
    await this.journalService.createJournalEntry({
      tenantId,
      entryDate: new Date(),
      description: cogs.journalEntry.description,
      entryType: JournalEntryType.AUTOMATIC,
      source: TransactionSource.INVENTORY_ADJUSTMENT,
      lines: [
        {
          accountNumber: cogs.journalEntry.debitAccount,
          debitAmount: cogs.journalEntry.amount,
          creditAmount: 0,
          description: 'Cost of Goods Sold'
        },
        {
          accountNumber: cogs.journalEntry.creditAccount,
          debitAmount: 0,
          creditAmount: cogs.journalEntry.amount,
          description: 'Inventory reduction'
        }
      ]
    });
  }

  /**
   * Create FIFO layer for a purchase
   */
  private async createFIFOLayer(movement: StockMovement): Promise<void> {
    const layer: FIFOLayer = {
      id: this.generateId(),
      tenantId: movement.tenantId,
      productId: movement.productId,
      warehouseId: movement.warehouseId,
      purchaseDate: movement.movementDate,
      purchaseMovementId: movement.id,
      unitCost: movement.unitCost,
      originalQuantity: movement.quantity,
      remainingQuantity: movement.quantity,
      isFullyConsumed: false
    };

    await db.fifoLayers.add(layer);
  }

  /**
   * Update stock level
   */
  private async updateStockLevel(
    tenantId: string,
    productId: string,
    warehouseId: string,
    quantityChange: number
  ): Promise<void> {
    let stockLevel = await db.stockLevels
      .where('[tenantId+productId+warehouseId]')
      .equals([tenantId, productId, warehouseId])
      .first();

    if (!stockLevel) {
      // Create new stock level record
      stockLevel = {
        id: this.generateId(),
        tenantId,
        productId,
        warehouseId,
        quantityOnHand: 0,
        quantityAllocated: 0,
        quantityAvailable: 0,
        totalValue: 0,
        averageCost: 0
      };
    }

    // Update quantity
    stockLevel.quantityOnHand += quantityChange;
    stockLevel.quantityAvailable = stockLevel.quantityOnHand - stockLevel.quantityAllocated;

    // Recalculate average cost for weighted average method
    if (quantityChange > 0) {
      // Purchase - update weighted average
      const movement = await db.stockMovements
        .where({ productId, warehouseId })
        .last();
      
      if (movement && movement.unitCost > 0) {
        const oldValue = stockLevel.totalValue;
        const newValue = quantityChange * movement.unitCost;
        stockLevel.totalValue = oldValue + newValue;
        stockLevel.averageCost = stockLevel.quantityOnHand > 0 
          ? stockLevel.totalValue / stockLevel.quantityOnHand 
          : 0;
      }
    } else {
      // Sale or adjustment - decrease value proportionally
      stockLevel.totalValue = stockLevel.quantityOnHand * stockLevel.averageCost;
    }

    stockLevel.lastMovementDate = new Date();

    await db.stockLevels.put(stockLevel);
  }

  /**
   * Generate journal entry for inventory purchase
   */
  private async generatePurchaseJournalEntry(movement: StockMovement): Promise<void> {
    const product = await db.products.get(movement.productId);
    if (!product) return;

    await this.journalService.createJournalEntry({
      tenantId: movement.tenantId,
      entryDate: movement.movementDate,
      description: `Inventory purchase: ${movement.productName}`,
      entryType: JournalEntryType.AUTOMATIC,
      source: TransactionSource.PURCHASE_INVOICE,
      reference: movement.referenceNumber,
      lines: [
        {
          accountNumber: product.inventoryAccountNumber,
          debitAmount: movement.totalCost,
          creditAmount: 0,
          description: `Purchase ${movement.quantity} units @ ${movement.unitCost}`
        },
        {
          accountNumber: 2200, // Accounts Payable
          debitAmount: 0,
          creditAmount: movement.totalCost,
          description: 'Accounts Payable'
        }
      ]
    });
  }

  /**
   * Get stock valuation for a product
   */
  async getStockValuation(
    tenantId: string,
    productId: string,
    method: ValuationMethod
  ): Promise<{ totalQuantity: number; totalValue: number; averageCost: number }> {
    const stockLevels = await db.stockLevels
      .where({ tenantId, productId })
      .toArray();

    const totalQuantity = stockLevels.reduce((sum, level) => sum + level.quantityOnHand, 0);
    
    if (method === ValuationMethod.FIFO) {
      // Calculate total value from FIFO layers
      const layers = await db.fifoLayers
        .where({ tenantId, productId })
        .and(layer => !layer.isFullyConsumed)
        .toArray();
      
      const totalValue = layers.reduce(
        (sum, layer) => sum + (layer.remainingQuantity * layer.unitCost),
        0
      );
      
      return {
        totalQuantity,
        totalValue,
        averageCost: totalQuantity > 0 ? totalValue / totalQuantity : 0
      };
    } else {
      // Use weighted average
      const totalValue = stockLevels.reduce((sum, level) => sum + level.totalValue, 0);
      
      return {
        totalQuantity,
        totalValue,
        averageCost: totalQuantity > 0 ? totalValue / totalQuantity : 0
      };
    }
  }

  private generateId(): string {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
      const r = Math.random() * 16 | 0;
      const v = c === 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  }
}
