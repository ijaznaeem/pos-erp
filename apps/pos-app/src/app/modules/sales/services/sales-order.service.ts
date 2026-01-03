import { Injectable } from '@angular/core';
import { 
  SalesOrder, 
  SalesOrderLine,
  SalesOrderStatus, 
  FulfillmentStatus,
  PaymentStatus,
  OrderFulfillment,
  FulfillmentLine,
  CreateSalesOrderDto,
  CreateOrderFulfillmentDto
} from '../models/sales-order.model';
import { db } from '../../../shared/database/erp-database';
import { JournalEntryService } from '../../accounting/services/journal-entry.service';
import { CreateJournalEntryDto, JournalEntryLine, JournalEntryType } from '../../accounting/models/journal-entry.model';

@Injectable({
  providedIn: 'root'
})
export class SalesOrderService {
  constructor(private journalEntryService: JournalEntryService) {}

  /**
   * Get all sales orders with optional status filter
   */
  async getSalesOrders(status?: SalesOrderStatus): Promise<SalesOrder[]> {
    let query = db.salesOrders.where('isDeleted').equals(false);
    
    if (status) {
      query = db.salesOrders.where({ status, isDeleted: false });
    }
    
    return await query.reverse().sortBy('createdAt');
  }

  /**
   * Get sales order by ID
   */
  async getSalesOrderById(id: string): Promise<SalesOrder | undefined> {
    return await db.salesOrders.get(id);
  }

  /**
   * Create new sales order
   */
  async createSalesOrder(dto: CreateSalesOrderDto): Promise<SalesOrder> {
    const orderNumber = await this.generateOrderNumber();
    
    const salesOrder: SalesOrder = {
      id: crypto.randomUUID(),
      tenantId: dto.tenantId,
      orderNumber,
      orderDate: new Date(),
      customerId: dto.customerId,
      customerCode: dto.customerCode,
      customerName: dto.customerName,
      requestedDeliveryDate: dto.requestedDeliveryDate,
      status: SalesOrderStatus.DRAFT,
      fulfillmentStatus: FulfillmentStatus.PENDING,
      paymentStatus: PaymentStatus.PENDING,
      lines: dto.lines.map(line => ({
        ...line,
        fulfilledQuantity: 0,
        invoicedQuantity: 0,
        returnedQuantity: 0,
        reservedQuantity: 0
      })),
      subtotal: dto.subtotal,
      discountAmount: dto.discountAmount,
      taxAmount: dto.taxAmount,
      shippingCost: dto.shippingCost,
      totalAmount: dto.totalAmount,
      deliveryMethod: dto.deliveryMethod,
      shippingAddress: dto.shippingAddress,
      customerPONumber: dto.customerPONumber,
      salesPersonId: dto.salesPersonId,
      salesPersonName: dto.salesPersonName,
      notes: dto.notes,
      createdBy: 'USER001', // Should come from auth
      createdAt: new Date(),
      updatedAt: new Date(),
      isDeleted: false
    };
    
    await db.salesOrders.add(salesOrder);
    return salesOrder;
  }

  /**
   * Submit sales order for approval
   */
  async submitForApproval(orderId: string): Promise<void> {
    const order = await db.salesOrders.get(orderId);
    if (!order) throw new Error('Sales order not found');
    
    if (order.status !== SalesOrderStatus.DRAFT) {
      throw new Error('Only draft orders can be submitted for approval');
    }
    
    await db.salesOrders.update(orderId, {
      status: SalesOrderStatus.PENDING_APPROVAL,
      approvalStatus: 'PENDING',
      updatedAt: new Date()
    });
  }

  /**
   * Approve sales order
   */
  async approveSalesOrder(orderId: string, approvedBy: string): Promise<void> {
    const order = await db.salesOrders.get(orderId);
    if (!order) throw new Error('Sales order not found');
    
    if (order.status !== SalesOrderStatus.PENDING_APPROVAL) {
      throw new Error('Only pending orders can be approved');
    }
    
    // Reserve inventory for all line items
    await this.reserveInventory(order);
    
    await db.salesOrders.update(orderId, {
      status: SalesOrderStatus.APPROVED,
      approvalStatus: 'APPROVED',
      approvedBy,
      approvedDate: new Date(),
      updatedAt: new Date()
    });
  }

  /**
   * Reject sales order
   */
  async rejectSalesOrder(orderId: string, approvedBy: string, reason: string): Promise<void> {
    const order = await db.salesOrders.get(orderId);
    if (!order) throw new Error('Sales order not found');
    
    await db.salesOrders.update(orderId, {
      status: SalesOrderStatus.REJECTED,
      approvalStatus: 'REJECTED',
      approvedBy,
      approvedDate: new Date(),
      rejectionReason: reason,
      updatedAt: new Date()
    });
  }

  /**
   * Reserve inventory for sales order
   */
  private async reserveInventory(order: SalesOrder): Promise<void> {
    // Update stock levels to reserve quantities
    for (const line of order.lines) {
      const stockLevel = await db.stockLevels
        .where(['tenantId+productId'])
        .equals([order.tenantId, line.productId])
        .first();
      
      if (stockLevel) {
        const newReservedQty = (stockLevel.reservedQuantity || 0) + line.orderedQuantity;
        await db.stockLevels.update(stockLevel.id, {
          reservedQuantity: newReservedQty,
          availableQuantity: stockLevel.quantityOnHand - newReservedQty,
          updatedAt: new Date()
        });
      }
    }
    
    // Update order lines with reserved quantities
    const updatedLines = order.lines.map(line => ({
      ...line,
      reservedQuantity: line.orderedQuantity
    }));
    
    await db.salesOrders.update(order.id, {
      lines: updatedLines,
      updatedAt: new Date()
    });
  }

  /**
   * Create order fulfillment and update inventory
   */
  async createOrderFulfillment(dto: CreateOrderFulfillmentDto): Promise<OrderFulfillment> {
    const order = await db.salesOrders.get(dto.salesOrderId);
    if (!order) throw new Error('Sales order not found');
    
    if (order.status !== SalesOrderStatus.APPROVED && 
        order.status !== SalesOrderStatus.IN_PROGRESS &&
        order.status !== SalesOrderStatus.PARTIALLY_FULFILLED) {
      throw new Error('Order must be approved before fulfillment');
    }
    
    const fulfillmentNumber = await this.generateFulfillmentNumber();
    
    const fulfillment: OrderFulfillment = {
      id: crypto.randomUUID(),
      tenantId: dto.tenantId,
      fulfillmentNumber,
      salesOrderId: dto.salesOrderId,
      orderNumber: dto.orderNumber,
      customerId: dto.customerId,
      customerName: dto.customerName,
      fulfillmentDate: dto.fulfillmentDate,
      lines: dto.lines.map(line => ({
        ...line,
        qualityChecked: true,
        damageReported: false
      })),
      deliveryMethod: dto.deliveryMethod,
      trackingNumber: dto.trackingNumber,
      shippingCarrier: dto.shippingCarrier,
      shippingCost: dto.shippingCost,
      notes: dto.notes,
      packedBy: dto.packedBy,
      createdAt: new Date(),
      createdBy: 'USER001'
    };
    
    await db.orderFulfillments.add(fulfillment);
    
    // Update sales order line fulfillment quantities
    const updatedLines = order.lines.map(orderLine => {
      const fulfillmentLine = dto.lines.find(fl => fl.productId === orderLine.productId);
      if (fulfillmentLine) {
        return {
          ...orderLine,
          fulfilledQuantity: orderLine.fulfilledQuantity + fulfillmentLine.fulfilledQuantity
        };
      }
      return orderLine;
    });
    
    // Calculate new fulfillment status
    const newFulfillmentStatus = this.calculateFulfillmentStatus(updatedLines);
    const newOrderStatus = newFulfillmentStatus === FulfillmentStatus.COMPLETE 
      ? SalesOrderStatus.FULLY_FULFILLED
      : SalesOrderStatus.PARTIALLY_FULFILLED;
    
    await db.salesOrders.update(order.id, {
      lines: updatedLines,
      status: newOrderStatus,
      fulfillmentStatus: newFulfillmentStatus,
      actualDeliveryDate: newFulfillmentStatus === FulfillmentStatus.COMPLETE ? new Date() : undefined,
      updatedAt: new Date()
    });
    
    // Create stock movements and update inventory
    await this.createFulfillmentStockMovements(order.tenantId, fulfillment, order);
    
    // Create journal entry for COGS
    await this.createCOGSJournalEntry(order.tenantId, fulfillment, order);
    
    return fulfillment;
  }

  /**
   * Calculate fulfillment status based on line quantities
   */
  private calculateFulfillmentStatus(lines: SalesOrderLine[]): FulfillmentStatus {
    let allFulfilled = true;
    let anyFulfilled = false;
    
    for (const line of lines) {
      if (line.fulfilledQuantity > line.orderedQuantity) {
        return FulfillmentStatus.OVER_FULFILLED;
      }
      if (line.fulfilledQuantity < line.orderedQuantity) {
        allFulfilled = false;
      }
      if (line.fulfilledQuantity > 0) {
        anyFulfilled = true;
      }
    }
    
    if (allFulfilled) return FulfillmentStatus.COMPLETE;
    if (anyFulfilled) return FulfillmentStatus.PARTIAL;
    return FulfillmentStatus.PENDING;
  }

  /**
   * Create stock movements for fulfillment
   */
  private async createFulfillmentStockMovements(
    tenantId: string,
    fulfillment: OrderFulfillment,
    order: SalesOrder
  ): Promise<void> {
    for (const line of fulfillment.lines) {
      // Create stock movement (outbound)
      await db.stockMovements.add({
        id: crypto.randomUUID(),
        tenantId,
        productId: line.productId,
        warehouseId: line.warehouseId,
        movementType: 'SALE',
        quantity: -line.fulfilledQuantity, // Negative for outbound
        unitCost: 0, // Will be calculated from FIFO
        totalCost: 0,
        referenceType: 'SALES_ORDER',
        referenceNumber: fulfillment.fulfillmentNumber,
        movementDate: fulfillment.fulfillmentDate,
        notes: `Fulfillment for SO ${order.orderNumber}`,
        createdBy: 'SYSTEM',
        createdAt: new Date()
      });
      
      // Update stock level
      const stockLevel = await db.stockLevels
        .where(['tenantId+productId+warehouseId'])
        .equals([tenantId, line.productId, line.warehouseId])
        .first();
      
      if (stockLevel) {
        const newQtyOnHand = stockLevel.quantityOnHand - line.fulfilledQuantity;
        const newReservedQty = Math.max(0, (stockLevel.reservedQuantity || 0) - line.fulfilledQuantity);
        
        await db.stockLevels.update(stockLevel.id, {
          quantityOnHand: newQtyOnHand,
          reservedQuantity: newReservedQty,
          availableQuantity: newQtyOnHand - newReservedQty,
          updatedAt: new Date()
        });
      }
    }
  }

  /**
   * Create journal entry for Cost of Goods Sold
   */
  private async createCOGSJournalEntry(
    tenantId: string,
    fulfillment: OrderFulfillment,
    order: SalesOrder
  ): Promise<void> {
    let totalCOGS = 0;
    
    // Calculate COGS for each line (simplified - should use FIFO)
    for (const line of fulfillment.lines) {
      const product = await db.products.get(line.productId);
      if (product) {
        totalCOGS += line.fulfilledQuantity * product.costPrice;
      }
    }
    
    if (totalCOGS === 0) return;
    
    const journalLines: JournalEntryLine[] = [
      {
        accountNumber: '5010', // Cost of Goods Sold
        accountName: 'Cost of Goods Sold',
        description: `COGS for ${fulfillment.fulfillmentNumber}`,
        debit: totalCOGS,
        credit: 0
      },
      {
        accountNumber: '1030', // Inventory
        accountName: 'Inventory',
        description: `Inventory reduction for ${fulfillment.fulfillmentNumber}`,
        debit: 0,
        credit: totalCOGS
      }
    ];
    
    const journalEntry: CreateJournalEntryDto = {
      tenantId,
      entryType: JournalEntryType.SALES,
      entryDate: fulfillment.fulfillmentDate,
      description: `COGS for Sales Order ${order.orderNumber}`,
      reference: fulfillment.fulfillmentNumber,
      lines: journalLines
    };
    
    await this.journalEntryService.createJournalEntry(journalEntry);
  }

  /**
   * Cancel sales order
   */
  async cancelSalesOrder(orderId: string, reason: string): Promise<void> {
    const order = await db.salesOrders.get(orderId);
    if (!order) throw new Error('Sales order not found');
    
    if (order.status === SalesOrderStatus.PARTIALLY_FULFILLED ||
        order.status === SalesOrderStatus.FULLY_FULFILLED) {
      throw new Error('Cannot cancel fulfilled orders');
    }
    
    // Release reserved inventory
    if (order.status === SalesOrderStatus.APPROVED || 
        order.status === SalesOrderStatus.IN_PROGRESS) {
      await this.releaseInventory(order);
    }
    
    await db.salesOrders.update(orderId, {
      status: SalesOrderStatus.CANCELLED,
      rejectionReason: reason,
      updatedAt: new Date()
    });
  }

  /**
   * Release reserved inventory
   */
  private async releaseInventory(order: SalesOrder): Promise<void> {
    for (const line of order.lines) {
      if (line.reservedQuantity > 0) {
        const stockLevel = await db.stockLevels
          .where(['tenantId+productId'])
          .equals([order.tenantId, line.productId])
          .first();
        
        if (stockLevel) {
          const newReservedQty = Math.max(0, (stockLevel.reservedQuantity || 0) - line.reservedQuantity);
          await db.stockLevels.update(stockLevel.id, {
            reservedQuantity: newReservedQty,
            availableQuantity: stockLevel.quantityOnHand - newReservedQty,
            updatedAt: new Date()
          });
        }
      }
    }
  }

  /**
   * Generate unique sales order number
   */
  private async generateOrderNumber(): Promise<string> {
    const lastOrder = await db.salesOrders
      .orderBy('orderNumber')
      .last();
    
    if (!lastOrder) return 'SO000001';
    
    const lastNumber = parseInt(lastOrder.orderNumber.substring(2));
    const nextNumber = lastNumber + 1;
    return `SO${nextNumber.toString().padStart(6, '0')}`;
  }

  /**
   * Generate unique fulfillment number
   */
  private async generateFulfillmentNumber(): Promise<string> {
    const lastFulfillment = await db.orderFulfillments
      .orderBy('fulfillmentNumber')
      .last();
    
    if (!lastFulfillment) return 'FUL000001';
    
    const lastNumber = parseInt(lastFulfillment.fulfillmentNumber.substring(3));
    const nextNumber = lastNumber + 1;
    return `FUL${nextNumber.toString().padStart(6, '0')}`;
  }
}
