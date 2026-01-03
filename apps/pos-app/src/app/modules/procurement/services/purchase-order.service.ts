import { Injectable, inject } from '@angular/core';
import Dexie from 'dexie';
import { 
  PurchaseOrder, 
  PurchaseOrderLine,
  CreatePurchaseOrderDto,
  PurchaseOrderStatus,
  ReceiptStatus,
  ApprovalStatus,
  GoodsReceipt,
  GoodsReceiptLine,
  CreateGoodsReceiptDto
} from '../models/purchase-order.model';
import { SupplierService } from './supplier.service';
import { JournalEntryService } from '../../accounting/services/journal-entry.service';
import { ChartOfAccountsService } from '../../accounting/services/chart-of-accounts.service';
import { db } from '../../../shared/database/erp-database';

/**
 * Purchase Order Service
 * Manages purchase orders, goods receipts, and procurement workflow
 */
@Injectable({
  providedIn: 'root'
})
export class PurchaseOrderService {
  
  private supplierService = inject(SupplierService);
  private journalEntryService = inject(JournalEntryService);
  private coaService = inject(ChartOfAccountsService);

  /**
   * Get all purchase orders
   */
  async getPurchaseOrders(tenantId: string, status?: PurchaseOrderStatus): Promise<PurchaseOrder[]> {
    const query = db.purchaseOrders.where('tenantId').equals(tenantId);
    
    const pos = await query.toArray();
    
    const filtered = pos.filter(po => !po.isDeleted);
    
    if (status) {
      return filtered.filter(po => po.status === status);
    }
    
    return filtered;
  }

  /**
   * Get purchase order by ID
   */
  async getPurchaseOrderById(id: string): Promise<PurchaseOrder | undefined> {
    return db.purchaseOrders.get(id);
  }

  /**
   * Create purchase order
   */
  async createPurchaseOrder(
    tenantId: string, 
    dto: CreatePurchaseOrderDto, 
    userId: string
  ): Promise<PurchaseOrder> {
    // Get supplier details
    const supplier = await this.supplierService.getSupplierById(dto.supplierId);
    if (!supplier) {
      throw new Error('Supplier not found');
    }

    // Generate PO number
    const poNumber = await this.generatePONumber(tenantId);

    // Calculate line totals
    const lines: PurchaseOrderLine[] = dto.lines.map((line, index) => {
      const lineTotal = line.quantity * line.unitPrice;
      const taxAmount = lineTotal * (line.taxRate / 100);
      
      return {
        id: `poline-${Date.now()}-${index}`,
        lineNumber: index + 1,
        productId: line.productId,
        productCode: '', // Would be fetched from product
        productName: '', // Would be fetched from product
        quantity: line.quantity,
        unitPrice: line.unitPrice,
        taxRate: line.taxRate,
        taxAmount,
        lineTotal: lineTotal + taxAmount,
        receivedQuantity: 0,
        remainingQuantity: line.quantity,
        receiptStatus: ReceiptStatus.PENDING
      };
    });

    // Calculate totals
    const subtotal = lines.reduce((sum, line) => sum + (line.quantity * line.unitPrice), 0);
    const taxAmount = lines.reduce((sum, line) => sum + line.taxAmount, 0);
    const total = subtotal + taxAmount;

    const po: PurchaseOrder = {
      id: `po-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      tenantId,
      poNumber,
      poDate: new Date(),
      status: PurchaseOrderStatus.DRAFT,
      supplierId: supplier.id,
      supplierName: supplier.supplierName,
      supplierCode: supplier.supplierCode,
      supplierAddress: `${supplier.address}, ${supplier.city}, ${supplier.country}`,
      supplierContact: supplier.phone,
      deliveryAddress: dto.deliveryAddress,
      deliveryDate: dto.deliveryDate,
      paymentTerms: dto.paymentTerms,
      lines,
      subtotal,
      taxAmount,
      total,
      approvalStatus: ApprovalStatus.PENDING,
      receiptStatus: ReceiptStatus.PENDING,
      notes: dto.notes,
      internalNotes: dto.internalNotes,
      createdAt: new Date(),
      updatedAt: new Date(),
      createdBy: userId,
      isDeleted: false
    };

    await db.purchaseOrders.add(po);
    return po;
  }

  /**
   * Submit purchase order for approval
   */
  async submitForApproval(poId: string): Promise<void> {
    await db.purchaseOrders.update(poId, {
      status: PurchaseOrderStatus.PENDING_APPROVAL,
      updatedAt: new Date()
    });
  }

  /**
   * Approve purchase order
   */
  async approvePurchaseOrder(poId: string, userId: string): Promise<void> {
    await db.purchaseOrders.update(poId, {
      status: PurchaseOrderStatus.APPROVED,
      approvalStatus: ApprovalStatus.APPROVED,
      approvedBy: userId,
      approvedAt: new Date(),
      updatedAt: new Date()
    });
  }

  /**
   * Reject purchase order
   */
  async rejectPurchaseOrder(poId: string, reason: string): Promise<void> {
    await db.purchaseOrders.update(poId, {
      status: PurchaseOrderStatus.REJECTED,
      approvalStatus: ApprovalStatus.REJECTED,
      rejectionReason: reason,
      updatedAt: new Date()
    });
  }

  /**
   * Send PO to supplier
   */
  async sendToSupplier(poId: string): Promise<void> {
    const po = await this.getPurchaseOrderById(poId);
    if (!po || po.status !== PurchaseOrderStatus.APPROVED) {
      throw new Error('PO must be approved before sending');
    }

    await db.purchaseOrders.update(poId, {
      status: PurchaseOrderStatus.SENT_TO_SUPPLIER,
      updatedAt: new Date()
    });
  }

  /**
   * Create goods receipt
   */
  async createGoodsReceipt(
    tenantId: string,
    dto: CreateGoodsReceiptDto,
    userId: string
  ): Promise<GoodsReceipt> {
    // Get PO
    const po = await this.getPurchaseOrderById(dto.purchaseOrderId);
    if (!po) {
      throw new Error('Purchase order not found');
    }

    // Generate receipt number
    const receiptNumber = await this.generateReceiptNumber(tenantId);

    // Process receipt lines
    const lines: GoodsReceiptLine[] = dto.lines.map((line, index) => {
      const poLine = po.lines.find(l => l.id === line.poLineId);
      if (!poLine) {
        throw new Error(`PO line not found: ${line.poLineId}`);
      }

      return {
        id: `grline-${Date.now()}-${index}`,
        lineNumber: index + 1,
        poLineId: line.poLineId,
        productId: poLine.productId,
        productCode: poLine.productCode,
        productName: poLine.productName,
        orderedQuantity: poLine.quantity,
        receivedQuantity: line.receivedQuantity,
        acceptedQuantity: line.acceptedQuantity,
        rejectedQuantity: line.rejectedQuantity,
        rejectionReason: line.rejectionReason,
        unitPrice: poLine.unitPrice,
        lineTotal: line.acceptedQuantity * poLine.unitPrice,
        locationId: line.locationId,
        batchNumber: line.batchNumber,
        expiryDate: line.expiryDate,
        notes: line.rejectionReason
      };
    });

    // Calculate totals
    const totalOrderedQuantity = lines.reduce((sum, l) => sum + l.orderedQuantity, 0);
    const totalReceivedQuantity = lines.reduce((sum, l) => sum + l.receivedQuantity, 0);
    const totalAcceptedQuantity = lines.reduce((sum, l) => sum + l.acceptedQuantity, 0);
    const totalRejectedQuantity = lines.reduce((sum, l) => sum + l.rejectedQuantity, 0);
    const totalAmount = lines.reduce((sum, l) => sum + l.lineTotal, 0);

    const receipt: GoodsReceipt = {
      id: `gr-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      tenantId,
      receiptNumber,
      receiptDate: dto.receiptDate,
      purchaseOrderId: po.id,
      poNumber: po.poNumber,
      supplierId: po.supplierId,
      supplierName: po.supplierName,
      lines,
      totalOrderedQuantity,
      totalReceivedQuantity,
      totalAcceptedQuantity,
      totalRejectedQuantity,
      totalAmount,
      inspectedBy: dto.inspectedBy,
      inspectionNotes: dto.inspectionNotes,
      supplierInvoiceNumber: dto.supplierInvoiceNumber,
      deliveryNoteNumber: dto.deliveryNoteNumber,
      stockMovementIds: [],
      createdAt: new Date(),
      createdBy: userId
    };

    // Save receipt
    await db.goodsReceipts.add(receipt);

    // Update PO lines
    for (const line of dto.lines) {
      const poLine = po.lines.find(l => l.id === line.poLineId);
      if (poLine) {
        poLine.receivedQuantity += line.acceptedQuantity;
        poLine.remainingQuantity = poLine.quantity - poLine.receivedQuantity;
        
        if (poLine.remainingQuantity === 0) {
          poLine.receiptStatus = ReceiptStatus.COMPLETE;
        } else if (poLine.receivedQuantity > 0) {
          poLine.receiptStatus = ReceiptStatus.PARTIAL;
        }
        
        if (poLine.receivedQuantity > poLine.quantity) {
          poLine.receiptStatus = ReceiptStatus.OVER_RECEIVED;
        }
      }
    }

    // Update PO status
    const allComplete = po.lines.every(l => l.receiptStatus === ReceiptStatus.COMPLETE);
    const anyPartial = po.lines.some(l => l.receiptStatus === ReceiptStatus.PARTIAL);
    
    let newStatus = po.status;
    let newReceiptStatus = po.receiptStatus;
    
    if (allComplete) {
      newStatus = PurchaseOrderStatus.FULLY_RECEIVED;
      newReceiptStatus = ReceiptStatus.COMPLETE;
    } else if (anyPartial) {
      newStatus = PurchaseOrderStatus.PARTIALLY_RECEIVED;
      newReceiptStatus = ReceiptStatus.PARTIAL;
    }

    await db.purchaseOrders.update(po.id, {
      lines: po.lines,
      status: newStatus,
      receiptStatus: newReceiptStatus,
      updatedAt: new Date()
    });

    // Create journal entry for inventory receipt
    await this.createReceiptJournalEntry(receipt, userId);

    return receipt;
  }

  /**
   * Create journal entry for goods receipt
   */
  private async createReceiptJournalEntry(receipt: GoodsReceipt, userId: string): Promise<void> {
    const inventoryAccount = await this.coaService.getAccountByNumber(receipt.tenantId, '1030');
    const apAccount = await this.coaService.getAccountByNumber(receipt.tenantId, '2010');

    if (!inventoryAccount || !apAccount) {
      console.warn('Required accounts not found for receipt journal entry');
      return;
    }

    const journalEntryId = await this.journalEntryService.createJournalEntry({
      tenantId: receipt.tenantId,
      entryDate: receipt.receiptDate,
      entryType: 'PURCHASE',
      reference: `GR-${receipt.receiptNumber}`,
      description: `Goods Receipt from ${receipt.supplierName}`,
      lines: [
        {
          accountId: inventoryAccount.id,
          accountNumber: inventoryAccount.accountNumber,
          accountName: inventoryAccount.accountName,
          debit: receipt.totalAmount,
          credit: 0,
          description: 'Inventory received'
        },
        {
          accountId: apAccount.id,
          accountNumber: apAccount.accountNumber,
          accountName: apAccount.accountName,
          debit: 0,
          credit: receipt.totalAmount,
          description: `Payable to ${receipt.supplierName}`
        }
      ],
      sourceDocument: receipt.id,
      sourceType: 'GOODS_RECEIPT'
    }, userId);

    // Update receipt with journal entry ID
    await db.goodsReceipts.update(receipt.id, {
      journalEntryId
    });

    // Update supplier balance
    await this.supplierService.updateSupplierBalance(receipt.supplierId, receipt.totalAmount);
  }

  /**
   * Generate PO number
   */
  private async generatePONumber(tenantId: string): Promise<string> {
    const pos = await db.purchaseOrders
      .where('tenantId')
      .equals(tenantId)
      .toArray();
    
    const maxNumber = pos.reduce((max, po) => {
      const match = po.poNumber.match(/PO(\d{6})/);
      if (match) {
        const num = parseInt(match[1], 10);
        return num > max ? num : max;
      }
      return max;
    }, 0);
    
    const nextNumber = maxNumber + 1;
    return `PO${nextNumber.toString().padStart(6, '0')}`;
  }

  /**
   * Generate receipt number
   */
  private async generateReceiptNumber(tenantId: string): Promise<string> {
    const receipts = await db.goodsReceipts
      .where('tenantId')
      .equals(tenantId)
      .toArray();
    
    const maxNumber = receipts.reduce((max, gr) => {
      const match = gr.receiptNumber.match(/GR(\d{6})/);
      if (match) {
        const num = parseInt(match[1], 10);
        return num > max ? num : max;
      }
      return max;
    }, 0);
    
    const nextNumber = maxNumber + 1;
    return `GR${nextNumber.toString().padStart(6, '0')}`;
  }

  /**
   * Cancel purchase order
   */
  async cancelPurchaseOrder(poId: string, reason: string): Promise<void> {
    const po = await this.getPurchaseOrderById(poId);
    if (!po) {
      throw new Error('Purchase order not found');
    }

    if (po.status === PurchaseOrderStatus.FULLY_RECEIVED) {
      throw new Error('Cannot cancel a fully received PO');
    }

    await db.purchaseOrders.update(poId, {
      status: PurchaseOrderStatus.CANCELLED,
      notes: (po.notes || '') + `\nCancellation reason: ${reason}`,
      updatedAt: new Date()
    });
  }
}
