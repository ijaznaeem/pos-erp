/**
 * Sales Order Management Models
 * Supports complete order-to-cash cycle
 */

export enum SalesOrderStatus {
  DRAFT = 'DRAFT',                           // Initial creation
  PENDING_APPROVAL = 'PENDING_APPROVAL',     // Awaiting approval
  APPROVED = 'APPROVED',                     // Approved, ready to fulfill
  REJECTED = 'REJECTED',                     // Rejected
  IN_PROGRESS = 'IN_PROGRESS',               // Being fulfilled
  PARTIALLY_FULFILLED = 'PARTIALLY_FULFILLED', // Some items fulfilled
  FULLY_FULFILLED = 'FULLY_FULFILLED',       // All items fulfilled
  PARTIALLY_INVOICED = 'PARTIALLY_INVOICED', // Some items invoiced
  FULLY_INVOICED = 'FULLY_INVOICED',         // All items invoiced
  CLOSED = 'CLOSED',                         // Completed
  CANCELLED = 'CANCELLED'                    // Cancelled
}

export enum FulfillmentStatus {
  PENDING = 'PENDING',
  PARTIAL = 'PARTIAL',
  COMPLETE = 'COMPLETE',
  OVER_FULFILLED = 'OVER_FULFILLED'
}

export enum DeliveryMethod {
  PICKUP = 'PICKUP',
  DELIVERY = 'DELIVERY',
  SHIPPING = 'SHIPPING'
}

export enum PaymentStatus {
  PENDING = 'PENDING',
  PARTIAL = 'PARTIAL',
  PAID = 'PAID',
  OVERDUE = 'OVERDUE'
}

/**
 * Sales Order Header
 */
export interface SalesOrder {
  id: string;
  tenantId: string;
  
  // Order identification
  orderNumber: string;              // SO000001
  orderDate: Date;
  customerId: string;
  customerCode: string;
  customerName: string;
  
  // Dates
  requestedDeliveryDate: Date;
  promisedDeliveryDate?: Date;
  actualDeliveryDate?: Date;
  
  // Status
  status: SalesOrderStatus;
  fulfillmentStatus: FulfillmentStatus;
  paymentStatus: PaymentStatus;
  
  // Approval
  approvalStatus?: 'PENDING' | 'APPROVED' | 'REJECTED';
  approvedBy?: string;
  approvedDate?: Date;
  rejectionReason?: string;
  
  // Line items
  lines: SalesOrderLine[];
  
  // Totals
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  shippingCost: number;
  totalAmount: number;
  
  // Delivery
  deliveryMethod: DeliveryMethod;
  shippingAddress?: {
    street: string;
    city: string;
    state: string;
    country: string;
    postalCode: string;
  };
  
  // Sales info
  salesPersonId?: string;
  salesPersonName?: string;
  
  // References
  customerPONumber?: string;        // Customer's PO reference
  notes?: string;
  
  // Audit
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
  isDeleted: boolean;
}

/**
 * Sales Order Line Item
 */
export interface SalesOrderLine {
  productId: string;
  productName: string;
  sku: string;
  
  // Quantities
  orderedQuantity: number;
  fulfilledQuantity: number;
  invoicedQuantity: number;
  returnedQuantity: number;
  
  // Pricing
  unitPrice: number;
  discountPercent: number;
  discountAmount: number;
  taxRate: number;
  lineTotal: number;
  
  // Stock
  warehouseId?: string;
  reservedQuantity: number;         // Reserved in inventory
  
  // Notes
  lineNotes?: string;
}

/**
 * Order Fulfillment (Delivery/Shipment)
 */
export interface OrderFulfillment {
  id: string;
  tenantId: string;
  
  // References
  fulfillmentNumber: string;        // FUL000001
  salesOrderId: string;
  orderNumber: string;
  customerId: string;
  customerName: string;
  
  // Dates
  fulfillmentDate: Date;
  shippedDate?: Date;
  deliveredDate?: Date;
  
  // Lines
  lines: FulfillmentLine[];
  
  // Delivery
  deliveryMethod: DeliveryMethod;
  trackingNumber?: string;
  shippingCarrier?: string;
  shippingCost: number;
  
  // Packing
  packedBy: string;
  verifiedBy?: string;
  
  // Notes
  notes?: string;
  
  // Audit
  createdAt: Date;
  createdBy: string;
}

/**
 * Fulfillment Line Item
 */
export interface FulfillmentLine {
  productId: string;
  productName: string;
  sku: string;
  
  orderedQuantity: number;
  fulfilledQuantity: number;
  
  // Warehouse
  warehouseId: string;
  
  // Quality check
  qualityChecked: boolean;
  damageReported: boolean;
  damageNotes?: string;
}

/**
 * Sales Return (RMA - Return Merchandise Authorization)
 */
export interface SalesReturn {
  id: string;
  tenantId: string;
  
  // References
  returnNumber: string;             // RMA000001
  salesOrderId: string;
  orderNumber: string;
  fulfillmentId?: string;
  customerId: string;
  customerName: string;
  
  // Dates
  returnDate: Date;
  returnRequestDate: Date;
  
  // Return info
  returnReason: string;
  returnType: 'REFUND' | 'EXCHANGE' | 'CREDIT_NOTE';
  
  // Lines
  lines: SalesReturnLine[];
  
  // Totals
  returnAmount: number;
  
  // Status
  status: 'PENDING' | 'APPROVED' | 'RECEIVED' | 'REFUNDED' | 'REJECTED';
  
  // Processing
  receivedBy?: string;
  processedBy?: string;
  processedDate?: Date;
  
  // Notes
  notes?: string;
  
  // Audit
  createdAt: Date;
  createdBy: string;
}

/**
 * Sales Return Line Item
 */
export interface SalesReturnLine {
  productId: string;
  productName: string;
  sku: string;
  
  returnedQuantity: number;
  unitPrice: number;
  lineTotal: number;
  
  returnReason: string;
  condition: 'NEW' | 'DAMAGED' | 'DEFECTIVE' | 'OPENED';
  
  // Disposition
  restockable: boolean;
  warehouseId?: string;
}

/**
 * DTOs for API operations
 */
export interface CreateSalesOrderDto {
  tenantId: string;
  customerId: string;
  customerCode: string;
  customerName: string;
  requestedDeliveryDate: Date;
  deliveryMethod: DeliveryMethod;
  lines: Omit<SalesOrderLine, 'fulfilledQuantity' | 'invoicedQuantity' | 'returnedQuantity' | 'reservedQuantity'>[];
  shippingAddress?: SalesOrder['shippingAddress'];
  customerPONumber?: string;
  salesPersonId?: string;
  salesPersonName?: string;
  notes?: string;
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  shippingCost: number;
  totalAmount: number;
}

export interface CreateOrderFulfillmentDto {
  tenantId: string;
  salesOrderId: string;
  orderNumber: string;
  customerId: string;
  customerName: string;
  fulfillmentDate: Date;
  lines: Omit<FulfillmentLine, 'qualityChecked' | 'damageReported'>[];
  deliveryMethod: DeliveryMethod;
  trackingNumber?: string;
  shippingCarrier?: string;
  shippingCost: number;
  notes?: string;
  packedBy: string;
}

export interface CreateSalesReturnDto {
  tenantId: string;
  salesOrderId: string;
  orderNumber: string;
  fulfillmentId?: string;
  customerId: string;
  customerName: string;
  returnDate: Date;
  returnRequestDate: Date;
  returnReason: string;
  returnType: SalesReturn['returnType'];
  lines: SalesReturnLine[];
  returnAmount: number;
  notes?: string;
}
