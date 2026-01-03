/**
 * Financial Statement Models
 */

export enum StatementPeriod {
  MONTHLY = 'MONTHLY',
  QUARTERLY = 'QUARTERLY',
  YEARLY = 'YEARLY',
  CUSTOM = 'CUSTOM'
}

export enum ComparisonType {
  NONE = 'NONE',
  PRIOR_PERIOD = 'PRIOR_PERIOD',
  PRIOR_YEAR = 'PRIOR_YEAR',
  BUDGET = 'BUDGET'
}

/**
 * Income Statement (Profit & Loss)
 */
export interface IncomeStatement {
  tenantId: string;
  periodStart: Date;
  periodEnd: Date;
  currency: string;
  
  // Revenue
  revenue: IncomeStatementSection;
  
  // Cost of Goods Sold
  costOfGoodsSold: IncomeStatementSection;
  
  // Gross Profit
  grossProfit: number;
  grossProfitMargin: number;
  
  // Operating Expenses
  operatingExpenses: IncomeStatementSection;
  
  // Operating Income
  operatingIncome: number;
  operatingMargin: number;
  
  // Other Income/Expenses
  otherIncome: IncomeStatementSection;
  otherExpenses: IncomeStatementSection;
  
  // Net Income
  netIncome: number;
  netMargin: number;
  
  // Comparison data (if applicable)
  comparison?: IncomeStatement;
  comparisonType?: ComparisonType;
  
  generatedAt: Date;
}

export interface IncomeStatementSection {
  sectionName: string;
  accounts: IncomeStatementLine[];
  total: number;
}

export interface IncomeStatementLine {
  accountNumber: number;
  accountName: string;
  amount: number;
  percentage?: number; // % of revenue
  comparison?: number; // Comparison period amount
  variance?: number; // Difference
  variancePercentage?: number;
}

/**
 * Balance Sheet
 */
export interface BalanceSheet {
  tenantId: string;
  asOfDate: Date;
  currency: string;
  
  // Assets
  currentAssets: BalanceSheetSection;
  fixedAssets: BalanceSheetSection;
  otherAssets: BalanceSheetSection;
  totalAssets: number;
  
  // Liabilities
  currentLiabilities: BalanceSheetSection;
  longTermLiabilities: BalanceSheetSection;
  totalLiabilities: number;
  
  // Equity
  equity: BalanceSheetSection;
  totalEquity: number;
  
  // Verification
  isBalanced: boolean;
  difference: number;
  
  // Ratios
  currentRatio: number; // Current Assets / Current Liabilities
  quickRatio: number; // (Current Assets - Inventory) / Current Liabilities
  debtToEquityRatio: number; // Total Liabilities / Total Equity
  
  // Comparison data
  comparison?: BalanceSheet;
  comparisonType?: ComparisonType;
  
  generatedAt: Date;
}

export interface BalanceSheetSection {
  sectionName: string;
  accounts: BalanceSheetLine[];
  total: number;
}

export interface BalanceSheetLine {
  accountNumber: number;
  accountName: string;
  amount: number;
  percentage?: number; // % of total assets/liabilities
  comparison?: number;
  variance?: number;
  variancePercentage?: number;
}

/**
 * Cash Flow Statement
 */
export interface CashFlowStatement {
  tenantId: string;
  periodStart: Date;
  periodEnd: Date;
  currency: string;
  
  // Operating Activities
  operatingActivities: CashFlowSection;
  netCashFromOperating: number;
  
  // Investing Activities
  investingActivities: CashFlowSection;
  netCashFromInvesting: number;
  
  // Financing Activities
  financingActivities: CashFlowSection;
  netCashFromFinancing: number;
  
  // Summary
  netChangeInCash: number;
  cashAtBeginning: number;
  cashAtEnd: number;
  
  // Verification with balance sheet
  cashPerBalanceSheet: number;
  reconciliationDifference: number;
  
  // Comparison data
  comparison?: CashFlowStatement;
  comparisonType?: ComparisonType;
  
  generatedAt: Date;
}

export interface CashFlowSection {
  sectionName: string;
  items: CashFlowLine[];
  subtotal: number;
}

export interface CashFlowLine {
  description: string;
  amount: number;
  accountNumber?: number;
  comparison?: number;
  variance?: number;
}

/**
 * Trial Balance
 */
export interface TrialBalance {
  tenantId: string;
  asOfDate: Date;
  currency: string;
  
  accounts: TrialBalanceAccount[];
  
  totalDebits: number;
  totalCredits: number;
  isBalanced: boolean;
  difference: number;
  
  generatedAt: Date;
}

export interface TrialBalanceAccount {
  accountNumber: number;
  accountName: string;
  accountType: string;
  debit: number;
  credit: number;
  balance: number;
  normalBalance: 'DEBIT' | 'CREDIT';
}

/**
 * General Ledger Report
 */
export interface GeneralLedger {
  tenantId: string;
  accountNumber: number;
  accountName: string;
  periodStart: Date;
  periodEnd: Date;
  
  openingBalance: number;
  transactions: GeneralLedgerTransaction[];
  closingBalance: number;
  
  totalDebits: number;
  totalCredits: number;
  netChange: number;
  
  generatedAt: Date;
}

export interface GeneralLedgerTransaction {
  date: Date;
  journalEntryNumber: string;
  description: string;
  reference?: string;
  debit: number;
  credit: number;
  balance: number;
}

/**
 * Financial Ratios
 */
export interface FinancialRatios {
  tenantId: string;
  asOfDate: Date;
  
  // Liquidity Ratios
  currentRatio: number;
  quickRatio: number;
  cashRatio: number;
  
  // Profitability Ratios
  grossProfitMargin: number;
  operatingMargin: number;
  netProfitMargin: number;
  returnOnAssets: number;
  returnOnEquity: number;
  
  // Efficiency Ratios
  inventoryTurnover: number;
  daysInventoryOutstanding: number;
  receivablesTurnover: number;
  daysSalesOutstanding: number;
  assetTurnover: number;
  
  // Leverage Ratios
  debtToAssets: number;
  debtToEquity: number;
  equityMultiplier: number;
  interestCoverage: number;
  
  generatedAt: Date;
}

/**
 * Report Parameters
 */
export interface ReportParameters {
  tenantId: string;
  periodStart?: Date;
  periodEnd?: Date;
  asOfDate?: Date;
  comparison?: ComparisonType;
  accountFilter?: number[]; // Specific accounts
  includeZeroBalances?: boolean;
  includeInactive?: boolean;
  groupBy?: 'ACCOUNT' | 'CATEGORY' | 'DATE';
  sortBy?: 'ACCOUNT' | 'AMOUNT' | 'DATE';
  format?: 'SUMMARY' | 'DETAILED';
}

/**
 * Export Options
 */
export interface ExportOptions {
  format: 'PDF' | 'EXCEL' | 'CSV';
  includeCharts?: boolean;
  includeComparison?: boolean;
  pageSize?: 'A4' | 'LETTER' | 'LEGAL';
  orientation?: 'PORTRAIT' | 'LANDSCAPE';
}
