import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { FinancialStatementsService } from '../../services/financial-statements.service';
import { CashFlowStatement } from '../../models/financial-statement.model';

/**
 * Cash Flow Statement Component
 * Displays statement of cash flows using indirect method
 */
@Component({
  selector: 'app-cash-flow-statement',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './cash-flow-statement.component.html',
  styleUrl: './cash-flow-statement.component.scss'
})
export class CashFlowStatementComponent implements OnInit {
  private financialStatementsService = new FinancialStatementsService();

  cashFlowStatement = signal<CashFlowStatement | null>(null);
  loading = signal(false);

  periodStart = '';
  periodEnd = '';

  Math = Math;

  ngOnInit() {
    const now = new Date();
    const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    
    this.periodStart = this.formatDateInput(firstDay);
    this.periodEnd = this.formatDateInput(lastDay);
  }

  async generateReport() {
    if (!this.periodStart || !this.periodEnd) {
      alert('Please select period dates');
      return;
    }

    this.loading.set(true);

    try {
      const cashFlowStatement = await this.generateCashFlowStatement();
      this.cashFlowStatement.set(cashFlowStatement);
    } catch (error) {
      console.error('Failed to generate cash flow statement:', error);
      alert('Failed to generate report. Please try again.');
    } finally {
      this.loading.set(false);
    }
  }

  private async generateCashFlowStatement(): Promise<CashFlowStatement> {
    // This is a simplified implementation
    // In production, this should be in the service layer
    
    const incomeStatement = await this.financialStatementsService.generateIncomeStatement({
      tenantId: 'tenant-123',
      periodStart: new Date(this.periodStart),
      periodEnd: new Date(this.periodEnd),
      includeZeroBalances: false
    });

    const beginningBalance = await this.financialStatementsService.generateBalanceSheet({
      tenantId: 'tenant-123',
      asOfDate: new Date(this.periodStart),
      includeZeroBalances: false
    });

    const endingBalance = await this.financialStatementsService.generateBalanceSheet({
      tenantId: 'tenant-123',
      asOfDate: new Date(this.periodEnd),
      includeZeroBalances: false
    });

    // Calculate cash change from balance sheets
    const beginningCash = beginningBalance.currentAssets.accounts
      .find(a => String(a.accountNumber).startsWith('1010'))?.amount || 0;
    const endingCash = endingBalance.currentAssets.accounts
      .find(a => String(a.accountNumber).startsWith('1010'))?.amount || 0;

    // Simplified cash flow calculation
    const netIncome = incomeStatement.netIncome;
    const depreciation = incomeStatement.operatingExpenses.items
      .find((i: any) => i.accountName.toLowerCase().includes('depreciation'))?.amount || 0;

    // Changes in working capital (simplified)
    const arChange = (endingBalance.currentAssets.accounts
      .find(a => String(a.accountNumber).startsWith('1020'))?.amount || 0) -
      (beginningBalance.currentAssets.accounts
      .find(a => String(a.accountNumber).startsWith('1020'))?.amount || 0);
    
    const inventoryChange = (endingBalance.currentAssets.accounts
      .find(a => String(a.accountNumber).startsWith('1030'))?.amount || 0) -
      (beginningBalance.currentAssets.accounts
      .find(a => String(a.accountNumber).startsWith('1030'))?.amount || 0);

    const apChange = (endingBalance.currentLiabilities.accounts
      .find(a => String(a.accountNumber).startsWith('2010'))?.amount || 0) -
      (beginningBalance.currentLiabilities.accounts
      .find(a => String(a.accountNumber).startsWith('2010'))?.amount || 0);

    return {
      periodStart: new Date(this.periodStart),
      periodEnd: new Date(this.periodEnd),
      operatingActivities: {
        netIncome,
        adjustments: [
          { description: 'Depreciation', amount: depreciation },
          { description: 'Accounts Receivable Change', amount: -arChange },
          { description: 'Inventory Change', amount: -inventoryChange },
          { description: 'Accounts Payable Change', amount: apChange }
        ],
        total: netIncome + depreciation - arChange - inventoryChange + apChange
      },
      investingActivities: {
        items: [
          { description: 'Purchase of Equipment', amount: 0 },
          { description: 'Sale of Equipment', amount: 0 }
        ],
        total: 0
      },
      financingActivities: {
        items: [
          { description: 'Loans Received', amount: 0 },
          { description: 'Loan Payments', amount: 0 },
          { description: 'Dividends Paid', amount: 0 }
        ],
        total: 0
      },
      netCashChange: netIncome + depreciation - arChange - inventoryChange + apChange,
      beginningCash,
      endingCash,
      tenantId: 'tenant-123'
    };
  }

  exportToPdf() {
    console.log('Export to PDF');
    window.print();
  }

  formatCurrency(amount: number): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'PHP',
      minimumFractionDigits: 2
    }).format(amount);
  }

  formatDate(date: Date): string {
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    }).format(new Date(date));
  }

  formatDateInput(date: Date): string {
    return date.toISOString().split('T')[0];
  }
}
