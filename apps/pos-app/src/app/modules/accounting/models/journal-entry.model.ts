/**
 * Journal Entry Models
 * Implements Double-Entry Bookkeeping System
 */

export enum JournalEntryStatus {
  DRAFT = 'DRAFT',           // Not yet posted
  POSTED = 'POSTED',         // Posted to ledger
  VOIDED = 'VOIDED',         // Cancelled/reversed
  PENDING_SYNC = 'PENDING_SYNC'  // Offline, waiting for server sync
}

export enum JournalEntryType {
  MANUAL = 'MANUAL',                 // User-created entry
  AUTOMATIC = 'AUTOMATIC',           // System-generated (e.g., from sales)
  CLOSING = 'CLOSING',               // Year-end closing entry
  ADJUSTMENT = 'ADJUSTMENT',         // Accounting adjustment
  OPENING_BALANCE = 'OPENING_BALANCE'  // Initial balances
}

export enum TransactionSource {
  MANUAL_ENTRY = 'MANUAL_ENTRY',
  SALES_INVOICE = 'SALES_INVOICE',
  PURCHASE_INVOICE = 'PURCHASE_INVOICE',
  INVENTORY_ADJUSTMENT = 'INVENTORY_ADJUSTMENT',
  PAYMENT = 'PAYMENT',
  RECEIPT = 'RECEIPT',
  YEAR_END_CLOSING = 'YEAR_END_CLOSING'
}

/**
 * Journal Entry Line Item
 * Each line represents one side of a transaction
 */
export interface JournalEntryLine {
  id: string;                       // UUID
  journalEntryId: string;           // Parent journal entry
  lineNumber: number;               // Sequence within entry
  accountNumber: number;            // COA account
  accountName: string;              // For display purposes
  description?: string;             // Line-specific description
  debitAmount: number;              // 0 if credit
  creditAmount: number;             // 0 if debit
  currency: string;                 // ISO currency code
  exchangeRate?: number;            // For multi-currency
  baseAmount: number;               // Amount in base currency
  
  // Reference tracking
  referenceType?: string;           // e.g., "INVOICE", "PAYMENT"
  referenceId?: string;             // ID of source document
  
  // Dimensions (for advanced reporting)
  departmentId?: string;
  projectId?: string;
  customDimension1?: string;
  customDimension2?: string;
}

/**
 * Journal Entry (Header)
 * The main transaction record
 */
export interface JournalEntry {
  id: string;                       // UUID
  tenantId: string;                 // Multi-tenant identifier
  journalNumber: string;            // e.g., "JE-2026-001"
  entryDate: Date;                  // Transaction date
  postingDate: Date;                // When it affects the ledger
  fiscalPeriod: string;             // e.g., "2026-01"
  fiscalYear: number;               // e.g., 2026
  
  // Entry details
  entryType: JournalEntryType;
  source: TransactionSource;
  description: string;              // Overall description
  reference?: string;               // External reference number
  
  // Lines
  lines: JournalEntryLine[];
  
  // Validation
  totalDebits: number;              // Sum of all debit lines
  totalCredits: number;             // Sum of all credit lines
  isBalanced: boolean;              // totalDebits === totalCredits
  
  // Status
  status: JournalEntryStatus;
  
  // Audit trail
  createdAt: Date;
  createdBy: string;
  postedAt?: Date;
  postedBy?: string;
  lastModifiedAt: Date;
  lastModifiedBy: string;
  
  // Sync control
  version: number;                  // For optimistic locking
  syncStatus?: 'synced' | 'pending' | 'conflict';
  lastSyncedAt?: Date;
  
  // Period locking
  isLocked: boolean;                // Period closed, cannot modify
}

/**
 * Journal Entry Creation DTO
 */
export interface CreateJournalEntryDto {
  tenantId: string;
  entryDate: Date;
  postingDate?: Date;               // Defaults to entryDate
  description: string;
  reference?: string;
  entryType: JournalEntryType;
  source: TransactionSource;
  lines: CreateJournalEntryLineDto[];
}

export interface CreateJournalEntryLineDto {
  accountNumber: number;
  description?: string;
  debitAmount: number;
  creditAmount: number;
  currency?: string;                // Defaults to base currency
  referenceType?: string;
  referenceId?: string;
}

/**
 * Journal Entry Validation Result
 */
export interface JournalEntryValidation {
  isValid: boolean;
  errors: string[];
  warnings: string[];
  
  // Specific validations
  hasBalancedDebitsCredits: boolean;
  hasValidAccounts: boolean;
  hasValidPeriod: boolean;
  isPeriodLocked: boolean;
  hasMinimumLines: boolean;        // At least 2 lines
}

/**
 * Trial Balance Entry
 * Summarizes all account balances at a point in time
 */
export interface TrialBalanceEntry {
  accountNumber: number;
  accountName: string;
  category: string;
  openingBalance: number;
  periodDebits: number;
  periodCredits: number;
  closingBalance: number;
}

/**
 * Trial Balance Report
 */
export interface TrialBalance {
  tenantId: string;
  asOfDate: Date;
  fiscalPeriod: string;
  entries: TrialBalanceEntry[];
  totalDebits: number;
  totalCredits: number;
  isBalanced: boolean;
  generatedAt: Date;
}

/**
 * Posting Summary
 * Used after posting a journal entry
 */
export interface PostingResult {
  success: boolean;
  journalEntryId: string;
  journalNumber: string;
  affectedAccounts: number[];
  errors?: string[];
  postedAt: Date;
}
