import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { FinancialStatementsService } from '../../services/financial-statements.service';
import { TrialBalance } from '../../models/financial-statement.model';

/**
 * Trial Balance Component
 * Displays trial balance with debit/credit verification
 */
@Component({
  selector: 'app-trial-balance',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './trial-balance.component.html',
  styleUrl: './trial-balance.component.scss'
})
export class TrialBalanceComponent implements OnInit {
  private financialStatementsService = new FinancialStatementsService();

  trialBalance = signal<TrialBalance | null>(null);
  loading = signal(false);

  asOfDate = '';
  includeZeroBalances = false;

  Math = Math;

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
      const trialBalance = await this.financialStatementsService.generateTrialBalance({
        tenantId: 'tenant-123',
        asOfDate: new Date(this.asOfDate),
        includeZeroBalances: this.includeZeroBalances
      });

      this.trialBalance.set(trialBalance);
    } catch (error) {
      console.error('Failed to generate trial balance:', error);
      alert('Failed to generate report. Please try again.');
    } finally {
      this.loading.set(false);
    }
  }

  getAccountTypeBadge(type: string): string {
    const badges: Record<string, string> = {
      'ASSET': 'bg-primary',
      'LIABILITY': 'bg-danger',
      'EQUITY': 'bg-success',
      'REVENUE': 'bg-info',
      'EXPENSE': 'bg-warning'
    };
    return `badge ${badges[type] || 'bg-secondary'}`;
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
