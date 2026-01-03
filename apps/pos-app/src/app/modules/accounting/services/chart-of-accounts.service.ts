import { Injectable, inject } from '@angular/core';
import { BehaviorSubject, Observable, from, map, switchMap } from 'rxjs';
import {
  ChartOfAccount,
  CreateAccountDto,
  UpdateAccountDto,
  AccountBalance,
  AccountHierarchyNode,
  STANDARD_COA_TEMPLATE
} from '../models/chart-of-accounts.model';
import { AccountCategory, BalanceType, ACCOUNT_RANGES } from '../models/account-type.enum';

/**
 * Chart of Accounts Service
 * Manages the financial account structure
 */
@Injectable({
  providedIn: 'root'
})
export class ChartOfAccountsService {
  private accountsSubject = new BehaviorSubject<ChartOfAccount[]>([]);
  public accounts$ = this.accountsSubject.asObservable();

  constructor() {
    // TODO: Initialize from IndexedDB
    this.loadAccounts();
  }

  /**
   * Load accounts from database
   */
  private async loadAccounts(): Promise<void> {
    // TODO: Load from IndexedDB
    // For now, return empty array
    this.accountsSubject.next([]);
  }

  /**
   * Initialize standard COA for a new tenant
   */
  async initializeStandardCOA(tenantId: string, userId: string): Promise<void> {
    const accounts: ChartOfAccount[] = STANDARD_COA_TEMPLATE.map(template => ({
      ...template,
      id: this.generateId(),
      tenantId,
      currentBalance: 0,
      currency: 'USD',
      isActive: true,
      isSystemAccount: template.isSystemAccount ?? false,
      allowManualEntry: template.allowManualEntry ?? true,
      requiresSubAccount: template.requiresSubAccount ?? false,
      createdAt: new Date(),
      updatedAt: new Date(),
      createdBy: userId,
      version: 1
    } as ChartOfAccount));

    // TODO: Save to IndexedDB
    this.accountsSubject.next(accounts);
  }

  /**
   * Get account by number
   */
  async getAccountByNumber(accountNumber: number): Promise<ChartOfAccount | undefined> {
    const accounts = this.accountsSubject.value;
    return accounts.find(acc => acc.accountNumber === accountNumber);
  }

  /**
   * Get all accounts for a category
   */
  async getAccountsByCategory(category: AccountCategory): Promise<ChartOfAccount[]> {
    const accounts = this.accountsSubject.value;
    return accounts.filter(acc => acc.category === category);
  }

  /**
   * Create a new account
   */
  async createAccount(dto: CreateAccountDto): Promise<ChartOfAccount> {
    // Validate account number range
    this.validateAccountNumber(dto.accountNumber, dto.category);

    // Check if account number already exists
    const existing = await this.getAccountByNumber(dto.accountNumber);
    if (existing) {
      throw new Error(`Account number ${dto.accountNumber} already exists`);
    }

    // Validate parent account if specified
    if (dto.parentAccountNumber) {
      const parent = await this.getAccountByNumber(dto.parentAccountNumber);
      if (!parent) {
        throw new Error(`Parent account ${dto.parentAccountNumber} not found`);
      }
    }

    // Determine balance type from category
    const balanceType = this.getBalanceTypeForCategory(dto.category);
    const statementType = this.getStatementTypeForCategory(dto.category);

    const account: ChartOfAccount = {
      id: this.generateId(),
      tenantId: dto.tenantId,
      accountNumber: dto.accountNumber,
      accountName: dto.accountName,
      category: dto.category,
      accountLevel: dto.accountLevel,
      balanceType,
      statementType,
      parentAccountNumber: dto.parentAccountNumber,
      description: dto.description,
      currentBalance: 0,
      currency: dto.currency || 'USD',
      isActive: true,
      isSystemAccount: false,
      allowManualEntry: dto.allowManualEntry ?? true,
      requiresSubAccount: false,
      createdAt: new Date(),
      updatedAt: new Date(),
      createdBy: 'system', // TODO: Get from auth context
      version: 1
    };

    // TODO: Save to IndexedDB
    const accounts = [...this.accountsSubject.value, account];
    this.accountsSubject.next(accounts);

    return account;
  }

  /**
   * Update an account
   */
  async updateAccount(accountNumber: number, dto: UpdateAccountDto): Promise<ChartOfAccount> {
    const account = await this.getAccountByNumber(accountNumber);
    if (!account) {
      throw new Error(`Account ${accountNumber} not found`);
    }

    // Prevent updating system accounts
    if (account.isSystemAccount) {
      throw new Error('Cannot modify system accounts');
    }

    const updated: ChartOfAccount = {
      ...account,
      accountName: dto.accountName ?? account.accountName,
      description: dto.description ?? account.description,
      isActive: dto.isActive ?? account.isActive,
      allowManualEntry: dto.allowManualEntry ?? account.allowManualEntry,
      updatedAt: new Date(),
      version: account.version + 1
    };

    // TODO: Save to IndexedDB
    const accounts = this.accountsSubject.value.map(acc =>
      acc.accountNumber === accountNumber ? updated : acc
    );
    this.accountsSubject.next(accounts);

    return updated;
  }

  /**
   * Get account hierarchy (tree structure)
   */
  async getAccountHierarchy(tenantId: string): Promise<AccountHierarchyNode[]> {
    const accounts = this.accountsSubject.value.filter(acc => acc.tenantId === tenantId);
    
    const buildTree = (parentNumber?: number, level = 0): AccountHierarchyNode[] => {
      return accounts
        .filter(acc => acc.parentAccountNumber === parentNumber)
        .sort((a, b) => a.accountNumber - b.accountNumber)
        .map(account => ({
          account,
          children: buildTree(account.accountNumber, level + 1),
          level,
          hasChildren: accounts.some(a => a.parentAccountNumber === account.accountNumber)
        }));
    };

    return buildTree();
  }

  /**
   * Get account balances for a period
   */
  async getAccountBalances(tenantId: string, period: string): Promise<AccountBalance[]> {
    // TODO: Calculate from journal entries
    const accounts = this.accountsSubject.value.filter(acc => acc.tenantId === tenantId);
    
    return accounts.map(acc => ({
      accountNumber: acc.accountNumber,
      accountName: acc.accountName,
      category: acc.category,
      debitBalance: acc.balanceType === BalanceType.DEBIT ? Math.max(0, acc.currentBalance) : 0,
      creditBalance: acc.balanceType === BalanceType.CREDIT ? Math.max(0, acc.currentBalance) : 0,
      netBalance: acc.currentBalance,
      period
    }));
  }

  /**
   * Validate account number is in correct range for category
   */
  private validateAccountNumber(accountNumber: number, category: AccountCategory): void {
    const range = this.getRangeForCategory(category);
    if (accountNumber < range.min || accountNumber > range.max) {
      throw new Error(
        `Account number ${accountNumber} is outside the valid range for ${category} (${range.min}-${range.max})`
      );
    }
  }

  /**
   * Get account number range for a category
   */
  private getRangeForCategory(category: AccountCategory): { min: number; max: number } {
    switch (category) {
      case AccountCategory.ASSET:
        return ACCOUNT_RANGES.ASSETS;
      case AccountCategory.LIABILITY:
        return ACCOUNT_RANGES.LIABILITIES;
      case AccountCategory.EQUITY:
        return ACCOUNT_RANGES.EQUITY;
      case AccountCategory.REVENUE:
        return ACCOUNT_RANGES.REVENUE;
      case AccountCategory.EXPENSE:
        return ACCOUNT_RANGES.EXPENSES;
      default:
        throw new Error(`Unknown category: ${category}`);
    }
  }

  /**
   * Get normal balance type for a category
   */
  private getBalanceTypeForCategory(category: AccountCategory): BalanceType {
    switch (category) {
      case AccountCategory.ASSET:
      case AccountCategory.EXPENSE:
        return BalanceType.DEBIT;
      case AccountCategory.LIABILITY:
      case AccountCategory.EQUITY:
      case AccountCategory.REVENUE:
        return BalanceType.CREDIT;
      default:
        throw new Error(`Unknown category: ${category}`);
    }
  }

  /**
   * Get statement type for a category
   */
  private getStatementTypeForCategory(category: AccountCategory): any {
    // Imported from enum
    const StatementType = {
      BALANCE_SHEET: 'BALANCE_SHEET',
      PROFIT_LOSS: 'PROFIT_LOSS'
    };

    switch (category) {
      case AccountCategory.ASSET:
      case AccountCategory.LIABILITY:
      case AccountCategory.EQUITY:
        return StatementType.BALANCE_SHEET;
      case AccountCategory.REVENUE:
      case AccountCategory.EXPENSE:
        return StatementType.PROFIT_LOSS;
      default:
        throw new Error(`Unknown category: ${category}`);
    }
  }

  /**
   * Generate a UUID (simple version)
   */
  private generateId(): string {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
      const r = Math.random() * 16 | 0;
      const v = c === 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  }
}
