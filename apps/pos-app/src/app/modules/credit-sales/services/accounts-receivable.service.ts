import { Injectable } from '@angular/core';
import {
  Invoice,
  InvoiceStatus,
  CreateInvoiceDto,
  CreditCheckResult,
  AgingReport,
  AgingReportEntry,
  Customer
} from '../models/credit-sales.model';
import { db } from '../../../shared/database/erp-database';
import { JournalEntryService } from '../../accounting/services/journal-entry.service';
import { InventoryValuationService } from '../../inventory/services/inventory-valuation.service';
import { JournalEntryType, TransactionSource } from '../../accounting/models/journal-entry.model';
import { ValuationMethod } from '../../inventory/models/inventory.model';

/**
 * Accounts Receivable Service
 * Manages credit sales, invoicing, and AR tracking
 */
@Injectable({
  providedIn: 'root'
})
export class AccountsReceivableService {
  constructor(
    private journalService: JournalEntryService,
    private inventoryService: InventoryValuationService
  ) {}

  /**
   * Create a sales invoice
   */
  async createInvoice(dto: CreateInvoiceDto): Promise<Invoice> {
    // Get customer
    const customer = await db.customers.get(dto.customerId);
    if (!customer) {
      throw new Error('Customer not found');
    }

    // Perform credit check
    const subtotal = dto.lines.reduce((sum, line) => sum + (line.quantity * line.unitPrice), 0);
    const creditCheck = await this.performCreditCheck(dto.customerId, subtotal);
    
    if (!creditCheck.approved) {
      throw new Error(`Credit check failed: ${creditCheck.reasons.join(', ')}`);
    }

    // Generate invoice number
    const invoiceNumber = await this.generateInvoiceNumber(dto.tenantId);

    // Calculate line amounts
    const lines = dto.lines.map((lineDto, index) => {
      const lineTotal = lineDto.quantity * lineDto.unitPrice;
      const discountAmount = lineTotal * (lineDto.discountPercent || 0) / 100;
      const taxableAmount = lineTotal - discountAmount;
      const taxAmount = taxableAmount * (lineDto.taxPercent || 0) / 100;
      const netAmount = taxableAmount + taxAmount;

      return {
        id: this.generateId(),
        invoiceId: '', // Will be set later
        lineNumber: index + 1,
        productId: lineDto.productId,
        productSku: '', // TODO: Fetch from product
        productName: '',
        description: lineDto.description,
        quantity: lineDto.quantity,
        unitPrice: lineDto.unitPrice,
        lineTotal,
        discountPercent: lineDto.discountPercent || 0,
        discountAmount,
        taxPercent: lineDto.taxPercent || 0,
        taxAmount,
        netAmount,
        revenueAccountNumber: 4100, // TODO: Get from product
        warehouseId: lineDto.warehouseId
      };
    });

    // Calculate totals
    const subtotalAmount = lines.reduce((sum, line) => sum + line.lineTotal, 0);
    const totalDiscount = lines.reduce((sum, line) => sum + line.discountAmount, 0);
    const totalTax = lines.reduce((sum, line) => sum + line.taxAmount, 0);
    const totalAmount = lines.reduce((sum, line) => sum + line.netAmount, 0);

    // Calculate due date
    const invoiceDate = dto.invoiceDate || new Date();
    const dueDate = dto.dueDate || this.calculateDueDate(invoiceDate, customer.paymentTerm);

    // Create invoice
    const invoice: Invoice = {
      id: this.generateId(),
      tenantId: dto.tenantId,
      invoiceNumber,
      invoiceDate,
      dueDate,
      customerId: dto.customerId,
      customerName: customer.customerName,
      customerNumber: customer.customerNumber,
      paymentTerm: customer.paymentTerm,
      lines,
      subtotal: subtotalAmount,
      taxAmount: totalTax,
      discountAmount: totalDiscount,
      totalAmount,
      paidAmount: 0,
      balanceAmount: totalAmount,
      status: InvoiceStatus.PENDING,
      isPosted: false,
      notes: dto.notes,
      createdAt: new Date(),
      createdBy: 'system', // TODO: Get from auth
      lastModifiedAt: new Date(),
      version: 1,
      syncStatus: 'pending'
    };

    // Update line invoice IDs
    lines.forEach(line => line.invoiceId = invoice.id);

    // Save invoice
    await db.invoices.add(invoice);

    // Post accounting entries
    await this.postInvoiceJournalEntries(invoice, customer);

    // Update customer balance
    await this.updateCustomerBalance(dto.customerId, totalAmount);

    return invoice;
  }

  /**
   * Post invoice journal entries
   * Creates entries for revenue and COGS
   */
  private async postInvoiceJournalEntries(invoice: Invoice, customer: Customer): Promise<void> {
    // Revenue entry
    await this.journalService.createJournalEntry({
      tenantId: invoice.tenantId,
      entryDate: invoice.invoiceDate,
      description: `Invoice ${invoice.invoiceNumber} - ${customer.customerName}`,
      entryType: JournalEntryType.AUTOMATIC,
      source: TransactionSource.SALES_INVOICE,
      reference: invoice.invoiceNumber,
      lines: [
        {
          accountNumber: customer.arAccountNumber, // Accounts Receivable
          debitAmount: invoice.totalAmount,
          creditAmount: 0,
          description: 'Accounts Receivable',
          referenceType: 'INVOICE',
          referenceId: invoice.id
        },
        {
          accountNumber: 4100, // Sales Revenue
          debitAmount: 0,
          creditAmount: invoice.subtotal,
          description: 'Sales Revenue'
        },
        {
          accountNumber: 2300, // Sales Tax Payable (if applicable)
          debitAmount: 0,
          creditAmount: invoice.taxAmount,
          description: 'Sales Tax Payable'
        }
      ]
    });

    // COGS entries for each line
    for (const line of invoice.lines) {
      if (!line.warehouseId) continue;

      // Calculate COGS
      const cogs = await this.inventoryService.calculateCOGS(
        invoice.tenantId,
        line.productId,
        line.warehouseId,
        line.quantity,
        ValuationMethod.FIFO // TODO: Get from tenant settings
      );

      // Post COGS journal entry
      await this.inventoryService.postCOGSJournalEntry(invoice.tenantId, cogs);

      // Record stock movement
      await this.inventoryService.recordStockMovement({
        tenantId: invoice.tenantId,
        productId: line.productId,
        warehouseId: line.warehouseId,
        movementType: 'SALE' as any,
        quantity: -line.quantity, // Negative for outbound
        referenceType: 'INVOICE',
        referenceId: invoice.id
      });
    }
  }

  /**
   * Perform credit check
   */
  async performCreditCheck(customerId: string, requestedAmount: number): Promise<CreditCheckResult> {
    const customer = await db.customers.get(customerId);
    if (!customer) {
      return {
        approved: false,
        customerId,
        requestedAmount,
        currentBalance: 0,
        creditLimit: 0,
        availableCredit: 0,
        newBalance: 0,
        newAvailableCredit: 0,
        reasons: ['Customer not found'],
        warnings: [],
        canOverride: false,
        requiresApproval: false
      };
    }

    const newBalance = customer.currentBalance + requestedAmount;
    const newAvailableCredit = customer.creditLimit - newBalance;

    const reasons: string[] = [];
    const warnings: string[] = [];

    // Check if credit blocked
    if (customer.isCreditBlocked) {
      reasons.push('Customer credit is blocked');
    }

    // Check credit limit
    if (newBalance > customer.creditLimit) {
      reasons.push(`Exceeds credit limit by ${(newBalance - customer.creditLimit).toFixed(2)}`);
    }

    // Check for overdue invoices
    const overdueInvoices = await db.invoices
      .where({ tenantId: customer.tenantId, customerId: customer.id })
      .and(inv => inv.status === InvoiceStatus.OVERDUE)
      .count();

    if (overdueInvoices > 0) {
      warnings.push(`Customer has ${overdueInvoices} overdue invoice(s)`);
    }

    // Warning if close to credit limit
    if (newAvailableCredit < customer.creditLimit * 0.1 && newAvailableCredit >= 0) {
      warnings.push('Credit limit usage above 90%');
    }

    return {
      approved: reasons.length === 0,
      customerId,
      requestedAmount,
      currentBalance: customer.currentBalance,
      creditLimit: customer.creditLimit,
      availableCredit: customer.availableCredit,
      newBalance,
      newAvailableCredit,
      reasons,
      warnings,
      canOverride: reasons.length === 1 && reasons[0].includes('credit limit'),
      requiresApproval: warnings.length > 0
    };
  }

  /**
   * Generate aging report
   */
  async generateAgingReport(tenantId: string, asOfDate: Date): Promise<AgingReport> {
    const customers = await db.customers.where({ tenantId }).toArray();
    const entries: AgingReportEntry[] = [];

    for (const customer of customers) {
      const invoices = await db.invoices
        .where({ tenantId, customerId: customer.id })
        .and(inv => inv.balanceAmount > 0)
        .toArray();

      let current = 0;
      let days31to60 = 0;
      let days61to90 = 0;
      let over90Days = 0;
      let oldestDate: Date | undefined;

      for (const invoice of invoices) {
        const daysOld = Math.floor((asOfDate.getTime() - invoice.dueDate.getTime()) / (1000 * 60 * 60 * 24));
        
        if (!oldestDate || invoice.dueDate < oldestDate) {
          oldestDate = invoice.dueDate;
        }

        if (daysOld <= 30) {
          current += invoice.balanceAmount;
        } else if (daysOld <= 60) {
          days31to60 += invoice.balanceAmount;
        } else if (daysOld <= 90) {
          days61to90 += invoice.balanceAmount;
        } else {
          over90Days += invoice.balanceAmount;
        }
      }

      if (current + days31to60 + days61to90 + over90Days > 0) {
        entries.push({
          customerId: customer.id,
          customerName: customer.customerName,
          customerNumber: customer.customerNumber,
          current,
          days31to60,
          days61to90,
          over90Days,
          totalOutstanding: current + days31to60 + days61to90 + over90Days,
          creditLimit: customer.creditLimit,
          availableCredit: customer.availableCredit,
          oldestInvoiceDate: oldestDate,
          oldestInvoiceDays: oldestDate ? Math.floor((asOfDate.getTime() - oldestDate.getTime()) / (1000 * 60 * 60 * 24)) : undefined
        });
      }
    }

    return {
      tenantId,
      asOfDate,
      entries,
      totalCurrent: entries.reduce((sum, e) => sum + e.current, 0),
      totalDays31to60: entries.reduce((sum, e) => sum + e.days31to60, 0),
      totalDays61to90: entries.reduce((sum, e) => sum + e.days61to90, 0),
      totalOver90Days: entries.reduce((sum, e) => sum + e.over90Days, 0),
      grandTotal: entries.reduce((sum, e) => sum + e.totalOutstanding, 0),
      generatedAt: new Date()
    };
  }

  /**
   * Update customer balance
   */
  private async updateCustomerBalance(customerId: string, amount: number): Promise<void> {
    const customer = await db.customers.get(customerId);
    if (customer) {
      customer.currentBalance += amount;
      customer.availableCredit = customer.creditLimit - customer.currentBalance;
      customer.lastSaleDate = new Date();
      customer.totalSalesAmount += amount;
      await db.customers.put(customer);
    }
  }

  /**
   * Calculate due date based on payment terms
   */
  private calculateDueDate(invoiceDate: Date, paymentTerm: string): Date {
    const dueDate = new Date(invoiceDate);
    
    switch (paymentTerm) {
      case 'IMMEDIATE':
        return dueDate;
      case 'NET_15':
        dueDate.setDate(dueDate.getDate() + 15);
        break;
      case 'NET_30':
        dueDate.setDate(dueDate.getDate() + 30);
        break;
      case 'NET_60':
        dueDate.setDate(dueDate.getDate() + 60);
        break;
      case 'NET_90':
        dueDate.setDate(dueDate.getDate() + 90);
        break;
    }
    
    return dueDate;
  }

  private async generateInvoiceNumber(tenantId: string): Promise<string> {
    const year = new Date().getFullYear();
    // TODO: Get next sequence from database
    const sequence = 1;
    return `INV-${year}-${sequence.toString().padStart(4, '0')}`;
  }

  private generateId(): string {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
      const r = Math.random() * 16 | 0;
      const v = c === 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  }
}
