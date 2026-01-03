/**
 * Sales Transaction Models
 */

export enum SaleType {
  CASH_SALE = 'CASH_SALE',
  CREDIT_SALE = 'CREDIT_SALE',
  RETURN = 'RETURN',
  EXCHANGE = 'EXCHANGE'
}

export enum SaleStatus {
  DRAFT = 'DRAFT',
  COMPLETED = 'COMPLETED',
  RETURNED = 'RETURNED',
  CANCELLED = 'CANCELLED'
}

export enum PaymentMethod {
  CASH = 'CASH',
  CREDIT_CARD = 'CREDIT_CARD',
  DEBIT_CARD = 'DEBIT_CARD',
  MOBILE_PAYMENT = 'MOBILE_PAYMENT',
  CHECK = 'CHECK',
  BANK_TRANSFER = 'BANK_TRANSFER',
  SPLIT = 'SPLIT'
}

/**
 * Sale Transaction
 */
export interface Sale {
  id: string;
  tenantId: string;
  saleNumber: string;
  receiptNumber: string;
  
  saleType: SaleType;
  status: SaleStatus;
  saleDate: Date;
  
  // Customer
  customerId?: string;
  customerName?: string;
  customerPhone?: string;
  customerEmail?: string;
  
  // Items
  lines: SaleLine[];
  
  // Amounts
  subtotal: number;
  discountAmount: number;
  discountPercentage: number;
  taxAmount: number;
  taxRate: number;
  grandTotal: number;
  
  // Payment
  paymentMethod: PaymentMethod;
  paymentLines: PaymentLine[];
  tenderedAmount: number;
  changeAmount: number;
  
  // References
  journalEntryId?: string;
  locationId: string;
  locationName: string;
  
  // Staff
  salesPerson?: string;
  cashier: string;
  
  // Notes
  notes?: string;
  
  // Audit
  createdAt: Date;
  createdBy: string;
  voidedAt?: Date;
  voidedBy?: string;
  voidReason?: string;
}

/**
 * Sale Line Item
 */
export interface SaleLine {
  id: string;
  saleId: string;
  lineNumber: number;
  
  productId: string;
  productSKU: string;
  productName: string;
  
  quantity: number;
  unitPrice: number;
  lineDiscount: number;
  lineDiscountPercentage: number;
  subtotal: number;
  
  // Costing
  unitCost: number;
  totalCost: number;
  grossProfit: number;
  marginPercentage: number;
  
  // Tax
  taxable: boolean;
  taxAmount: number;
  
  // References
  stockMovementId?: string;
}

/**
 * Payment Line (for split payments)
 */
export interface PaymentLine {
  id: string;
  method: PaymentMethod;
  amount: number;
  reference?: string;
  cardLast4?: string;
  approvalCode?: string;
}

/**
 * Receipt Data
 */
export interface Receipt {
  // Company Info
  companyName: string;
  companyAddress: string;
  companyPhone: string;
  companyEmail: string;
  companyTaxId?: string;
  companyLogo?: string;
  
  // Location
  locationName: string;
  locationAddress?: string;
  
  // Receipt Info
  receiptNumber: string;
  saleNumber: string;
  receiptDate: Date;
  
  // Customer
  customerName?: string;
  customerPhone?: string;
  
  // Items
  items: ReceiptItem[];
  
  // Totals
  subtotal: number;
  discount: number;
  tax: number;
  taxRate: number;
  total: number;
  
  // Payment
  paymentMethod: string;
  paymentLines: PaymentLine[];
  tendered?: number;
  change?: number;
  
  // Staff
  cashier: string;
  
  // Footer
  footerMessage?: string;
  
  // Settings
  showLogo: boolean;
  showBarcode: boolean;
  showTaxBreakdown: boolean;
}

export interface ReceiptItem {
  sku: string;
  name: string;
  quantity: number;
  unitPrice: number;
  discount: number;
  total: number;
}

/**
 * Receipt Settings
 */
export interface ReceiptSettings {
  tenantId: string;
  
  // Header
  showLogo: boolean;
  showCompanyName: boolean;
  showAddress: boolean;
  showPhone: boolean;
  showEmail: boolean;
  showTaxId: boolean;
  
  // Items
  showSKU: boolean;
  showUnitPrice: boolean;
  showDiscounts: boolean;
  
  // Footer
  showFooterMessage: boolean;
  footerMessage: string;
  showBarcode: boolean;
  showTaxBreakdown: boolean;
  showServedBy: boolean;
  
  // Format
  paperSize: 'A4' | '80mm' | '58mm';
  fontSize: 'small' | 'medium' | 'large';
  
  // Auto-print
  autoPrint: boolean;
  printCopies: number;
}

/**
 * DTOs
 */
export interface CreateSaleDto {
  tenantId: string;
  saleType: SaleType;
  saleDate: Date;
  customerId?: string;
  customerName?: string;
  lines: CreateSaleLineDto[];
  discountPercentage?: number;
  paymentMethod: PaymentMethod;
  paymentLines: PaymentLine[];
  tenderedAmount?: number;
  locationId: string;
  cashier: string;
  salesPerson?: string;
  notes?: string;
}

export interface CreateSaleLineDto {
  productId: string;
  quantity: number;
  unitPrice: number;
  lineDiscountPercentage?: number;
}
