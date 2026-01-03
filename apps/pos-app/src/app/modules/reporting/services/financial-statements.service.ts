import { Injectable } from '@angular/core';
import { db } from '../../../shared/database/erp-database';
import {
  IncomeStatement,
  BalanceSheet,
  CashFlowStatement,
  TrialBalance,
  GeneralLedger,
  FinancialRatios,
  ReportParameters,
  IncomeStatementSection,
  IncomeStatementLine,
  BalanceSheetSection,
  BalanceSheetLine,
  ComparisonType
} from '../models/financial-statement.model';
import { AccountCategory, AccountType } from '../../accounting/models/chart-of-accounts.model';

/**
 * Financial Statements Service
 * Generates financial reports from accounting data
 */
@Injectable({
  providedIn: 'root'
})
export class FinancialStatementsService {

  /**
   * Generate Income Statement (Profit & Loss)
   */
  async generateIncomeStatement(params: ReportParameters): Promise<IncomeStatement> {
    const { tenantId, periodStart, periodEnd, comparison } = params;

    if (!periodStart || !periodEnd) {
      throw new Error('Period start and end dates are required');
    }

    // Get all journal entries in period
    const entries = await db.journalEntries
      .where('tenantId')
      .equals(tenantId)
      .filter(je => 
        je.entryDate >= periodStart && 
        je.entryDate <= periodEnd &&
        je.status === 'POSTED'
      )
      .toArray();

    // Get chart of accounts
    const accounts = await db.chartOfAccounts
      .where('tenantId')
      .equals(tenantId)
      .toArray();

    // Calculate account balances
    const accountBalances = new Map<number, number>();
    
    for (const entry of entries) {
      for (const line of entry.lines) {
        const current = accountBalances.get(line.accountNumber) || 0;
        const account = accounts.find(a => a.accountNumber === line.accountNumber);
        
        if (!account) continue;

        // Revenue and Expense accounts
        if (account.category === AccountCategory.REVENUE) {
          // Credit increases revenue
          accountBalances.set(line.accountNumber, current + line.credit - line.debit);
        } else if (account.category === AccountCategory.EXPENSE) {
          // Debit increases expense
          accountBalances.set(line.accountNumber, current + line.debit - line.credit);
        }
      }
    }

    // Build Revenue section
    const revenueAccounts = accounts.filter(a => 
      a.category === AccountCategory.REVENUE && 
      (params.includeZeroBalances || (accountBalances.get(a.accountNumber) || 0) !== 0)
    );

    const revenue: IncomeStatementSection = {
      sectionName: 'Revenue',
      accounts: revenueAccounts.map(account => ({
        accountNumber: account.accountNumber,
        accountName: account.accountName,
        amount: accountBalances.get(account.accountNumber) || 0
      })),
      total: 0
    };
    revenue.total = revenue.accounts.reduce((sum, acc) => sum + acc.amount, 0);

    // Build Cost of Goods Sold section
    const cogsAccounts = accounts.filter(a => 
      a.category === AccountCategory.EXPENSE && 
      a.accountNumber >= 5000 && a.accountNumber < 5200 && // COGS range
      (params.includeZeroBalances || (accountBalances.get(a.accountNumber) || 0) !== 0)
    );

    const costOfGoodsSold: IncomeStatementSection = {
      sectionName: 'Cost of Goods Sold',
      accounts: cogsAccounts.map(account => ({
        accountNumber: account.accountNumber,
        accountName: account.accountName,
        amount: accountBalances.get(account.accountNumber) || 0
      })),
      total: 0
    };
    costOfGoodsSold.total = costOfGoodsSold.accounts.reduce((sum, acc) => sum + acc.amount, 0);

    // Calculate Gross Profit
    const grossProfit = revenue.total - costOfGoodsSold.total;
    const grossProfitMargin = revenue.total > 0 ? (grossProfit / revenue.total) * 100 : 0;

    // Build Operating Expenses section
    const opexAccounts = accounts.filter(a => 
      a.category === AccountCategory.EXPENSE && 
      a.accountNumber >= 5200 && // Operating expenses range
      (params.includeZeroBalances || (accountBalances.get(a.accountNumber) || 0) !== 0)
    );

    const operatingExpenses: IncomeStatementSection = {
      sectionName: 'Operating Expenses',
      accounts: opexAccounts.map(account => ({
        accountNumber: account.accountNumber,
        accountName: account.accountName,
        amount: accountBalances.get(account.accountNumber) || 0
      })),
      total: 0
    };
    operatingExpenses.total = operatingExpenses.accounts.reduce((sum, acc) => sum + acc.amount, 0);

    // Calculate Operating Income
    const operatingIncome = grossProfit - operatingExpenses.total;
    const operatingMargin = revenue.total > 0 ? (operatingIncome / revenue.total) * 100 : 0;

    // Other Income/Expenses (simplified for now)
    const otherIncome: IncomeStatementSection = {
      sectionName: 'Other Income',
      accounts: [],
      total: 0
    };

    const otherExpenses: IncomeStatementSection = {
      sectionName: 'Other Expenses',
      accounts: [],
      total: 0
    };

    // Calculate Net Income
    const netIncome = operatingIncome + otherIncome.total - otherExpenses.total;
    const netMargin = revenue.total > 0 ? (netIncome / revenue.total) * 100 : 0;

    // Calculate percentages of revenue
    revenue.accounts.forEach(acc => {
      acc.percentage = revenue.total > 0 ? (acc.amount / revenue.total) * 100 : 0;
    });
    costOfGoodsSold.accounts.forEach(acc => {
      acc.percentage = revenue.total > 0 ? (acc.amount / revenue.total) * 100 : 0;
    });
    operatingExpenses.accounts.forEach(acc => {
      acc.percentage = revenue.total > 0 ? (acc.amount / revenue.total) * 100 : 0;
    });

    const statement: IncomeStatement = {
      tenantId,
      periodStart,
      periodEnd,
      currency: 'PHP',
      revenue,
      costOfGoodsSold,
      grossProfit,
      grossProfitMargin,
      operatingExpenses,
      operatingIncome,
      operatingMargin,
      otherIncome,
      otherExpenses,
      netIncome,
      netMargin,
      generatedAt: new Date()
    };

    // Generate comparison if requested
    if (comparison && comparison !== ComparisonType.NONE) {
      statement.comparison = await this.generateComparisonIncomeStatement(params, comparison);
      statement.comparisonType = comparison;
      
      // Calculate variances
      this.calculateIncomeStatementVariances(statement);
    }

    return statement;
  }

  /**
   * Generate Balance Sheet
   */
  async generateBalanceSheet(params: ReportParameters): Promise<BalanceSheet> {
    const { tenantId, asOfDate } = params;

    if (!asOfDate) {
      throw new Error('As of date is required');
    }

    // Get all accounts
    const accounts = await db.chartOfAccounts
      .where('tenantId')
      .equals(tenantId)
      .toArray();

    // Calculate account balances as of date
    const accountBalances = new Map<number, number>();
    
    const entries = await db.journalEntries
      .where('tenantId')
      .equals(tenantId)
      .filter(je => je.entryDate <= asOfDate && je.status === 'POSTED')
      .toArray();

    for (const entry of entries) {
      for (const line of entry.lines) {
        const current = accountBalances.get(line.accountNumber) || 0;
        const account = accounts.find(a => a.accountNumber === line.accountNumber);
        
        if (!account) continue;

        // Debit increases: Assets, Expenses
        // Credit increases: Liabilities, Equity, Revenue
        if (account.normalBalance === 'DEBIT') {
          accountBalances.set(line.accountNumber, current + line.debit - line.credit);
        } else {
          accountBalances.set(line.accountNumber, current + line.credit - line.debit);
        }
      }
    }

    // Build Current Assets
    const currentAssetAccounts = accounts.filter(a => 
      a.category === AccountCategory.ASSET && 
      a.accountNumber >= 1000 && a.accountNumber < 1500 &&
      (params.includeZeroBalances || (accountBalances.get(a.accountNumber) || 0) !== 0)
    );

    const currentAssets: BalanceSheetSection = {
      sectionName: 'Current Assets',
      accounts: currentAssetAccounts.map(account => ({
        accountNumber: account.accountNumber,
        accountName: account.accountName,
        amount: accountBalances.get(account.accountNumber) || 0
      })),
      total: 0
    };
    currentAssets.total = currentAssets.accounts.reduce((sum, acc) => sum + acc.amount, 0);

    // Build Fixed Assets
    const fixedAssetAccounts = accounts.filter(a => 
      a.category === AccountCategory.ASSET && 
      a.accountNumber >= 1500 && a.accountNumber < 2000 &&
      (params.includeZeroBalances || (accountBalances.get(a.accountNumber) || 0) !== 0)
    );

    const fixedAssets: BalanceSheetSection = {
      sectionName: 'Fixed Assets',
      accounts: fixedAssetAccounts.map(account => ({
        accountNumber: account.accountNumber,
        accountName: account.accountName,
        amount: accountBalances.get(account.accountNumber) || 0
      })),
      total: 0
    };
    fixedAssets.total = fixedAssets.accounts.reduce((sum, acc) => sum + acc.amount, 0);

    // Other Assets
    const otherAssets: BalanceSheetSection = {
      sectionName: 'Other Assets',
      accounts: [],
      total: 0
    };

    const totalAssets = currentAssets.total + fixedAssets.total + otherAssets.total;

    // Build Current Liabilities
    const currentLiabilityAccounts = accounts.filter(a => 
      a.category === AccountCategory.LIABILITY && 
      a.accountNumber >= 2000 && a.accountNumber < 2500 &&
      (params.includeZeroBalances || (accountBalances.get(a.accountNumber) || 0) !== 0)
    );

    const currentLiabilities: BalanceSheetSection = {
      sectionName: 'Current Liabilities',
      accounts: currentLiabilityAccounts.map(account => ({
        accountNumber: account.accountNumber,
        accountName: account.accountName,
        amount: accountBalances.get(account.accountNumber) || 0
      })),
      total: 0
    };
    currentLiabilities.total = currentLiabilities.accounts.reduce((sum, acc) => sum + acc.amount, 0);

    // Build Long-term Liabilities
    const longTermLiabilityAccounts = accounts.filter(a => 
      a.category === AccountCategory.LIABILITY && 
      a.accountNumber >= 2500 &&
      (params.includeZeroBalances || (accountBalances.get(a.accountNumber) || 0) !== 0)
    );

    const longTermLiabilities: BalanceSheetSection = {
      sectionName: 'Long-term Liabilities',
      accounts: longTermLiabilityAccounts.map(account => ({
        accountNumber: account.accountNumber,
        accountName: account.accountName,
        amount: accountBalances.get(account.accountNumber) || 0
      })),
      total: 0
    };
    longTermLiabilities.total = longTermLiabilities.accounts.reduce((sum, acc) => sum + acc.amount, 0);

    const totalLiabilities = currentLiabilities.total + longTermLiabilities.total;

    // Build Equity
    const equityAccounts = accounts.filter(a => 
      a.category === AccountCategory.EQUITY &&
      (params.includeZeroBalances || (accountBalances.get(a.accountNumber) || 0) !== 0)
    );

    const equity: BalanceSheetSection = {
      sectionName: 'Equity',
      accounts: equityAccounts.map(account => ({
        accountNumber: account.accountNumber,
        accountName: account.accountName,
        amount: accountBalances.get(account.accountNumber) || 0
      })),
      total: 0
    };
    equity.total = equity.accounts.reduce((sum, acc) => sum + acc.amount, 0);

    // Add current period net income to equity
    const periodStart = new Date(asOfDate.getFullYear(), 0, 1); // Start of year
    const incomeStatement = await this.generateIncomeStatement({
      tenantId,
      periodStart,
      periodEnd: asOfDate
    });
    
    equity.accounts.push({
      accountNumber: 9999,
      accountName: 'Current Period Net Income',
      amount: incomeStatement.netIncome
    });
    equity.total += incomeStatement.netIncome;

    const totalEquity = equity.total;
    const totalLiabilitiesAndEquity = totalLiabilities + totalEquity;

    // Calculate percentages
    [currentAssets, fixedAssets, otherAssets].forEach(section => {
      section.accounts.forEach(acc => {
        acc.percentage = totalAssets > 0 ? (acc.amount / totalAssets) * 100 : 0;
      });
    });

    [currentLiabilities, longTermLiabilities].forEach(section => {
      section.accounts.forEach(acc => {
        acc.percentage = totalLiabilitiesAndEquity > 0 ? (acc.amount / totalLiabilitiesAndEquity) * 100 : 0;
      });
    });

    equity.accounts.forEach(acc => {
      acc.percentage = totalLiabilitiesAndEquity > 0 ? (acc.amount / totalLiabilitiesAndEquity) * 100 : 0;
    });

    // Calculate ratios
    const currentRatio = currentLiabilities.total > 0 
      ? currentAssets.total / currentLiabilities.total 
      : 0;

    const inventoryAmount = currentAssets.accounts
      .filter(a => a.accountNumber >= 1300 && a.accountNumber < 1400)
      .reduce((sum, a) => sum + a.amount, 0);
    
    const quickRatio = currentLiabilities.total > 0 
      ? (currentAssets.total - inventoryAmount) / currentLiabilities.total 
      : 0;

    const debtToEquityRatio = totalEquity > 0 
      ? totalLiabilities / totalEquity 
      : 0;

    const balanceSheet: BalanceSheet = {
      tenantId,
      asOfDate,
      currency: 'PHP',
      currentAssets,
      fixedAssets,
      otherAssets,
      totalAssets,
      currentLiabilities,
      longTermLiabilities,
      totalLiabilities,
      equity,
      totalEquity,
      isBalanced: Math.abs(totalAssets - totalLiabilitiesAndEquity) < 0.01,
      difference: totalAssets - totalLiabilitiesAndEquity,
      currentRatio,
      quickRatio,
      debtToEquityRatio,
      generatedAt: new Date()
    };

    return balanceSheet;
  }

  /**
   * Generate Trial Balance
   */
  async generateTrialBalance(params: ReportParameters): Promise<TrialBalance> {
    const { tenantId, asOfDate } = params;

    if (!asOfDate) {
      throw new Error('As of date is required');
    }

    const accounts = await db.chartOfAccounts
      .where('tenantId')
      .equals(tenantId)
      .toArray();

    const accountBalances = new Map<number, { debit: number; credit: number }>();

    const entries = await db.journalEntries
      .where('tenantId')
      .equals(tenantId)
      .filter(je => je.entryDate <= asOfDate && je.status === 'POSTED')
      .toArray();

    // Calculate debit and credit totals for each account
    for (const entry of entries) {
      for (const line of entry.lines) {
        const current = accountBalances.get(line.accountNumber) || { debit: 0, credit: 0 };
        accountBalances.set(line.accountNumber, {
          debit: current.debit + line.debit,
          credit: current.credit + line.credit
        });
      }
    }

    const trialBalanceAccounts = accounts
      .filter(account => {
        const balance = accountBalances.get(account.accountNumber);
        return params.includeZeroBalances || 
          (balance && (balance.debit !== 0 || balance.credit !== 0));
      })
      .map(account => {
        const balance = accountBalances.get(account.accountNumber) || { debit: 0, credit: 0 };
        const netBalance = balance.debit - balance.credit;
        
        return {
          accountNumber: account.accountNumber,
          accountName: account.accountName,
          accountType: account.category,
          debit: balance.debit,
          credit: balance.credit,
          balance: netBalance,
          normalBalance: account.normalBalance
        };
      })
      .sort((a, b) => a.accountNumber - b.accountNumber);

    const totalDebits = trialBalanceAccounts.reduce((sum, acc) => sum + acc.debit, 0);
    const totalCredits = trialBalanceAccounts.reduce((sum, acc) => sum + acc.credit, 0);

    return {
      tenantId,
      asOfDate,
      currency: 'PHP',
      accounts: trialBalanceAccounts,
      totalDebits,
      totalCredits,
      isBalanced: Math.abs(totalDebits - totalCredits) < 0.01,
      difference: totalDebits - totalCredits,
      generatedAt: new Date()
    };
  }

  /**
   * Generate General Ledger for specific account
   */
  async generateGeneralLedger(
    tenantId: string,
    accountNumber: number,
    periodStart: Date,
    periodEnd: Date
  ): Promise<GeneralLedger> {
    const account = await db.chartOfAccounts
      .where(['tenantId+accountNumber'])
      .equals([tenantId, accountNumber])
      .first();

    if (!account) {
      throw new Error('Account not found');
    }

    // Get opening balance
    const openingEntries = await db.journalEntries
      .where('tenantId')
      .equals(tenantId)
      .filter(je => je.entryDate < periodStart && je.status === 'POSTED')
      .toArray();

    let openingBalance = 0;
    for (const entry of openingEntries) {
      for (const line of entry.lines) {
        if (line.accountNumber === accountNumber) {
          if (account.normalBalance === 'DEBIT') {
            openingBalance += line.debit - line.credit;
          } else {
            openingBalance += line.credit - line.debit;
          }
        }
      }
    }

    // Get transactions in period
    const periodEntries = await db.journalEntries
      .where('tenantId')
      .equals(tenantId)
      .filter(je => 
        je.entryDate >= periodStart && 
        je.entryDate <= periodEnd && 
        je.status === 'POSTED'
      )
      .toArray();

    const transactions: any[] = [];
    let runningBalance = openingBalance;
    let totalDebits = 0;
    let totalCredits = 0;

    for (const entry of periodEntries) {
      for (const line of entry.lines) {
        if (line.accountNumber === accountNumber) {
          if (account.normalBalance === 'DEBIT') {
            runningBalance += line.debit - line.credit;
          } else {
            runningBalance += line.credit - line.debit;
          }

          totalDebits += line.debit;
          totalCredits += line.credit;

          transactions.push({
            date: entry.entryDate,
            journalEntryNumber: entry.entryNumber,
            description: entry.description,
            reference: entry.reference,
            debit: line.debit,
            credit: line.credit,
            balance: runningBalance
          });
        }
      }
    }

    return {
      tenantId,
      accountNumber,
      accountName: account.accountName,
      periodStart,
      periodEnd,
      openingBalance,
      transactions: transactions.sort((a, b) => a.date.getTime() - b.date.getTime()),
      closingBalance: runningBalance,
      totalDebits,
      totalCredits,
      netChange: runningBalance - openingBalance,
      generatedAt: new Date()
    };
  }

  /**
   * Helper: Generate comparison income statement
   */
  private async generateComparisonIncomeStatement(
    params: ReportParameters,
    comparisonType: ComparisonType
  ): Promise<IncomeStatement> {
    let comparisonStart: Date;
    let comparisonEnd: Date;

    if (comparisonType === ComparisonType.PRIOR_PERIOD) {
      const periodDays = Math.floor(
        (params.periodEnd!.getTime() - params.periodStart!.getTime()) / (1000 * 60 * 60 * 24)
      );
      comparisonEnd = new Date(params.periodStart!);
      comparisonEnd.setDate(comparisonEnd.getDate() - 1);
      comparisonStart = new Date(comparisonEnd);
      comparisonStart.setDate(comparisonStart.getDate() - periodDays);
    } else if (comparisonType === ComparisonType.PRIOR_YEAR) {
      comparisonStart = new Date(params.periodStart!);
      comparisonStart.setFullYear(comparisonStart.getFullYear() - 1);
      comparisonEnd = new Date(params.periodEnd!);
      comparisonEnd.setFullYear(comparisonEnd.getFullYear() - 1);
    } else {
      throw new Error('Comparison type not supported');
    }

    return this.generateIncomeStatement({
      ...params,
      periodStart: comparisonStart,
      periodEnd: comparisonEnd,
      comparison: ComparisonType.NONE // Prevent recursive comparison
    });
  }

  /**
   * Helper: Calculate variances
   */
  private calculateIncomeStatementVariances(statement: IncomeStatement): void {
    if (!statement.comparison) return;

    const sections = [
      statement.revenue,
      statement.costOfGoodsSold,
      statement.operatingExpenses
    ];

    const comparisonSections = [
      statement.comparison.revenue,
      statement.comparison.costOfGoodsSold,
      statement.comparison.operatingExpenses
    ];

    sections.forEach((section, sectionIdx) => {
      section.accounts.forEach(account => {
        const compAccount = comparisonSections[sectionIdx].accounts.find(
          a => a.accountNumber === account.accountNumber
        );
        
        if (compAccount) {
          account.comparison = compAccount.amount;
          account.variance = account.amount - compAccount.amount;
          account.variancePercentage = compAccount.amount !== 0
            ? (account.variance / compAccount.amount) * 100
            : 0;
        }
      });
    });
  }
}
