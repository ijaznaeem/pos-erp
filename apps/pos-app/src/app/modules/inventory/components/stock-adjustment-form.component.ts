import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { InventoryService } from '../services/inventory.service';
import { AdjustmentType, AdjustmentReason } from '../models/inventory.model';
import { db } from '../../../shared/database/erp-database';

/**
 * Stock Adjustment Form Component
 * Create stock adjustments for inventory corrections
 */
@Component({
  selector: 'app-stock-adjustment-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="stock-adjustment-container">
      <div class="header">
        <h3>Stock Adjustment</h3>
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

      @if (successMessage()) {
        <div class="alert alert-success">
          <i class="bi bi-check-circle"></i>
          {{ successMessage() }}
        </div>
      }

      <form [formGroup]="adjustmentForm" (ngSubmit)="onSubmit()">
        <div class="card mb-3">
          <div class="card-header">
            <h5>Adjustment Details</h5>
          </div>
          <div class="card-body">
            <div class="row">
              <div class="col-md-4">
                <label class="form-label">Adjustment Date *</label>
                <input type="date" class="form-control" formControlName="adjustmentDate">
              </div>
              <div class="col-md-4">
                <label class="form-label">Adjustment Type *</label>
                <select class="form-select" formControlName="adjustmentType">
                  <option value="">Select Type</option>
                  <option value="INCREASE">Increase</option>
                  <option value="DECREASE">Decrease</option>
                  <option value="WRITE_OFF">Write Off</option>
                  <option value="RECOUNT">Recount</option>
                </select>
              </div>
              <div class="col-md-4">
                <label class="form-label">Reason *</label>
                <select class="form-select" formControlName="reason">
                  <option value="">Select Reason</option>
                  <option value="DAMAGE">Damage</option>
                  <option value="THEFT">Theft</option>
                  <option value="OBSOLETE">Obsolete</option>
                  <option value="COUNTING_ERROR">Counting Error</option>
                  <option value="QUALITY_ISSUE">Quality Issue</option>
                  <option value="EXPIRED">Expired</option>
                  <option value="RETURN_TO_SUPPLIER">Return to Supplier</option>
                  <option value="SAMPLE">Sample</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>
            </div>

            <div class="row mt-3">
              <div class="col-md-6">
                <label class="form-label">Product *</label>
                <select class="form-select" formControlName="productId" 
                        (change)="onProductChange()">
                  <option value="">Select Product</option>
                  @for (product of products(); track product.id) {
                    <option [value]="product.id">
                      {{ product.sku }} - {{ product.name }}
                    </option>
                  }
                </select>
              </div>
              <div class="col-md-6">
                <label class="form-label">Location *</label>
                <select class="form-select" formControlName="locationId"
                        (change)="onLocationChange()">
                  <option value="">Select Location</option>
                  <option value="LOC-001">Main Warehouse</option>
                  <option value="LOC-002">Retail Store</option>
                  <option value="LOC-003">Branch Office</option>
                </select>
              </div>
            </div>

            @if (currentStock()) {
              <div class="row mt-3">
                <div class="col-md-12">
                  <div class="alert alert-info">
                    <strong>Current Stock:</strong> {{ currentStock()?.quantityOnHand }} units
                    | <strong>Average Cost:</strong> {{ formatCurrency(currentStock()?.averageCost || 0) }}
                  </div>
                </div>
              </div>
            }

            <div class="row mt-3">
              <div class="col-md-4">
                <label class="form-label">Adjustment Quantity *</label>
                <input type="number" class="form-control" formControlName="adjustmentQuantity"
                       min="1" step="1" (input)="calculateNewQuantity()">
              </div>
              <div class="col-md-4">
                <label class="form-label">Unit Cost *</label>
                <input type="number" class="form-control" formControlName="unitCost"
                       min="0" step="0.01" [value]="currentStock()?.averageCost || 0">
              </div>
              <div class="col-md-4">
                <label class="form-label">New Quantity</label>
                <input type="number" class="form-control" [value]="newQuantity()" readonly>
              </div>
            </div>

            <div class="row mt-3">
              <div class="col-md-6">
                <label class="form-label">Reference Number</label>
                <input type="text" class="form-control" formControlName="referenceNumber"
                       placeholder="e.g., DO-12345">
              </div>
              <div class="col-md-6">
                <label class="form-label">Total Value</label>
                <input type="text" class="form-control" [value]="formatCurrency(totalValue())" readonly>
              </div>
            </div>

            <div class="row mt-3">
              <div class="col-md-12">
                <label class="form-label">Reason Notes</label>
                <textarea class="form-control" formControlName="reasonNotes" 
                          rows="3" placeholder="Provide additional details about this adjustment"></textarea>
              </div>
            </div>
          </div>
        </div>

        <div class="card-footer d-flex justify-content-end gap-2">
          <button type="button" class="btn btn-outline-secondary" (click)="cancel()">
            Cancel
          </button>
          <button type="submit" class="btn btn-primary" [disabled]="!adjustmentForm.valid || submitting()">
            @if (submitting()) {
              <span class="spinner-border spinner-border-sm me-2"></span>
            }
            Create Adjustment
          </button>
        </div>
      </form>
    </div>
  `,
  styles: [`
    .stock-adjustment-container {
      padding: 1.5rem;
      max-width: 1200px;
      margin: 0 auto;
    }

    .header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 1.5rem;
    }

    .card {
      border-radius: 8px;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
    }

    .form-label {
      font-weight: 500;
      margin-bottom: 0.5rem;
    }

    .alert-info {
      background-color: #e8f4fd;
      border-color: #bee5eb;
      color: #0c5460;
    }
  `]
})
export class StockAdjustmentFormComponent implements OnInit {
  private fb = new FormBuilder();
  private inventoryService = new InventoryService(null as any); // TODO: Inject properly

  adjustmentForm!: FormGroup;
  products = signal<any[]>([]);
  currentStock = signal<any>(null);
  newQuantity = signal(0);
  totalValue = signal(0);
  validationError = signal<string | null>(null);
  successMessage = signal<string | null>(null);
  submitting = signal(false);

  ngOnInit() {
    this.initializeForm();
    this.loadProducts();
  }

  initializeForm() {
    this.adjustmentForm = this.fb.group({
      adjustmentDate: [this.formatDateInput(new Date()), Validators.required],
      adjustmentType: ['', Validators.required],
      reason: ['', Validators.required],
      productId: ['', Validators.required],
      locationId: ['', Validators.required],
      adjustmentQuantity: [0, [Validators.required, Validators.min(1)]],
      unitCost: [0, [Validators.required, Validators.min(0)]],
      referenceNumber: [''],
      reasonNotes: ['']
    });
  }

  async loadProducts() {
    const products = await db.products
      .where('tenantId')
      .equals('tenant-123') // TODO: Get from auth
      .and(p => p.isActive)
      .toArray();
    
    this.products.set(products);
  }

  async onProductChange() {
    const productId = this.adjustmentForm.get('productId')?.value;
    const locationId = this.adjustmentForm.get('locationId')?.value;

    if (productId && locationId) {
      await this.loadCurrentStock(productId, locationId);
    }
  }

  async onLocationChange() {
    const productId = this.adjustmentForm.get('productId')?.value;
    const locationId = this.adjustmentForm.get('locationId')?.value;

    if (productId && locationId) {
      await this.loadCurrentStock(productId, locationId);
    }
  }

  async loadCurrentStock(productId: string, locationId: string) {
    const stock = await db.stockLevels
      .where(['tenantId+productId+locationId'])
      .equals(['tenant-123', productId, locationId])
      .first();

    this.currentStock.set(stock || null);
    
    if (stock) {
      this.adjustmentForm.patchValue({
        unitCost: stock.averageCost
      });
    }

    this.calculateNewQuantity();
  }

  calculateNewQuantity() {
    const currentQty = this.currentStock()?.quantityOnHand || 0;
    const adjustmentQty = this.adjustmentForm.get('adjustmentQuantity')?.value || 0;
    const adjustmentType = this.adjustmentForm.get('adjustmentType')?.value;
    const unitCost = this.adjustmentForm.get('unitCost')?.value || 0;

    let newQty = currentQty;
    if (adjustmentType === 'INCREASE') {
      newQty = currentQty + adjustmentQty;
    } else if (adjustmentType === 'DECREASE' || adjustmentType === 'WRITE_OFF') {
      newQty = currentQty - adjustmentQty;
    }

    this.newQuantity.set(newQty);
    this.totalValue.set(adjustmentQty * unitCost);
  }

  async onSubmit() {
    if (!this.adjustmentForm.valid) {
      this.validationError.set('Please fill in all required fields');
      return;
    }

    try {
      this.submitting.set(true);
      this.validationError.set(null);

      const formValue = this.adjustmentForm.value;
      
      const adjustment = await this.inventoryService.createStockAdjustment({
        tenantId: 'tenant-123', // TODO: Get from auth
        adjustmentDate: new Date(formValue.adjustmentDate),
        productId: formValue.productId,
        locationId: formValue.locationId,
        adjustmentType: formValue.adjustmentType,
        reason: formValue.reason,
        reasonNotes: formValue.reasonNotes || undefined,
        adjustmentQuantity: parseFloat(formValue.adjustmentQuantity),
        unitCost: parseFloat(formValue.unitCost),
        referenceNumber: formValue.referenceNumber || undefined,
        createdBy: 'system' // TODO: Get from auth
      });

      this.successMessage.set(`Adjustment ${adjustment.adjustmentNumber} created successfully`);
      
      setTimeout(() => {
        this.resetForm();
      }, 2000);

    } catch (error) {
      console.error('Failed to create adjustment:', error);
      this.validationError.set(error instanceof Error ? error.message : 'Failed to create adjustment');
    } finally {
      this.submitting.set(false);
    }
  }

  resetForm() {
    this.adjustmentForm.reset({
      adjustmentDate: this.formatDateInput(new Date())
    });
    this.currentStock.set(null);
    this.newQuantity.set(0);
    this.totalValue.set(0);
    this.successMessage.set(null);
  }

  cancel() {
    console.log('Cancel adjustment');
    this.resetForm();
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
