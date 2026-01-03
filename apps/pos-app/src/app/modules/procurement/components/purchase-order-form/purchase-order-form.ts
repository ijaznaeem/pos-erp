import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { PurchaseOrderService } from '../../services/purchase-order.service';
import { SupplierService } from '../../services/supplier.service';
import { 
  PurchaseOrder, 
  PurchaseOrderLine, 
  PurchaseOrderStatus,
  CreatePurchaseOrderDto 
} from '../../models/purchase-order.model';
import { Supplier, SupplierStatus } from '../../models/supplier.model';
import { Product } from '../../../inventory/models/inventory.model';
import { db } from '../../../../shared/database/erp-database';

@Component({
  selector: 'app-purchase-order-form',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './purchase-order-form.html',
  styleUrls: ['./purchase-order-form.scss']
})
export class PurchaseOrderFormComponent implements OnInit {
  isEditMode = signal(false);
  poId = signal<string | null>(null);
  loading = signal(false);
  saving = signal(false);
  
  // Form data
  selectedSupplierId = signal<string>('');
  expectedDeliveryDate = signal('');
  notes = signal('');
  
  // Line items
  lines = signal<PurchaseOrderLine[]>([]);
  
  // Available data
  suppliers = signal<Supplier[]>([]);
  products = signal<Product[]>([]);
  
  // Totals
  subtotal = signal(0);
  taxAmount = signal(0);
  totalAmount = signal(0);

  constructor(
    private poService: PurchaseOrderService,
    private supplierService: SupplierService,
    private router: Router,
    private route: ActivatedRoute
  ) {}

  async ngOnInit() {
    await this.loadData();
    
    this.poId.set(this.route.snapshot.params['id']);
    
    if (this.poId()) {
      this.isEditMode.set(true);
      await this.loadPurchaseOrder();
    } else {
      // Set default expected delivery date to 30 days from now
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 30);
      this.expectedDeliveryDate.set(this.formatDateInput(futureDate));
    }
  }

  async loadData() {
    this.loading.set(true);
    try {
      // Load active suppliers
      const allSuppliers = await this.supplierService.getSuppliers();
      this.suppliers.set(allSuppliers.filter(s => s.status === SupplierStatus.ACTIVE));
      
      // Load active products
      const allProducts = await db.products
        .where('isActive')
        .equals(1)
        .toArray();
      this.products.set(allProducts);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      this.loading.set(false);
    }
  }

  async loadPurchaseOrder() {
    const id = this.poId();
    if (!id) return;
    
    this.loading.set(true);
    try {
      const po = await this.poService.getPurchaseOrderById(id);
      if (po) {
        this.selectedSupplierId.set(po.supplierId);
        this.expectedDeliveryDate.set(this.formatDateInput(new Date(po.expectedDeliveryDate)));
        this.notes.set(po.notes || '');
        this.lines.set([...po.lines]);
        this.recalculateTotals();
      }
    } catch (error) {
      console.error('Error loading purchase order:', error);
    } finally {
      this.loading.set(false);
    }
  }

  addLine() {
    const newLine: PurchaseOrderLine = {
      productId: '',
      productName: '',
      sku: '',
      quantity: 1,
      unitPrice: 0,
      taxRate: 0,
      lineTotal: 0,
      orderedQuantity: 1,
      receivedQuantity: 0,
      acceptedQuantity: 0,
      rejectedQuantity: 0
    };
    this.lines.set([...this.lines(), newLine]);
  }

  removeLine(index: number) {
    const updated = [...this.lines()];
    updated.splice(index, 1);
    this.lines.set(updated);
    this.recalculateTotals();
  }

  onProductChange(index: number, productId: string) {
    const product = this.products().find(p => p.id === productId);
    if (!product) return;
    
    const updated = [...this.lines()];
    updated[index] = {
      ...updated[index],
      productId: product.id,
      productName: product.productName,
      sku: product.sku,
      unitPrice: product.costPrice || 0
    };
    this.lines.set(updated);
    this.updateLineTotal(index);
  }

  onQuantityChange(index: number) {
    this.updateLineTotal(index);
  }

  onUnitPriceChange(index: number) {
    this.updateLineTotal(index);
  }

  onTaxRateChange(index: number) {
    this.updateLineTotal(index);
  }

  updateLineTotal(index: number) {
    const updated = [...this.lines()];
    const line = updated[index];
    
    const subtotal = line.quantity * line.unitPrice;
    const tax = subtotal * (line.taxRate / 100);
    line.lineTotal = subtotal + tax;
    line.orderedQuantity = line.quantity;
    
    this.lines.set(updated);
    this.recalculateTotals();
  }

  recalculateTotals() {
    const lines = this.lines();
    let subtotal = 0;
    let taxAmount = 0;
    
    lines.forEach(line => {
      const lineSubtotal = line.quantity * line.unitPrice;
      const lineTax = lineSubtotal * (line.taxRate / 100);
      subtotal += lineSubtotal;
      taxAmount += lineTax;
    });
    
    this.subtotal.set(subtotal);
    this.taxAmount.set(taxAmount);
    this.totalAmount.set(subtotal + taxAmount);
  }

  async onSubmit() {
    if (!this.validateForm()) {
      return;
    }

    this.saving.set(true);
    try {
      const supplier = this.suppliers().find(s => s.id === this.selectedSupplierId());
      if (!supplier) {
        alert('Please select a supplier');
        return;
      }

      const poData: CreatePurchaseOrderDto = {
        tenantId: 'TENANT001', // Should come from auth service
        supplierId: supplier.id,
        supplierCode: supplier.supplierCode,
        supplierName: supplier.supplierName,
        expectedDeliveryDate: new Date(this.expectedDeliveryDate()),
        lines: this.lines().map(line => ({
          productId: line.productId,
          productName: line.productName,
          sku: line.sku,
          quantity: line.quantity,
          unitPrice: line.unitPrice,
          taxRate: line.taxRate,
          lineTotal: line.lineTotal,
          orderedQuantity: line.quantity,
          receivedQuantity: 0,
          acceptedQuantity: 0,
          rejectedQuantity: 0
        })),
        subtotal: this.subtotal(),
        taxAmount: this.taxAmount(),
        totalAmount: this.totalAmount(),
        notes: this.notes()
      };

      if (this.isEditMode() && this.poId()) {
        // Update not implemented in service yet - would need updatePurchaseOrder method
        alert('Edit functionality coming soon');
      } else {
        await this.poService.createPurchaseOrder(poData);
      }

      this.router.navigate(['/procurement/purchase-orders']);
    } catch (error) {
      console.error('Error saving purchase order:', error);
      alert('Error saving purchase order. Please try again.');
    } finally {
      this.saving.set(false);
    }
  }

  validateForm(): boolean {
    if (!this.selectedSupplierId()) {
      alert('Please select a supplier');
      return false;
    }

    if (!this.expectedDeliveryDate()) {
      alert('Please select expected delivery date');
      return false;
    }

    if (this.lines().length === 0) {
      alert('Please add at least one line item');
      return false;
    }

    // Validate all lines have products
    for (const line of this.lines()) {
      if (!line.productId) {
        alert('Please select a product for all line items');
        return false;
      }
      if (line.quantity <= 0) {
        alert('Quantity must be greater than zero');
        return false;
      }
      if (line.unitPrice < 0) {
        alert('Unit price cannot be negative');
        return false;
      }
    }

    return true;
  }

  cancel() {
    if (confirm('Are you sure you want to cancel? Any unsaved changes will be lost.')) {
      this.router.navigate(['/procurement/purchase-orders']);
    }
  }

  formatCurrency(amount: number): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2
    }).format(amount);
  }

  formatDateInput(date: Date): string {
    return date.toISOString().split('T')[0];
  }

  getSupplierName(supplierId: string): string {
    const supplier = this.suppliers().find(s => s.id === supplierId);
    return supplier ? supplier.supplierName : '';
  }

  getProductName(productId: string): string {
    const product = this.products().find(p => p.id === productId);
    return product ? product.productName : '';
  }
}
