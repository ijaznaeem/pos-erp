import { Injectable, inject } from '@angular/core';
import {
  JournalEntry,
  JournalEntryLine,
  JournalEntryStatus,
  CreateJournalEntryDto,
  JournalEntryValidation,
  PostingResult,
  TrialBalance,
  TrialBalanceEntry
} from '../models/journal-entry.model';
import { ChartOfAccountsService } from './chart-of-accounts.service';
import { AccountLevel, BalanceType } from '../models/account-type.enum';

/**
 * Journal Entry Service
 * Implements the Double-Entry Bookkeeping Engine
 */
@Injectable({
  providedIn: 'root'
})
export class JournalEntryService {
  private coaService = inject(ChartOfAccountsService);

  /**
   * Create a new journal entry
   */
  async createJournalEntry(dto: CreateJournalEntryDto): Promise<JournalEntry> {
    // Generate journal number
    const journalNumber = await this.generateJournalNumber(dto.tenantId);

    // Calculate fiscal period
    const fiscalPeriod = this.getFiscalPeriod(dto.entryDate);
    const fiscalYear = dto.entryDate.getFullYear();

    // Create lines
    const lines = await this.createLines(dto);

    // Calculate totals
    const totalDebits = lines.reduce((sum, line) => sum + line.debitAmount, 0);
    const totalCredits = lines.reduce((sum, line) => sum + line.creditAmount, 0);
    const isBalanced = Math.abs(totalDebits - totalCredits) < 0.01; // Allow for rounding

    const journalEntry: JournalEntry = {
      id: this.generateId(),
      tenantId: dto.tenantId,
      journalNumber,
      entryDate: dto.entryDate,
      postingDate: dto.postingDate || dto.entryDate,
      fiscalPeriod,
      fiscalYear,
      entryType: dto.entryType,
      source: dto.source,
      description: dto.description,
      reference: dto.reference,
      lines,
      totalDebits,
      totalCredits,
      isBalanced,
      status: JournalEntryStatus.DRAFT,
      createdAt: new Date(),
      createdBy: 'system', // TODO: Get from auth context
      lastModifiedAt: new Date(),
      lastModifiedBy: 'system',
      version: 1,
      syncStatus: 'pending',
      isLocked: false
    };

    // TODO: Save to IndexedDB
    // TODO: Add to sync queue if offline

    return journalEntry;
  }

  /**
   * Validate a journal entry before posting
   */
  async validateJournalEntry(entry: JournalEntry): Promise<JournalEntryValidation> {
    const errors: string[] = [];
    const warnings: string[] = [];

    // Check if balanced
    const hasBalancedDebitsCredits = entry.isBalanced;
    if (!hasBalancedDebitsCredits) {
      errors.push(`Debits (${entry.totalDebits}) do not equal Credits (${entry.totalCredits})`);
    }

    // Check minimum lines
    const hasMinimumLines = entry.lines.length >= 2;
    if (!hasMinimumLines) {
      errors.push('Journal entry must have at least 2 lines');
    }

    // Validate accounts exist and can be posted to
    let hasValidAccounts = true;
    for (const line of entry.lines) {
      const account = await this.coaService.getAccountByNumber(line.accountNumber);
      
      if (!account) {
        errors.push(`Account ${line.accountNumber} does not exist`);
        hasValidAccounts = false;
        continue;
      }

      if (!account.isActive) {
        errors.push(`Account ${line.accountNumber} (${account.accountName}) is inactive`);
        hasValidAccounts = false;
      }

      if (account.accountLevel === AccountLevel.HEADER) {
        errors.push(`Account ${line.accountNumber} (${account.accountName}) is a header account and cannot be posted to`);
        hasValidAccounts = false;
      }

      if (!account.allowManualEntry && entry.entryType === 'MANUAL') {
        warnings.push(`Account ${line.accountNumber} (${account.accountName}) does not normally allow manual entries`);
      }
    }

    // Check if period is valid (not in the future)
    const hasValidPeriod = entry.entryDate <= new Date();
    if (!hasValidPeriod) {
      errors.push('Entry date cannot be in the future');
    }

    // Check if period is locked
    const isPeriodLocked = entry.isLocked;
    if (isPeriodLocked) {
      errors.push(`Period ${entry.fiscalPeriod} is locked`);
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
      hasBalancedDebitsCredits,
      hasValidAccounts,
      hasValidPeriod,
      isPeriodLocked,
      hasMinimumLines
    };
  }

  /**
   * Post a journal entry to the ledger
   */
  async postJournalEntry(journalEntryId: string): Promise<PostingResult> {
    // TODO: Load from IndexedDB
    const loadedEntry: JournalEntry | null = null; // TODO: Implement load
    
    if (!loadedEntry) {
      return {
        success: false,
        journalEntryId,
        journalNumber: '',
        affectedAccounts: [],
        errors: ['Journal entry not found'],
        postedAt: new Date()
      };
    }

    // Type assertion after null check
    const entry: JournalEntry = loadedEntry;

    // Validate before posting
    const validation = await this.validateJournalEntry(entry);
    if (!validation.isValid) {
      return {
        success: false,
        journalEntryId,
        journalNumber: entry.journalNumber,
        affectedAccounts: [],
        errors: validation.errors,
        postedAt: new Date()
      };
    }

    // Update account balances
    const affectedAccounts: number[] = [];
    for (const line of entry.lines) {
      const account = await this.coaService.getAccountByNumber(line.accountNumber);
      if (account) {
        // Update balance based on normal balance type
        const impact = this.calculateBalanceImpact(
          account.balanceType,
          line.debitAmount,
          line.creditAmount
        );
        
        account.currentBalance += impact;
        affectedAccounts.push(account.accountNumber);
        
        // TODO: Update in IndexedDB
      }
    }

    // Update journal entry status
    entry.status = JournalEntryStatus.POSTED;
    entry.postedAt = new Date();
    entry.postedBy = 'system'; // TODO: Get from auth context
    entry.lastModifiedAt = new Date();

    // TODO: Save to IndexedDB
    // TODO: Add to sync queue

    return {
      success: true,
      journalEntryId: entry.id,
      journalNumber: entry.journalNumber,
      affectedAccounts,
      postedAt: entry.postedAt
    };
  }

  /**
   * Calculate impact on account balance
   * 
   * For Debit-normal accounts (Assets, Expenses):
   *   Debit increases, Credit decreases
   * 
   * For Credit-normal accounts (Liabilities, Equity, Revenue):
   *   Credit increases, Debit decreases
   */
  private calculateBalanceImpact(
    normalBalance: BalanceType,
    debitAmount: number,
    creditAmount: number
  ): number {
    if (normalBalance === BalanceType.DEBIT) {
      return debitAmount - creditAmount;
    } else {
      return creditAmount - debitAmount;
    }
  }

  /**
   * Generate trial balance
   */
  async generateTrialBalance(tenantId: string, asOfDate: Date): Promise<TrialBalance> {
    const fiscalPeriod = this.getFiscalPeriod(asOfDate);
    
    // Get all account balances
    const accountBalances = await this.coaService.getAccountBalances(tenantId, fiscalPeriod);
    
    // Build trial balance entries
    const entries: TrialBalanceEntry[] = accountBalances.map(balance => ({
      accountNumber: balance.accountNumber,
      accountName: balance.accountName,
      category: balance.category,
      openingBalance: 0, // TODO: Get from previous period
      periodDebits: balance.debitBalance,
      periodCredits: balance.creditBalance,
      closingBalance: balance.netBalance
    }));

    // Calculate totals
    const totalDebits = entries.reduce((sum, e) => sum + e.periodDebits, 0);
    const totalCredits = entries.reduce((sum, e) => sum + e.periodCredits, 0);
    const isBalanced = Math.abs(totalDebits - totalCredits) < 0.01;

    return {
      tenantId,
      asOfDate,
      fiscalPeriod,
      entries,
      totalDebits,
      totalCredits,
      isBalanced,
      generatedAt: new Date()
    };
  }

  /**
   * Create journal entry lines with validation
   */
  private async createLines(dto: CreateJournalEntryDto): Promise<JournalEntryLine[]> {
    const journalEntryId = this.generateId();
    
    return dto.lines.map((lineDto, index) => {
      // Validate that either debit or credit is specified (not both)
      if (lineDto.debitAmount > 0 && lineDto.creditAmount > 0) {
        throw new Error('A line cannot have both debit and credit amounts');
      }

      if (lineDto.debitAmount === 0 && lineDto.creditAmount === 0) {
        throw new Error('A line must have either a debit or credit amount');
      }

      return {
        id: this.generateId(),
        journalEntryId,
        lineNumber: index + 1,
        accountNumber: lineDto.accountNumber,
        accountName: '', // TODO: Fetch from COA
        description: lineDto.description,
        debitAmount: lineDto.debitAmount,
        creditAmount: lineDto.creditAmount,
        currency: lineDto.currency || 'USD',
        baseAmount: lineDto.debitAmount + lineDto.creditAmount,
        referenceType: lineDto.referenceType,
        referenceId: lineDto.referenceId
      };
    });
  }

  /**
   * Generate journal number (e.g., JE-2026-001)
   */
  private async generateJournalNumber(tenantId: string): Promise<string> {
    const year = new Date().getFullYear();
    // TODO: Get next sequence number from database
    const sequence = 1;
    return `JE-${year}-${sequence.toString().padStart(3, '0')}`;
  }

  /**
   * Get fiscal period from date (e.g., "2026-01")
   */
  private getFiscalPeriod(date: Date): string {
    const year = date.getFullYear();
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    return `${year}-${month}`;
  }

  /**
   * Generate UUID
   */
  private generateId(): string {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
      const r = Math.random() * 16 | 0;
      const v = c === 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  }
}
