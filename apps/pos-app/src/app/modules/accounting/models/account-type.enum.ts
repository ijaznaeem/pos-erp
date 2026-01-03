/**
 * Account Categories for Chart of Accounts
 * Based on standard accounting principles with hierarchical numbering
 */
export enum AccountCategory {
  ASSET = 'ASSET',
  LIABILITY = 'LIABILITY',
  EQUITY = 'EQUITY',
  REVENUE = 'REVENUE',
  EXPENSE = 'EXPENSE'
}

/**
 * Account Type determines the normal balance (Debit or Credit)
 */
export enum BalanceType {
  DEBIT = 'DEBIT',
  CREDIT = 'CREDIT'
}

/**
 * Account Level in the hierarchy
 */
export enum AccountLevel {
  HEADER = 'HEADER',      // Non-posting account (e.g., "1000 - Assets")
  ACCOUNT = 'ACCOUNT'     // Posting account (e.g., "1111 - Petty Cash")
}

/**
 * Financial Statement Type
 */
export enum StatementType {
  BALANCE_SHEET = 'BALANCE_SHEET',
  PROFIT_LOSS = 'PROFIT_LOSS',
  CASH_FLOW = 'CASH_FLOW'
}

/**
 * Account number ranges for standard COA
 */
export const ACCOUNT_RANGES = {
  ASSETS: { min: 1000, max: 1999 },
  LIABILITIES: { min: 2000, max: 2999 },
  EQUITY: { min: 3000, max: 3999 },
  REVENUE: { min: 4000, max: 4999 },
  EXPENSES: { min: 5000, max: 5999 }
} as const;

/**
 * Standard closing account numbers
 */
export const SPECIAL_ACCOUNTS = {
  INCOME_SUMMARY: 3999,        // Temporary closing account
  RETAINED_EARNINGS: 3900,     // Equity account for net profit/loss
  COGS: 5100,                  // Cost of Goods Sold
  INVENTORY: 1301              // Finished Goods Inventory
} as const;
