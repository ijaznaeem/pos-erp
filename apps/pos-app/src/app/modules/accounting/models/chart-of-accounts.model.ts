import { AccountCategory, AccountLevel, BalanceType, StatementType } from './account-type.enum';

/**
 * Chart of Accounts Model
 * Represents a single account in the financial system
 */
export interface ChartOfAccount {
  id: string;                        // UUID
  tenantId: string;                  // Multi-tenant identifier
  accountNumber: number;             // e.g., 1111, 4001
  accountName: string;               // e.g., "Petty Cash", "Sales Revenue"
  category: AccountCategory;         // ASSET, LIABILITY, etc.
  accountLevel: AccountLevel;        // HEADER or ACCOUNT
  balanceType: BalanceType;          // DEBIT or CREDIT (normal balance)
  statementType: StatementType;      // Which financial statement it appears on
  parentAccountNumber?: number;      // For hierarchical structure
  description?: string;              // Additional details
  
  // Financial Data
  currentBalance: number;            // Current balance in base currency
  currency: string;                  // ISO currency code (e.g., "USD")
  
  // Control Flags
  isActive: boolean;                 // Can be used in transactions
  isSystemAccount: boolean;          // Cannot be deleted (e.g., Retained Earnings)
  allowManualEntry: boolean;         // Can be used in manual journal entries
  requiresSubAccount: boolean;       // Must have child accounts
  
  // Metadata
  createdAt: Date;
  updatedAt: Date;
  createdBy: string;
  version: number;                   // For optimistic locking
}

/**
 * Account Balance Summary
 * Used for Trial Balance and reporting
 */
export interface AccountBalance {
  accountNumber: number;
  accountName: string;
  category: AccountCategory;
  debitBalance: number;
  creditBalance: number;
  netBalance: number;               // Signed balance based on normal balance type
  period: string;                   // e.g., "2026-01" for January 2026
}

/**
 * Account Hierarchy Node
 * For tree-based COA display
 */
export interface AccountHierarchyNode {
  account: ChartOfAccount;
  children: AccountHierarchyNode[];
  level: number;                    // 0 = root, 1 = first level, etc.
  hasChildren: boolean;
}

/**
 * Account Creation DTO
 */
export interface CreateAccountDto {
  tenantId: string;
  accountNumber: number;
  accountName: string;
  category: AccountCategory;
  accountLevel: AccountLevel;
  parentAccountNumber?: number;
  description?: string;
  currency?: string;
  allowManualEntry?: boolean;
}

/**
 * Account Update DTO
 */
export interface UpdateAccountDto {
  accountName?: string;
  description?: string;
  isActive?: boolean;
  allowManualEntry?: boolean;
}

/**
 * Standard Chart of Accounts Template
 * Can be used to initialize a new tenant's COA
 */
export const STANDARD_COA_TEMPLATE: Partial<ChartOfAccount>[] = [
  // Assets (1000-1999)
  {
    accountNumber: 1000,
    accountName: 'Assets',
    category: AccountCategory.ASSET,
    accountLevel: AccountLevel.HEADER,
    balanceType: BalanceType.DEBIT,
    statementType: StatementType.BALANCE_SHEET,
    isSystemAccount: true,
    requiresSubAccount: true
  },
  {
    accountNumber: 1100,
    accountName: 'Current Assets',
    category: AccountCategory.ASSET,
    accountLevel: AccountLevel.HEADER,
    balanceType: BalanceType.DEBIT,
    statementType: StatementType.BALANCE_SHEET,
    parentAccountNumber: 1000,
    isSystemAccount: true
  },
  {
    accountNumber: 1111,
    accountName: 'Petty Cash',
    category: AccountCategory.ASSET,
    accountLevel: AccountLevel.ACCOUNT,
    balanceType: BalanceType.DEBIT,
    statementType: StatementType.BALANCE_SHEET,
    parentAccountNumber: 1100,
    allowManualEntry: true
  },
  {
    accountNumber: 1112,
    accountName: 'Bank - Operating Account',
    category: AccountCategory.ASSET,
    accountLevel: AccountLevel.ACCOUNT,
    balanceType: BalanceType.DEBIT,
    statementType: StatementType.BALANCE_SHEET,
    parentAccountNumber: 1100,
    allowManualEntry: true
  },
  {
    accountNumber: 1200,
    accountName: 'Accounts Receivable',
    category: AccountCategory.ASSET,
    accountLevel: AccountLevel.HEADER,
    balanceType: BalanceType.DEBIT,
    statementType: StatementType.BALANCE_SHEET,
    parentAccountNumber: 1100,
    isSystemAccount: true
  },
  {
    accountNumber: 1201,
    accountName: 'Trade Debtors',
    category: AccountCategory.ASSET,
    accountLevel: AccountLevel.ACCOUNT,
    balanceType: BalanceType.DEBIT,
    statementType: StatementType.BALANCE_SHEET,
    parentAccountNumber: 1200,
    allowManualEntry: false  // Managed by AR module
  },
  {
    accountNumber: 1300,
    accountName: 'Inventory',
    category: AccountCategory.ASSET,
    accountLevel: AccountLevel.HEADER,
    balanceType: BalanceType.DEBIT,
    statementType: StatementType.BALANCE_SHEET,
    parentAccountNumber: 1100,
    isSystemAccount: true
  },
  {
    accountNumber: 1301,
    accountName: 'Finished Goods',
    category: AccountCategory.ASSET,
    accountLevel: AccountLevel.ACCOUNT,
    balanceType: BalanceType.DEBIT,
    statementType: StatementType.BALANCE_SHEET,
    parentAccountNumber: 1300,
    allowManualEntry: false,  // Managed by inventory module
    isSystemAccount: true
  },
  
  // Liabilities (2000-2999)
  {
    accountNumber: 2000,
    accountName: 'Liabilities',
    category: AccountCategory.LIABILITY,
    accountLevel: AccountLevel.HEADER,
    balanceType: BalanceType.CREDIT,
    statementType: StatementType.BALANCE_SHEET,
    isSystemAccount: true,
    requiresSubAccount: true
  },
  {
    accountNumber: 2100,
    accountName: 'Current Liabilities',
    category: AccountCategory.LIABILITY,
    accountLevel: AccountLevel.HEADER,
    balanceType: BalanceType.CREDIT,
    statementType: StatementType.BALANCE_SHEET,
    parentAccountNumber: 2000,
    isSystemAccount: true
  },
  {
    accountNumber: 2200,
    accountName: 'Accounts Payable',
    category: AccountCategory.LIABILITY,
    accountLevel: AccountLevel.ACCOUNT,
    balanceType: BalanceType.CREDIT,
    statementType: StatementType.BALANCE_SHEET,
    parentAccountNumber: 2100,
    allowManualEntry: false
  },
  
  // Equity (3000-3999)
  {
    accountNumber: 3000,
    accountName: 'Equity',
    category: AccountCategory.EQUITY,
    accountLevel: AccountLevel.HEADER,
    balanceType: BalanceType.CREDIT,
    statementType: StatementType.BALANCE_SHEET,
    isSystemAccount: true,
    requiresSubAccount: true
  },
  {
    accountNumber: 3900,
    accountName: 'Retained Earnings',
    category: AccountCategory.EQUITY,
    accountLevel: AccountLevel.ACCOUNT,
    balanceType: BalanceType.CREDIT,
    statementType: StatementType.BALANCE_SHEET,
    parentAccountNumber: 3000,
    allowManualEntry: false,  // Managed by year-end closing
    isSystemAccount: true
  },
  {
    accountNumber: 3999,
    accountName: 'Income Summary',
    category: AccountCategory.EQUITY,
    accountLevel: AccountLevel.ACCOUNT,
    balanceType: BalanceType.CREDIT,
    statementType: StatementType.BALANCE_SHEET,
    parentAccountNumber: 3000,
    allowManualEntry: false,  // Temporary account for closing
    isSystemAccount: true
  },
  
  // Revenue (4000-4999)
  {
    accountNumber: 4000,
    accountName: 'Revenue',
    category: AccountCategory.REVENUE,
    accountLevel: AccountLevel.HEADER,
    balanceType: BalanceType.CREDIT,
    statementType: StatementType.PROFIT_LOSS,
    isSystemAccount: true,
    requiresSubAccount: true
  },
  {
    accountNumber: 4100,
    accountName: 'Sales Revenue',
    category: AccountCategory.REVENUE,
    accountLevel: AccountLevel.ACCOUNT,
    balanceType: BalanceType.CREDIT,
    statementType: StatementType.PROFIT_LOSS,
    parentAccountNumber: 4000,
    allowManualEntry: false  // Managed by sales module
  },
  
  // Expenses (5000-5999)
  {
    accountNumber: 5000,
    accountName: 'Expenses',
    category: AccountCategory.EXPENSE,
    accountLevel: AccountLevel.HEADER,
    balanceType: BalanceType.DEBIT,
    statementType: StatementType.PROFIT_LOSS,
    isSystemAccount: true,
    requiresSubAccount: true
  },
  {
    accountNumber: 5100,
    accountName: 'Cost of Goods Sold',
    category: AccountCategory.EXPENSE,
    accountLevel: AccountLevel.ACCOUNT,
    balanceType: BalanceType.DEBIT,
    statementType: StatementType.PROFIT_LOSS,
    parentAccountNumber: 5000,
    allowManualEntry: false,  // Managed by inventory module
    isSystemAccount: true
  },
  {
    accountNumber: 5200,
    accountName: 'Operating Expenses',
    category: AccountCategory.EXPENSE,
    accountLevel: AccountLevel.HEADER,
    balanceType: BalanceType.DEBIT,
    statementType: StatementType.PROFIT_LOSS,
    parentAccountNumber: 5000,
    isSystemAccount: true
  },
  {
    accountNumber: 5210,
    accountName: 'Salaries and Wages',
    category: AccountCategory.EXPENSE,
    accountLevel: AccountLevel.ACCOUNT,
    balanceType: BalanceType.DEBIT,
    statementType: StatementType.PROFIT_LOSS,
    parentAccountNumber: 5200,
    allowManualEntry: true
  },
  {
    accountNumber: 5220,
    accountName: 'Rent Expense',
    category: AccountCategory.EXPENSE,
    accountLevel: AccountLevel.ACCOUNT,
    balanceType: BalanceType.DEBIT,
    statementType: StatementType.PROFIT_LOSS,
    parentAccountNumber: 5200,
    allowManualEntry: true
  }
];
