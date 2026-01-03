/**
 * Credit Sales and Accounts Receivable Models
 */

export enum InvoiceStatus {
  DRAFT = 'DRAFT',
  PENDING = 'PENDING',
  PAID = 'PAID',
  PARTIALLY_PAID = 'PARTIALLY_PAID',
  OVERDUE = 'OVERDUE',
  CANCELLED = 'CANCELLED'
}

export enum PaymentTerm {
  IMMEDIATE = 'IMMEDIATE',           // Cash on delivery
  NET_15 = 'NET_15',                 // Due in 15 days
  NET_30 = 'NET_30',                 // Due in 30 days
  NET_60 = 'NET_60',                 // Due in 60 days
  NET_90 = 'NET_90'                  // Due in 90 days
}

export enum CustomerType {
  INDIVIDUAL = 'INDIVIDUAL',
  BUSINESS = 'BUSINESS'
}

/**
 * Customer Master Data
 */
export interface Customer {
  id: string;
  tenantId: string;
  
  // Basic info
  customerNumber: string;            // e.g., "CUST-001"
  customerName: string;
  customerType: CustomerType;
  
  // Contact
  email?: string;
  phone?: string;
  address?: {
    street: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
  };
  
  // Credit management
  creditLimit: number;
  currentBalance: number;            // Outstanding amount
  availableCredit: number;           // creditLimit - currentBalance
  paymentTerm: PaymentTerm;
  
  // AR Account
  arAccountNumber: number;           // e.g., 1201 (Trade Debtors)
  
  // Status
  isActive: boolean;
  isCreditBlocked: boolean;          // Cannot make more sales
  
  // Metadata
  createdAt: Date;
  lastSaleDate?: Date;
  totalSalesAmount: number;
  version: number;
}

/**
 * Sales Invoice
 */
export interface Invoice {
  id: string;
  tenantId: string;
  
  // Invoice details
  invoiceNumber: string;             // e.g., "INV-2026-001"
  invoiceDate: Date;
  dueDate: Date;
  
  // Customer
  customerId: string;
  customerName: string;              // Denormalized
  customerNumber: string;
  
  // Payment terms
  paymentTerm: PaymentTerm;
  
  // Line items
  lines: InvoiceLineItem[];
  
  // Amounts
  subtotal: number;                  // Before tax
  taxAmount: number;
  discountAmount: number;
  totalAmount: number;
  paidAmount: number;
  balanceAmount: number;             // totalAmount - paidAmount
  
  // Status
  status: InvoiceStatus;
  
  // Accounting
  journalEntryId?: string;           // Posted journal entry
  isPosted: boolean;
  postedAt?: Date;
  
  // References
  salesOrderId?: string;
  referenceNumber?: string;
  
  // Metadata
  notes?: string;
  createdAt: Date;
  createdBy: string;
  lastModifiedAt: Date;
  version: number;
  
  // Sync
  syncStatus?: 'synced' | 'pending';
}

/**
 * Invoice Line Item
 */
export interface InvoiceLineItem {
  id: string;
  invoiceId: string;
  lineNumber: number;
  
  // Product
  productId: string;
  productSku: string;
  productName: string;
  description?: string;
  
  // Quantities
  quantity: number;
  unitPrice: number;
  
  // Amounts
  lineTotal: number;                 // quantity * unitPrice
  discountPercent: number;
  discountAmount: number;
  taxPercent: number;
  taxAmount: number;
  netAmount: number;                 // After discount and tax
  
  // Accounting
  revenueAccountNumber: number;      // e.g., 4100
  
  // Inventory
  warehouseId?: string;
  unitCost?: number;                 // For COGS calculation
}

/**
 * Payment Record
 */
export interface Payment {
  id: string;
  tenantId: string;
  
  // Payment details
  paymentNumber: string;             // e.g., "PMT-2026-001"
  paymentDate: Date;
  amount: number;
  
  // Customer
  customerId: string;
  customerName: string;
  
  // Payment method
  paymentMethod: 'cash' | 'check' | 'bank_transfer' | 'card' | 'other';
  referenceNumber?: string;          // Check number, transaction ID, etc.
  
  // Allocation to invoices
  allocations: PaymentAllocation[];
  
  // Accounting
  bankAccountNumber: number;         // e.g., 1112
  arAccountNumber: number;           // e.g., 1201
  journalEntryId?: string;
  isPosted: boolean;
  
  // Metadata
  notes?: string;
  createdAt: Date;
  createdBy: string;
  version: number;
}

export interface PaymentAllocation {
  invoiceId: string;
  invoiceNumber: string;
  allocatedAmount: number;
}

/**
 * Aging Report Entry
 */
export interface AgingReportEntry {
  customerId: string;
  customerName: string;
  customerNumber: string;
  
  // Aging buckets
  current: number;                   // 0-30 days
  days31to60: number;                // 31-60 days
  days61to90: number;                // 61-90 days
  over90Days: number;                // > 90 days
  
  totalOutstanding: number;
  creditLimit: number;
  availableCredit: number;
  
  // Oldest invoice
  oldestInvoiceDate?: Date;
  oldestInvoiceDays?: number;
}

export interface AgingReport {
  tenantId: string;
  asOfDate: Date;
  entries: AgingReportEntry[];
  
  // Totals
  totalCurrent: number;
  totalDays31to60: number;
  totalDays61to90: number;
  totalOver90Days: number;
  grandTotal: number;
  
  generatedAt: Date;
}

/**
 * Credit Check Result
 */
export interface CreditCheckResult {
  approved: boolean;
  customerId: string;
  requestedAmount: number;
  
  // Current status
  currentBalance: number;
  creditLimit: number;
  availableCredit: number;
  
  // Would-be status after this transaction
  newBalance: number;
  newAvailableCredit: number;
  
  // Reasons
  reasons: string[];                 // e.g., "Exceeds credit limit", "Has overdue invoices"
  warnings: string[];                // e.g., "Close to credit limit"
  
  // Override
  canOverride: boolean;
  requiresApproval: boolean;
}

/**
 * Create Invoice DTO
 */
export interface CreateInvoiceDto {
  tenantId: string;
  customerId: string;
  invoiceDate: Date;
  dueDate?: Date;                    // Calculated from payment term if not provided
  lines: CreateInvoiceLineDto[];
  notes?: string;
  referenceNumber?: string;
}

export interface CreateInvoiceLineDto {
  productId: string;
  quantity: number;
  unitPrice: number;
  discountPercent?: number;
  taxPercent?: number;
  warehouseId?: string;
  description?: string;
}

/**
 * Customer Statement
 */
export interface CustomerStatement {
  customerId: string;
  customerName: string;
  statementPeriod: {
    from: Date;
    to: Date;
  };
  
  openingBalance: number;
  
  transactions: {
    date: Date;
    type: 'invoice' | 'payment' | 'credit_note';
    referenceNumber: string;
    description: string;
    debitAmount: number;             // Invoices
    creditAmount: number;            // Payments
    balance: number;
  }[];
  
  closingBalance: number;
  generatedAt: Date;
}
