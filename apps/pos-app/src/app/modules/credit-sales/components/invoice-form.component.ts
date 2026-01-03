import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, FormArray, Validators } from '@angular/forms';
import { AccountsReceivableService } from '../services/accounts-receivable.service';
import { Customer, CreateInvoiceDto } from '../models/credit-sales.model';
import { Product } from '../../inventory/models/inventory.model';
import { db } from '../../../shared/database/erp-database';

/**
 * Invoice Creation Form Component
 * Create sales invoices with credit validation
 */
@Component({
  selector: 'app-invoice-form',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  template: `
    <div class="invoice-form-container">
      <div class="header">
        <h3>Create Sales Invoice</h3>
        <button class="btn btn-outline-secondary" (click)="cancel()">
          <i class="bi bi-x-circle"></i> Cancel
        </button>
      </div>

      @if (creditCheckWarning()) {
        <div class="alert alert-warning">
          <i class="bi bi-exclamation-triangle"></i>
          {{ creditCheckWarning() }}
        </div>
      }

      <form [formGroup]="invoiceForm" (ngSubmit)="onSubmit()">
        <!-- Customer Section -->
        <div class="card mb-3">
          <div class="card-header">
            <h5>Customer Information</h5>
          </div>
          <div class="card-body">
            <div class="row">
              <div class="col-md-6">
                <label class="form-label">Customer *</label>
                <select class="form-select" formControlName="customerId" 
                        (change)="onCustomerChange()">
                  <option value="">Select Customer...</option>
                  @for (customer of customers(); track customer.id) {
                    <option [value]="customer.id">
                      {{ customer.customerName }} ({{ customer.customerNumber }})
                    </option>
                  }
                </select>
                @if (selectedCustomer(); as customer) {
                  <div class="customer-info mt-2">
                    <small class="text-muted">
                      Credit Limit: {{ formatCurrency(customer.creditLimit) }} | 
                      Available: {{ formatCurrency(customer.availableCredit) }}
                    </small>
                  </div>
                }
              </div>
              <div class="col-md-3">
                <label class="form-label">Invoice Date *</label>
                <input type="date" class="form-control" formControlName="invoiceDate">
              </div>
              <div class="col-md-3">
                <label class="form-label">Due Date</label>
                <input type="date" class="form-control" formControlName="dueDate">
              </div>
            </div>
          </div>
        </div>

        <!-- Line Items Section -->
        <div class="card mb-3">
          <div class="card-header d-flex justify-content-between align-items-center">
            <h5>Line Items</h5>
            <button type="button" class="btn btn-sm btn-primary" (click)="addLine()">
              <i class="bi bi-plus-circle"></i> Add Line
            </button>
          </div>
          <div class="card-body">
            <div class="table-responsive">
              <table class="table">
                <thead>
                  <tr>
                    <th style="width: 30%">Product</th>
                    <th style="width: 15%">Quantity</th>
                    <th style="width: 15%">Unit Price</th>
                    <th style="width: 10%">Discount %</th>
                    <th style="width: 10%">Tax %</th>
                    <th style="width: 15%">Line Total</th>
                    <th style="width: 5%"></th>
                  </tr>
                </thead>
                <tbody formArrayName="lines">
                  @for (line of lines.controls; track $index; let i = $index) {
                    <tr [formGroupName]="i">
                      <td>
                        <select class="form-select form-select-sm" formControlName="productId">
                          <option value="">Select Product...</option>
                          @for (product of products(); track product.id) {
                            <option [value]="product.id">
                              {{ product.productName }} ({{ product.sku }})
                            </option>
                          }
                        </select>
                      </td>
                      <td>
                        <input type="number" class="form-control form-control-sm" 
                               formControlName="quantity" min="1" 
                               (input)="calculateLineTotal(i)">
                      </td>
                      <td>
                        <input type="number" class="form-control form-control-sm" 
                               formControlName="unitPrice" min="0" step="0.01"
                               (input)="calculateLineTotal(i)">
                      </td>
                      <td>
                        <input type="number" class="form-control form-control-sm" 
                               formControlName="discountPercent" min="0" max="100"
                               (input)="calculateLineTotal(i)">
                      </td>
                      <td>
                        <input type="number" class="form-control form-control-sm" 
                               formControlName="taxPercent" min="0" max="100"
                               (input)="calculateLineTotal(i)">
                      </td>
                      <td>
                        <strong>{{ formatCurrency(getLineTotal(i)) }}</strong>
                      </td>
                      <td>
                        <button type="button" class="btn btn-sm btn-link text-danger" 
                                (click)="removeLine(i)">
                          <i class="bi bi-trash"></i>
                        </button>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <!-- Totals Section -->
        <div class="card mb-3">
          <div class="card-body">
            <div class="row justify-content-end">
              <div class="col-md-4">
                <table class="table table-sm">
                  <tr>
                    <td>Subtotal:</td>
                    <td class="text-end"><strong>{{ formatCurrency(totals().subtotal) }}</strong></td>
                  </tr>
                  <tr>
                    <td>Discount:</td>
                    <td class="text-end text-danger">-{{ formatCurrency(totals().discount) }}</td>
                  </tr>
                  <tr>
                    <td>Tax:</td>
                    <td class="text-end">{{ formatCurrency(totals().tax) }}</td>
                  </tr>
                  <tr class="table-active">
                    <td><strong>Total:</strong></td>
                    <td class="text-end"><strong class="fs-5">{{ formatCurrency(totals().total) }}</strong></td>
                  </tr>
                </table>
              </div>
            </div>
          </div>
        </div>

        <!-- Notes Section -->
        <div class="card mb-3">
          <div class="card-body">
            <label class="form-label">Notes</label>
            <textarea class="form-control" formControlName="notes" rows="3"></textarea>
          </div>
        </div>

        <!-- Actions -->
        <div class="d-flex justify-content-end gap-2">
          <button type="button" class="btn btn-outline-secondary" (click)="cancel()">
            Cancel
          </button>
          <button type="submit" class="btn btn-primary" [disabled]="!invoiceForm.valid || submitting()">
            @if (submitting()) {
              <span class="spinner-border spinner-border-sm me-2"></span>
            }
            Create Invoice
          </button>
        </div>
      </form>
    </div>
  `,
  styles: [`
    .invoice-form-container {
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

    .customer-info {
      padding: 0.5rem;
      background: #f8f9fa;
      border-radius: 4px;
    }

    .table td, .table th {
      vertical-align: middle;
    }

    .form-control-sm {
      font-size: 0.875rem;
    }
  `]
})
export class InvoiceFormComponent implements OnInit {
  private fb = inject(FormBuilder);
  private arService = inject(AccountsReceivableService);

  // Signals
  customers = signal<Customer[]>([]);
  products = signal<Product[]>([]);
  selectedCustomer = signal<Customer | null>(null);
  creditCheckWarning = signal<string | null>(null);
  submitting = signal(false);
  totals = signal({ subtotal: 0, discount: 0, tax: 0, total: 0 });

  invoiceForm!: FormGroup;

  ngOnInit() {
    this.initForm();
    this.loadCustomers();
    this.loadProducts();
  }

  initForm() {
    this.invoiceForm = this.fb.group({
      customerId: ['', Validators.required],
      invoiceDate: [this.formatDateInput(new Date()), Validators.required],
      dueDate: [''],
      lines: this.fb.array([]),
      notes: ['']
    });

    // Add initial line
    this.addLine();
  }

  get lines(): FormArray {
    return this.invoiceForm.get('lines') as FormArray;
  }

  addLine() {
    const line = this.fb.group({
      productId: ['', Validators.required],
      quantity: [1, [Validators.required, Validators.min(1)]],
      unitPrice: [0, [Validators.required, Validators.min(0)]],
      discountPercent: [0],
      taxPercent: [10], // Default 10% tax
      warehouseId: ['warehouse-1'] // TODO: Make selectable
    });

    this.lines.push(line);
  }

  removeLine(index: number) {
    this.lines.removeAt(index);
    this.calculateTotals();
  }

  calculateLineTotal(index: number) {
    this.calculateTotals();
  }

  calculateTotals() {
    let subtotal = 0;
    let discount = 0;
    let tax = 0;

    for (let i = 0; i < this.lines.length; i++) {
      const line = this.lines.at(i).value;
      const lineTotal = line.quantity * line.unitPrice;
      const lineDiscount = lineTotal * (line.discountPercent / 100);
      const taxableAmount = lineTotal - lineDiscount;
      const lineTax = taxableAmount * (line.taxPercent / 100);

      subtotal += lineTotal;
      discount += lineDiscount;
      tax += lineTax;
    }

    const total = subtotal - discount + tax;

    this.totals.set({ subtotal, discount, tax, total });
  }

  getLineTotal(index: number): number {
    const line = this.lines.at(index).value;
    const lineTotal = line.quantity * line.unitPrice;
    const lineDiscount = lineTotal * (line.discountPercent / 100);
    const taxableAmount = lineTotal - lineDiscount;
    const lineTax = taxableAmount * (line.taxPercent / 100);
    return taxableAmount + lineTax;
  }

  async onCustomerChange() {
    const customerId = this.invoiceForm.get('customerId')?.value;
    if (!customerId) {
      this.selectedCustomer.set(null);
      return;
    }

    const customer = this.customers().find(c => c.id === customerId);
    this.selectedCustomer.set(customer || null);

    // Perform credit check
    if (customer) {
      const creditCheck = await this.arService.performCreditCheck(
        customerId,
        this.totals().total
      );

      if (!creditCheck.approved) {
        this.creditCheckWarning.set(creditCheck.reasons.join(', '));
      } else if (creditCheck.warnings.length > 0) {
        this.creditCheckWarning.set(creditCheck.warnings.join(', '));
      } else {
        this.creditCheckWarning.set(null);
      }
    }
  }

  async loadCustomers() {
    const customers = await db.customers.toArray();
    this.customers.set(customers);
  }

  async loadProducts() {
    const products = await db.products.toArray();
    this.products.set(products);
  }

  async onSubmit() {
    if (!this.invoiceForm.valid) return;

    try {
      this.submitting.set(true);

      const formValue = this.invoiceForm.value;
      const dto: CreateInvoiceDto = {
        tenantId: 'tenant-123', // TODO: Get from auth
        customerId: formValue.customerId,
        invoiceDate: new Date(formValue.invoiceDate),
        dueDate: formValue.dueDate ? new Date(formValue.dueDate) : undefined,
        lines: formValue.lines,
        notes: formValue.notes
      };

      const invoice = await this.arService.createInvoice(dto);
      
      alert(`Invoice ${invoice.invoiceNumber} created successfully!`);
      this.invoiceForm.reset();
      this.initForm();
    } catch (error) {
      console.error('Failed to create invoice:', error);
      alert('Failed to create invoice: ' + (error as Error).message);
    } finally {
      this.submitting.set(false);
    }
  }

  cancel() {
    // TODO: Navigate back or close modal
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
  // This will be replaced by Angular's inject function
  return new service();
}
