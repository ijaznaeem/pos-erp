import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { FinancialStatementsService } from '../../services/financial-statements.service';
import { BalanceSheet, ComparisonType } from '../../models/financial-statement.model';

/**
 * Balance Sheet Component
 * Displays Statement of Financial Position with ratios and visual indicators
 */
@Component({
  selector: 'app-balance-sheet',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './balance-sheet.component.html',
  styleUrl: './balance-sheet.component.scss'
})
export class BalanceSheetComponent implements OnInit {
  private financialStatementsService = new FinancialStatementsService();

  balanceSheet = signal<BalanceSheet | null>(null);
  loading = signal(false);

  asOfDate = '';
  comparisonType: 'NONE' | 'PRIOR_PERIOD' | 'PRIOR_YEAR' = 'NONE';

  Math = Math;

  hasComparison = computed(() => {
    return this.balanceSheet()?.comparison !== undefined;
  });

  workingCapital = computed(() => {
    const bs = this.balanceSheet();
    if (!bs) return 0;
    return bs.currentAssets.total - bs.currentLiabilities.total;
  });

  ngOnInit() {
    const today = new Date();
    this.asOfDate = this.formatDateInput(today);
  }

  async generateReport() {
    if (!this.asOfDate) {
      alert('Please select as of date');
      return;
    }

    this.loading.set(true);

    try {
      const balanceSheet = await this.financialStatementsService.generateBalanceSheet({
        tenantId: 'tenant-123',
        asOfDate: new Date(this.asOfDate),
        comparison: this.comparisonType as ComparisonType,
        includeZeroBalances: false
      });

      this.balanceSheet.set(balanceSheet);
    } catch (error) {
      console.error('Failed to generate balance sheet:', error);
      alert('Failed to generate report. Please try again.');
    } finally {
      this.loading.set(false);
    }
  }

  getComparisonSection(section: string): number {
    const comparison = this.balanceSheet()?.comparison;
    if (!comparison) return 0;

    switch (section) {
      case 'currentAssets':
        return comparison.currentAssets.total;
      case 'fixedAssets':
        return comparison.fixedAssets.total;
      case 'currentLiabilities':
        return comparison.currentLiabilities.total;
      case 'longTermLiabilities':
        return comparison.longTermLiabilities.total;
      default:
        return 0;
    }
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

  formatDateInput(date: Date): string {
    return date.toISOString().split('T')[0];
  }
}
