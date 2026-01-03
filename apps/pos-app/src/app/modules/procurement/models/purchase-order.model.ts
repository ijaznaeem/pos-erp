/**
 * Purchase Order Models
 * Defines purchase order, goods receipt, and related structures
 */

export enum PurchaseOrderStatus {
  DRAFT = 'DRAFT',
  PENDING_APPROVAL = 'PENDING_APPROVAL',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  SENT_TO_SUPPLIER = 'SENT_TO_SUPPLIER',
  PARTIALLY_RECEIVED = 'PARTIALLY_RECEIVED',
  FULLY_RECEIVED = 'FULLY_RECEIVED',
  CLOSED = 'CLOSED',
  CANCELLED = 'CANCELLED'
}

export enum ReceiptStatus {
  PENDING = 'PENDING',
  PARTIAL = 'PARTIAL',
  COMPLETE = 'COMPLETE',
  OVER_RECEIVED = 'OVER_RECEIVED'
}

export enum ApprovalStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED'
}

export interface PurchaseOrderLine {
  id: string;
  lineNumber: number;
  productId: string;
  productCode: string;
  productName: string;
  description?: string;
  quantity: number;
  unitPrice: number;
  taxRate: number;
  taxAmount: number;
  lineTotal: number;
  
  // Receipt tracking
  receivedQuantity: number;
  remainingQuantity: number;
  receiptStatus: ReceiptStatus;
  
  // Additional fields
  expectedDeliveryDate?: Date;
  notes?: string;
}

export interface PurchaseOrder {
  id: string;
  tenantId: string;
  poNumber: string;
  poDate: Date;
  status: PurchaseOrderStatus;
  
  // Supplier Information
  supplierId: string;
  supplierName: string;
  supplierCode: string;
  supplierAddress: string;
  supplierContact: string;
  
  // Delivery Information
  deliveryAddress: string;
  deliveryDate?: Date;
  
  // Terms
  paymentTerms: string;
  deliveryTerms?: string;
  
  // Line Items
  lines: PurchaseOrderLine[];
  
  // Totals
  subtotal: number;
  taxAmount: number;
  total: number;
  
  // Approval
  approvalStatus: ApprovalStatus;
  approvedBy?: string;
  approvedAt?: Date;
  rejectionReason?: string;
  
  // Receipt Status
  receiptStatus: ReceiptStatus;
  
  // Notes
  notes?: string;
  internalNotes?: string;
  
  // Accounting
  journalEntryId?: string;
  
  // Metadata
  createdAt: Date;
  updatedAt: Date;
  createdBy: string;
  isDeleted: boolean;
}

export interface GoodsReceiptLine {
  id: string;
  lineNumber: number;
  poLineId: string;
  productId: string;
  productCode: string;
  productName: string;
  orderedQuantity: number;
  receivedQuantity: number;
  acceptedQuantity: number;
  rejectedQuantity: number;
  rejectionReason?: string;
  unitPrice: number;
  lineTotal: number;
  locationId?: string;
  batchNumber?: string;
  expiryDate?: Date;
  notes?: string;
}

export interface GoodsReceipt {
  id: string;
  tenantId: string;
  receiptNumber: string;
  receiptDate: Date;
  
  // Purchase Order Reference
  purchaseOrderId: string;
  poNumber: string;
  
  // Supplier
  supplierId: string;
  supplierName: string;
  
  // Receipt Details
  lines: GoodsReceiptLine[];
  
  // Totals
  totalOrderedQuantity: number;
  totalReceivedQuantity: number;
  totalAcceptedQuantity: number;
  totalRejectedQuantity: number;
  totalAmount: number;
  
  // Quality Inspection
  inspectedBy?: string;
  inspectionNotes?: string;
  
  // Documents
  supplierInvoiceNumber?: string;
  deliveryNoteNumber?: string;
  
  // Accounting
  journalEntryId?: string;
  stockMovementIds: string[];
  
  // Metadata
  createdAt: Date;
  createdBy: string;
  notes?: string;
}

export interface PurchaseInvoiceMatch {
  purchaseOrderId: string;
  goodsReceiptId: string;
  supplierInvoiceNumber: string;
  invoiceDate: Date;
  invoiceAmount: number;
  
  // 3-Way Match Status
  poMatched: boolean;
  receiptMatched: boolean;
  amountMatched: boolean;
  isFullyMatched: boolean;
  
  // Discrepancies
  discrepancies: {
    type: 'QUANTITY' | 'PRICE' | 'AMOUNT';
    description: string;
    expectedValue: number;
    actualValue: number;
  }[];
}

export interface CreatePurchaseOrderDto {
  supplierId: string;
  deliveryAddress: string;
  deliveryDate?: Date;
  paymentTerms: string;
  lines: {
    productId: string;
    quantity: number;
    unitPrice: number;
    taxRate: number;
  }[];
  notes?: string;
  internalNotes?: string;
}

export interface CreateGoodsReceiptDto {
  purchaseOrderId: string;
  receiptDate: Date;
  lines: {
    poLineId: string;
    receivedQuantity: number;
    acceptedQuantity: number;
    rejectedQuantity: number;
    rejectionReason?: string;
    locationId?: string;
    batchNumber?: string;
    expiryDate?: Date;
  }[];
  inspectedBy?: string;
  inspectionNotes?: string;
  supplierInvoiceNumber?: string;
  deliveryNoteNumber?: string;
}
