import { Injectable } from '@angular/core';
import { JournalEntryService } from '../../accounting/services/journal-entry.service';
import { ChartOfAccountsService } from '../../accounting/services/chart-of-accounts.service';
import { AccountCategory } from '../../accounting/models/account-type.enum';
import { JournalEntryType, TransactionSource } from '../../accounting/models/journal-entry.model';
import { SPECIAL_ACCOUNTS } from '../../accounting/models/account-type.enum';
import { db } from '../../../shared/database/erp-database';

/**
 * Year-End Closing Service
 * Automates the financial year-end closing process
 * 
 * Process:
 * 1. Validate all transactions are posted
 * 2. Close Revenue accounts to Income Summary
 * 3. Close Expense accounts to Income Summary
 * 4. Transfer Income Summary to Retained Earnings
 * 5. Lock the fiscal period
 */
@Injectable({
  providedIn: 'root'
})
export class YearEndClosingService {
  constructor(
    private journalService: JournalEntryService,
    private coaService: ChartOfAccountsService
  ) {}

  /**
   * Execute year-end closing
   */
  async executeYearEndClose(tenantId: string, fiscalYear: number): Promise<{
    success: boolean;
    netIncome: number;
    journalEntries: string[];
    errors: string[];
    warnings: string[];
  }> {
    const errors: string[] = [];
    const warnings: string[] = [];
    const journalEntries: string[] = [];

    try {
      // Step 1: Pre-close validation
      console.log('[YearEnd] Step 1: Validation');
      const validation = await this.validateBeforeClose(tenantId, fiscalYear);
      
      if (!validation.isValid) {
        return {
          success: false,
          netIncome: 0,
          journalEntries: [],
          errors: validation.errors,
          warnings: validation.warnings
        };
      }

      warnings.push(...validation.warnings);

      // Step 2: Close Revenue accounts
      console.log('[YearEnd] Step 2: Closing Revenue accounts');
      const revenueEntry = await this.closeRevenueAccounts(tenantId, fiscalYear);
      if (revenueEntry) {
        journalEntries.push(revenueEntry);
      }

      // Step 3: Close Expense accounts
      console.log('[YearEnd] Step 3: Closing Expense accounts');
      const expenseEntry = await this.closeExpenseAccounts(tenantId, fiscalYear);
      if (expenseEntry) {
        journalEntries.push(expenseEntry);
      }

      // Step 4: Calculate net income
      const netIncome = await this.calculateNetIncome(tenantId, fiscalYear);
      console.log(`[YearEnd] Net Income: ${netIncome}`);

      // Step 5: Transfer Income Summary to Retained Earnings
      console.log('[YearEnd] Step 4: Transferring to Retained Earnings');
      const transferEntry = await this.transferToRetainedEarnings(tenantId, fiscalYear, netIncome);
      if (transferEntry) {
        journalEntries.push(transferEntry);
      }

      // Step 6: Lock the period
      console.log('[YearEnd] Step 5: Locking period');
      await this.lockFiscalPeriod(tenantId, fiscalYear);

      return {
        success: true,
        netIncome,
        journalEntries,
        errors: [],
        warnings
      };

    } catch (error) {
      console.error('[YearEnd] Year-end closing failed:', error);
      return {
        success: false,
        netIncome: 0,
        journalEntries,
        errors: [error instanceof Error ? error.message : 'Unknown error'],
        warnings
      };
    }
  }

  /**
   * Validate before closing
   */
  private async validateBeforeClose(tenantId: string, fiscalYear: number): Promise<{
    isValid: boolean;
    errors: string[];
    warnings: string[];
  }> {
    const errors: string[] = [];
    const warnings: string[] = [];

    // Check for draft journal entries
    const draftEntries = await db.journalEntries
      .where({ tenantId, fiscalYear })
      .and(entry => entry.status === 'DRAFT')
      .count();

    if (draftEntries > 0) {
      errors.push(`${draftEntries} draft journal entries must be posted or deleted before closing`);
    }

    // Check for pending sync operations
    const pendingSync = await db.syncQueue
      .where({ tenantId })
      .and(op => op.status === 'PENDING' || op.status === 'SYNCING')
      .count();

    if (pendingSync > 0) {
      warnings.push(`${pendingSync} operations are pending sync. Consider syncing before closing.`);
    }

    // Verify trial balance
    const trialBalance = await this.journalService.generateTrialBalance(
      tenantId,
      new Date(fiscalYear, 11, 31) // December 31st
    );

    if (!trialBalance.isBalanced) {
      errors.push('Trial balance is not balanced. Cannot proceed with year-end close.');
    }

    // Check if already closed
    const existingClosingEntries = await db.journalEntries
      .where({ tenantId, fiscalYear })
      .and(entry => entry.entryType === JournalEntryType.CLOSING)
      .count();

    if (existingClosingEntries > 0) {
      errors.push(`Fiscal year ${fiscalYear} appears to already be closed`);
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings
    };
  }

  /**
   * Close all revenue accounts to Income Summary
   */
  private async closeRevenueAccounts(tenantId: string, fiscalYear: number): Promise<string | null> {
    const revenueAccounts = await this.coaService.getAccountsByCategory(AccountCategory.REVENUE);
    
    const lines = [];
    let totalRevenue = 0;

    for (const account of revenueAccounts) {
      if (account.currentBalance !== 0) {
        // Revenue has credit balance, so debit to close it
        lines.push({
          accountNumber: account.accountNumber,
          debitAmount: Math.abs(account.currentBalance),
          creditAmount: 0,
          description: `Close ${account.accountName}`
        });
        totalRevenue += Math.abs(account.currentBalance);
      }
    }

    if (totalRevenue === 0) {
      return null;
    }

    // Credit Income Summary
    lines.push({
      accountNumber: SPECIAL_ACCOUNTS.INCOME_SUMMARY,
      debitAmount: 0,
      creditAmount: totalRevenue,
      description: 'Total Revenue'
    });

    const entry = await this.journalService.createJournalEntry({
      tenantId,
      entryDate: new Date(fiscalYear, 11, 31),
      description: `Year-End Close: Revenue Accounts (FY ${fiscalYear})`,
      entryType: JournalEntryType.CLOSING,
      source: TransactionSource.YEAR_END_CLOSING,
      lines
    });

    // Post the entry
    await this.journalService.postJournalEntry(entry.id);

    return entry.journalNumber;
  }

  /**
   * Close all expense accounts to Income Summary
   */
  private async closeExpenseAccounts(tenantId: string, fiscalYear: number): Promise<string | null> {
    const expenseAccounts = await this.coaService.getAccountsByCategory(AccountCategory.EXPENSE);
    
    const lines = [];
    let totalExpenses = 0;

    for (const account of expenseAccounts) {
      if (account.currentBalance !== 0) {
        // Expense has debit balance, so credit to close it
        lines.push({
          accountNumber: account.accountNumber,
          debitAmount: 0,
          creditAmount: Math.abs(account.currentBalance),
          description: `Close ${account.accountName}`
        });
        totalExpenses += Math.abs(account.currentBalance);
      }
    }

    if (totalExpenses === 0) {
      return null;
    }

    // Debit Income Summary
    lines.push({
      accountNumber: SPECIAL_ACCOUNTS.INCOME_SUMMARY,
      debitAmount: totalExpenses,
      creditAmount: 0,
      description: 'Total Expenses'
    });

    const entry = await this.journalService.createJournalEntry({
      tenantId,
      entryDate: new Date(fiscalYear, 11, 31),
      description: `Year-End Close: Expense Accounts (FY ${fiscalYear})`,
      entryType: JournalEntryType.CLOSING,
      source: TransactionSource.YEAR_END_CLOSING,
      lines
    });

    // Post the entry
    await this.journalService.postJournalEntry(entry.id);

    return entry.journalNumber;
  }

  /**
   * Calculate net income (Income Summary balance)
   */
  private async calculateNetIncome(tenantId: string, fiscalYear: number): Promise<number> {
    const incomeSummaryAccount = await this.coaService.getAccountByNumber(
      SPECIAL_ACCOUNTS.INCOME_SUMMARY
    );
    
    return incomeSummaryAccount?.currentBalance || 0;
  }

  /**
   * Transfer Income Summary to Retained Earnings
   */
  private async transferToRetainedEarnings(
    tenantId: string,
    fiscalYear: number,
    netIncome: number
  ): Promise<string | null> {
    if (netIncome === 0) {
      return null;
    }

    const lines = [];

    if (netIncome > 0) {
      // Profit: Debit Income Summary, Credit Retained Earnings
      lines.push(
        {
          accountNumber: SPECIAL_ACCOUNTS.INCOME_SUMMARY,
          debitAmount: netIncome,
          creditAmount: 0,
          description: 'Close Income Summary'
        },
        {
          accountNumber: SPECIAL_ACCOUNTS.RETAINED_EARNINGS,
          debitAmount: 0,
          creditAmount: netIncome,
          description: `Net Profit for FY ${fiscalYear}`
        }
      );
    } else {
      // Loss: Credit Income Summary, Debit Retained Earnings
      const absLoss = Math.abs(netIncome);
      lines.push(
        {
          accountNumber: SPECIAL_ACCOUNTS.INCOME_SUMMARY,
          debitAmount: 0,
          creditAmount: absLoss,
          description: 'Close Income Summary'
        },
        {
          accountNumber: SPECIAL_ACCOUNTS.RETAINED_EARNINGS,
          debitAmount: absLoss,
          creditAmount: 0,
          description: `Net Loss for FY ${fiscalYear}`
        }
      );
    }

    const entry = await this.journalService.createJournalEntry({
      tenantId,
      entryDate: new Date(fiscalYear, 11, 31),
      description: `Year-End Close: Transfer to Retained Earnings (FY ${fiscalYear})`,
      entryType: JournalEntryType.CLOSING,
      source: TransactionSource.YEAR_END_CLOSING,
      lines
    });

    // Post the entry
    await this.journalService.postJournalEntry(entry.id);

    return entry.journalNumber;
  }

  /**
   * Lock fiscal period
   */
  private async lockFiscalPeriod(tenantId: string, fiscalYear: number): Promise<void> {
    // Mark all journal entries for the year as locked
    const entries = await db.journalEntries
      .where({ tenantId, fiscalYear })
      .toArray();

    for (const entry of entries) {
      entry.isLocked = true;
      await db.journalEntries.put(entry);
    }

    // Store period lock in metadata
    await db.metadata.put({
      key: `periodLock_${tenantId}_${fiscalYear}`,
      value: {
        fiscalYear,
        lockedAt: new Date(),
        lockedBy: 'system' // TODO: Get from auth
      }
    });

    console.log(`[YearEnd] Fiscal year ${fiscalYear} locked`);
  }

  /**
   * Check if a period is locked
   */
  async isPeriodLocked(tenantId: string, fiscalYear: number): Promise<boolean> {
    const lock = await db.metadata.get(`periodLock_${tenantId}_${fiscalYear}`);
    return !!lock;
  }

  /**
   * Get closing summary
   */
  async getClosingSummary(tenantId: string, fiscalYear: number): Promise<{
    totalRevenue: number;
    totalExpenses: number;
    grossProfit: number;
    netIncome: number;
    closingEntries: any[];
  }> {
    const revenueAccounts = await this.coaService.getAccountsByCategory(AccountCategory.REVENUE);
    const expenseAccounts = await this.coaService.getAccountsByCategory(AccountCategory.EXPENSE);

    const totalRevenue = revenueAccounts.reduce((sum, acc) => sum + Math.abs(acc.currentBalance), 0);
    const totalExpenses = expenseAccounts.reduce((sum, acc) => sum + Math.abs(acc.currentBalance), 0);
    
    // Get COGS for gross profit calculation
    const cogsAccount = await this.coaService.getAccountByNumber(SPECIAL_ACCOUNTS.COGS);
    const cogs = cogsAccount ? Math.abs(cogsAccount.currentBalance) : 0;
    const grossProfit = totalRevenue - cogs;
    const netIncome = totalRevenue - totalExpenses;

    // Get closing entries
    const closingEntries = await db.journalEntries
      .where({ tenantId, fiscalYear })
      .and(entry => entry.entryType === JournalEntryType.CLOSING)
      .toArray();

    return {
      totalRevenue,
      totalExpenses,
      grossProfit,
      netIncome,
      closingEntries
    };
  }
}
