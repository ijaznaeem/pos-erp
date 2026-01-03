import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, FormArray, Validators } from '@angular/forms';
import { JournalEntryService } from '../services/journal-entry.service';
import { ChartOfAccountsService } from '../services/chart-of-accounts.service';
import { CreateJournalEntryDto } from '../models/journal-entry.model';
import { ChartOfAccount } from '../models/chart-of-accounts.model';

/**
 * Journal Entry Form Component
 * Create manual journal entries with debit/credit validation
 */
@Component({
  selector: 'app-journal-entry-form',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  template: `
    <div class="journal-entry-form-container">
      <div class="header">
        <h3>Create Journal Entry</h3>
        <button class="btn btn-outline-secondary" (click)="cancel()">
          <i class="bi bi-x-circle"></i> Cancel
        </button>
      </div>

      @if (validationError()) {
        <div class="alert alert-danger">
          <i class="bi bi-exclamation-triangle"></i>
          {{ validationError() }}
        </div>
      }

      @if (balanceWarning()) {
        <div class="alert alert-warning">
          <i class="bi bi-exclamation-circle"></i>
          {{ balanceWarning() }}
        </div>
      }

      <form [formGroup]="journalForm" (ngSubmit)="onSubmit()">
        <!-- Header Section -->
        <div class="card mb-3">
          <div class="card-header">
            <h5>Entry Details</h5>
          </div>
          <div class="card-body">
            <div class="row">
              <div class="col-md-4">
                <label class="form-label" for="entryDate">Entry Date *</label>
                <input type="date" id="entryDate" class="form-control" formControlName="entryDate">
              </div>
              <div class="col-md-4">
                <label class="form-label" for="referenceNumber">Reference Number</label>
                <input type="text" id="referenceNumber" class="form-control" formControlName="referenceNumber" 
                       placeholder="e.g., CHK-1234">
              </div>
              <div class="col-md-4">
                <label class="form-label" for="entryType">Entry Type</label>
                <select id="entryType" class="form-select" formControlName="entryType">
                  <option value="MANUAL">Manual Entry</option>
                  <option value="ADJUSTMENT">Adjustment</option>
                  <option value="ACCRUAL">Accrual</option>
                  <option value="REVERSAL">Reversal</option>
                  <option value="CLOSING">Year-End Closing</option>
                </select>
              </div>
            </div>
            <div class="row mt-3">
              <div class="col-md-12">
                <label class="form-label" for="description">Description *</label>
                <textarea id="description" class="form-control" formControlName="description" 
                          rows="2" placeholder="Enter journal entry description"></textarea>
              </div>
            </div>
          </div>
        </div>

        <!-- Lines Section -->
        <div class="card mb-3">
          <div class="card-header d-flex justify-content-between align-items-center">
            <h5>Journal Entry Lines</h5>
            <div class="balance-indicator" [class.balanced]="isBalanced()" [class.unbalanced]="!isBalanced()">
              <strong>Difference:</strong> 
              <span class="amount">{{ formatCurrency(balanceDifference()) }}</span>
              @if (isBalanced()) {
                <i class="bi bi-check-circle-fill text-success ms-2"></i>
              } @else {
                <i class="bi bi-x-circle-fill text-danger ms-2"></i>
              }
            </div>
          </div>
          <div class="card-body">
            <div class="table-responsive">
              <table class="table">
                <thead>
                  <tr>
                    <th style="width: 25%">Account *</th>
                    <th style="width: 30%">Description</th>
                    <th style="width: 18%">Debit</th>
                    <th style="width: 18%">Credit</th>
                    <th style="width: 9%"></th>
                  </tr>
                </thead>
                <tbody formArrayName="lines">
                  @for (line of lines.controls; track $index; let i = $index) {
                    <tr [formGroupName]="i" [class.has-error]="lineHasError(i)">
                      <td>
                        <select class="form-select form-select-sm" formControlName="accountId">
                          <option value="">Select Account...</option>
                          @for (account of activeAccounts(); track account.id) {
                            <option [value]="account.id">
                              {{ account.accountNumber }} - {{ account.accountName }}
                            </option>
                          }
                        </select>
                        @if (getAccountBalance(i); as balance) {
                          <small class="text-muted">Balance: {{ formatCurrency(balance) }}</small>
                        }
                      </td>
                      <td>
                        <input type="text" class="form-control form-control-sm" 
                               formControlName="description" 
                               placeholder="Line description">
                      </td>
                      <td>
                        <input type="number" class="form-control form-control-sm" 
                               formControlName="debitAmount" min="0" step="0.01"
                               (input)="onAmountChange(i, 'debit')"
                               placeholder="0.00">
                      </td>
                      <td>
                        <input type="number" class="form-control form-control-sm" 
                               formControlName="creditAmount" min="0" step="0.01"
                               (input)="onAmountChange(i, 'credit')"
                               placeholder="0.00">
                      </td>
                      <td class="text-center">
                        <button type="button" class="btn btn-sm btn-link text-danger" 
                                (click)="removeLine(i)" [disabled]="lines.length <= 2">
                          <i class="bi bi-trash"></i>
                        </button>
                      </td>
                    </tr>
                  }
                </tbody>
                <tfoot>
                  <tr class="totals-row">
                    <td colspan="2" class="text-end"><strong>TOTALS:</strong></td>
                    <td>
                      <strong class="text-success">{{ formatCurrency(totalDebits()) }}</strong>
                    </td>
                    <td>
                      <strong class="text-danger">{{ formatCurrency(totalCredits()) }}</strong>
                    </td>
                    <td></td>
                  </tr>
                </tfoot>
              </table>
            </div>
            <button type="button" class="btn btn-sm btn-outline-primary" (click)="addLine()">
              <i class="bi bi-plus-circle"></i> Add Line
            </button>
          </div>
        </div>

        <!-- Validation Summary -->
        <div class="card mb-3 bg-light">
          <div class="card-body">
            <h6 class="mb-3">Entry Validation</h6>
            <div class="validation-checks">
              <div class="check-item" [class.valid]="hasMinimumLines()" [class.invalid]="!hasMinimumLines()">
                <i class="bi" [class.bi-check-circle]="hasMinimumLines()" 
                   [class.bi-x-circle]="!hasMinimumLines()"></i>
                Minimum 2 lines required
              </div>
              <div class="check-item" [class.valid]="isBalanced()" [class.invalid]="!isBalanced()">
                <i class="bi" [class.bi-check-circle]="isBalanced()" 
                   [class.bi-x-circle]="!isBalanced()"></i>
                Debits equal Credits
              </div>
              <div class="check-item" [class.valid]="allLinesHaveAccount()" [class.invalid]="!allLinesHaveAccount()">
                <i class="bi" [class.bi-check-circle]="allLinesHaveAccount()" 
                   [class.bi-x-circle]="!allLinesHaveAccount()"></i>
                All lines have account selected
              </div>
              <div class="check-item" [class.valid]="allLinesHaveAmount()" [class.invalid]="!allLinesHaveAmount()">
                <i class="bi" [class.bi-check-circle]="allLinesHaveAmount()" 
                   [class.bi-x-circle]="!allLinesHaveAmount()"></i>
                All lines have debit or credit amount
              </div>
            </div>
          </div>
        </div>

        <!-- Actions -->
        <div class="d-flex justify-content-end gap-2">
          <button type="button" class="btn btn-outline-secondary" (click)="cancel()">
            Cancel
          </button>
          <button type="submit" class="btn btn-primary" 
                  [disabled]="!canSubmit() || submitting()">
            @if (submitting()) {
              <span class="spinner-border spinner-border-sm me-2"></span>
            }
            Create Entry
          </button>
        </div>
      </form>
    </div>
  `,
  styles: [`
    .journal-entry-form-container {
      padding: 1.5rem;
      background: white;
      border-radius: 8px;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
    }

    .header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 1.5rem;
      padding-bottom: 1rem;
      border-bottom: 2px solid #e9ecef;
    }

    .header h3 {
      margin: 0;
      font-size: 1.75rem;
      font-weight: 600;
    }

    .card-header h5 {
      margin: 0;
      font-size: 1.1rem;
      font-weight: 600;
    }

    .balance-indicator {
      padding: 0.5rem 1rem;
      border-radius: 6px;
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }

    .balance-indicator.balanced {
      background-color: #d1e7dd;
      border: 1px solid #a3cfbb;
    }

    .balance-indicator.unbalanced {
      background-color: #f8d7da;
      border: 1px solid #f1aeb5;
    }

    .balance-indicator .amount {
      font-size: 1.1rem;
      font-weight: 700;
    }

    .table td, .table th {
      vertical-align: middle;
    }

    .table tbody tr.has-error {
      background-color: #fff3cd;
    }

    .totals-row {
      background-color: #f8f9fa;
      font-size: 1.05rem;
      border-top: 2px solid #dee2e6;
    }

    .validation-checks {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
    }

    .check-item {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      padding: 0.5rem;
      border-radius: 4px;
    }

    .check-item.valid {
      color: #198754;
    }

    .check-item.invalid {
      color: #dc3545;
    }

    .check-item i {
      font-size: 1.2rem;
    }
  `]
})
export class JournalEntryFormComponent implements OnInit {
  private fb = inject(FormBuilder);
  private journalService = inject(JournalEntryService);
  private coaService = inject(ChartOfAccountsService);

  // Signals
  activeAccounts = signal<ChartOfAccount[]>([]);
  validationError = signal<string | null>(null);
  balanceWarning = signal<string | null>(null);
  submitting = signal(false);
  totalDebits = signal(0);
  totalCredits = signal(0);

  journalForm!: FormGroup;

  balanceDifference = (): number => {
    return Math.abs(this.totalDebits() - this.totalCredits());
  };

  isBalanced = (): boolean => {
    return this.balanceDifference() < 0.01; // Allow for rounding errors
  };

  async ngOnInit() {
    this.initForm();
    await this.loadAccounts();
  }

  initForm() {
    this.journalForm = this.fb.group({
      entryDate: [this.formatDateInput(new Date()), Validators.required],
      referenceNumber: [''],
      entryType: ['MANUAL', Validators.required],
      description: ['', Validators.required],
      lines: this.fb.array([])
    });

    // Add initial two lines (debit and credit)
    this.addLine();
    this.addLine();
  }

  get lines(): FormArray {
    return this.journalForm.get('lines') as FormArray;
  }

  addLine() {
    const line = this.fb.group({
      accountId: ['', Validators.required],
      description: [''],
      debitAmount: [0],
      creditAmount: [0]
    });

    this.lines.push(line);
  }

  removeLine(index: number) {
    if (this.lines.length <= 2) {
      this.balanceWarning.set('Journal entry must have at least 2 lines');
      return;
    }
    this.lines.removeAt(index);
    this.calculateTotals();
  }

  onAmountChange(index: number, type: 'debit' | 'credit') {
    const line = this.lines.at(index);
    
    if (type === 'debit') {
      const debit = line.get('debitAmount')?.value || 0;
      if (debit > 0) {
        line.patchValue({ creditAmount: 0 }, { emitEvent: false });
      }
    } else {
      const credit = line.get('creditAmount')?.value || 0;
      if (credit > 0) {
        line.patchValue({ debitAmount: 0 }, { emitEvent: false });
      }
    }

    this.calculateTotals();
  }

  calculateTotals() {
    let debits = 0;
    let credits = 0;

    for (let i = 0; i < this.lines.length; i++) {
      const line = this.lines.at(i).value;
      debits += parseFloat(line.debitAmount) || 0;
      credits += parseFloat(line.creditAmount) || 0;
    }

    this.totalDebits.set(debits);
    this.totalCredits.set(credits);

    if (!this.isBalanced() && debits > 0 && credits > 0) {
      this.balanceWarning.set(
        `Entry is out of balance by ${this.formatCurrency(this.balanceDifference())}`
      );
    } else {
      this.balanceWarning.set(null);
    }
  }

  lineHasError(index: number): boolean {
    const line = this.lines.at(index).value;
    return !line.accountId || (line.debitAmount === 0 && line.creditAmount === 0);
  }

  getAccountBalance(index: number): number | null {
    const accountId = this.lines.at(index).get('accountId')?.value;
    if (!accountId) return null;
    
    const account = this.activeAccounts().find(a => a.id === accountId);
    return account?.currentBalance || 0;
  }

  hasMinimumLines(): boolean {
    return this.lines.length >= 2;
  }

  allLinesHaveAccount(): boolean {
    return this.lines.controls.every(line => line.get('accountId')?.value);
  }

  allLinesHaveAmount(): boolean {
    return this.lines.controls.every(line => {
      const debit = line.get('debitAmount')?.value || 0;
      const credit = line.get('creditAmount')?.value || 0;
      return debit > 0 || credit > 0;
    });
  }

  canSubmit(): boolean {
    return this.journalForm.valid && 
           this.isBalanced() && 
           this.hasMinimumLines() &&
           this.allLinesHaveAccount() &&
           this.allLinesHaveAmount();
  }

  async loadAccounts() {
    const tenantId = 'tenant-123'; // TODO: Get from auth
    const accounts = await this.coaService.getActiveAccounts(tenantId);
    this.activeAccounts.set(accounts.filter((a: ChartOfAccount) => a.accountLevel === 'ACCOUNT'));
  }

  async onSubmit() {
    if (!this.canSubmit()) {
      this.validationError.set('Please fix all validation errors before submitting');
      return;
    }

    try {
      this.submitting.set(true);
      this.validationError.set(null);

      const formValue = this.journalForm.value;
      
      const lines: any[] = formValue.lines.map((line: any) => ({
        accountNumber: parseInt(line.accountId),
        description: line.description || formValue.description,
        debitAmount: parseFloat(line.debitAmount) || 0,
        creditAmount: parseFloat(line.creditAmount) || 0
      }));

      const dto: CreateJournalEntryDto = {
        tenantId: 'tenant-123', // TODO: Get from auth
        entryDate: new Date(formValue.entryDate),
        description: formValue.description,
        reference: formValue.referenceNumber || undefined,
        entryType: formValue.entryType,
        source: 'MANUAL_ENTRY' as any,
        lines: lines as any
      };

      const entry = await this.journalService.createJournalEntry(dto);
      await this.journalService.postJournalEntry(entry.id);
      
      alert(`Journal entry ${entry.entryNumber} created and posted successfully!`);
      this.journalForm.reset();
      this.initForm();
    } catch (error) {
      console.error('Failed to create journal entry:', error);
      this.validationError.set('Failed to create journal entry: ' + (error as Error).message);
    } finally {
      this.submitting.set(false);
    }
  }

  cancel() {
    console.log('Cancel clicked');
  }

  formatCurrency(amount: number): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  }

  formatDateInput(date: Date): string {
    return date.toISOString().split('T')[0];
  }
}

function inject(service: any) {
  return new service();
}
