import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { PurchaseOrderService } from '../../services/purchase-order.service';
import { 
  PurchaseOrder, 
  PurchaseOrderLine,
  CreateGoodsReceiptDto,
  GoodsReceiptLine 
} from '../../models/purchase-order.model';

@Component({
  selector: 'app-goods-receipt',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './goods-receipt.html',
  styleUrls: ['./goods-receipt.scss']
})
export class GoodsReceiptComponent implements OnInit {
  loading = signal(false);
  saving = signal(false);
  
  purchaseOrder = signal<PurchaseOrder | null>(null);
  receiptDate = signal('');
  notes = signal('');
  
  // Receipt lines with quality inspection
  receiptLines = signal<Array<{
    line: PurchaseOrderLine;
    quantityToReceive: number;
    acceptedQuantity: number;
    rejectedQuantity: number;
    rejectionReason: string;
  }>>([]);

  constructor(
    private poService: PurchaseOrderService,
    private router: Router,
    private route: ActivatedRoute
  ) {}

  async ngOnInit() {
    // Set default receipt date to today
    this.receiptDate.set(this.formatDateInput(new Date()));
    
    // Load PO from query param
    const poId = this.route.snapshot.queryParams['poId'];
    if (poId) {
      await this.loadPurchaseOrder(poId);
    }
  }

  async loadPurchaseOrder(poId: string) {
    this.loading.set(true);
    try {
      const po = await this.poService.getPurchaseOrderById(poId);
      if (!po) {
        alert('Purchase order not found');
        this.router.navigate(['/procurement/purchase-orders']);
        return;
      }

      this.purchaseOrder.set(po);
      
      // Initialize receipt lines with remaining quantities
      const lines = po.lines.map(line => {
        const remainingQty = line.orderedQuantity - line.receivedQuantity;
        return {
          line,
          quantityToReceive: remainingQty,
          acceptedQuantity: remainingQty,
          rejectedQuantity: 0,
          rejectionReason: ''
        };
      });
      
      this.receiptLines.set(lines);
    } catch (error) {
      console.error('Error loading purchase order:', error);
      alert('Error loading purchase order');
    } finally {
      this.loading.set(false);
    }
  }

  onQuantityToReceiveChange(index: number) {
    const updated = [...this.receiptLines()];
    const receiptLine = updated[index];
    
    // Default all received to accepted
    receiptLine.acceptedQuantity = receiptLine.quantityToReceive;
    receiptLine.rejectedQuantity = 0;
    
    this.receiptLines.set(updated);
  }

  onAcceptedQuantityChange(index: number) {
    const updated = [...this.receiptLines()];
    const receiptLine = updated[index];
    
    // Calculate rejected quantity
    receiptLine.rejectedQuantity = receiptLine.quantityToReceive - receiptLine.acceptedQuantity;
    
    // Ensure values are valid
    if (receiptLine.acceptedQuantity < 0) {
      receiptLine.acceptedQuantity = 0;
      receiptLine.rejectedQuantity = receiptLine.quantityToReceive;
    }
    
    if (receiptLine.acceptedQuantity > receiptLine.quantityToReceive) {
      receiptLine.acceptedQuantity = receiptLine.quantityToReceive;
      receiptLine.rejectedQuantity = 0;
    }
    
    this.receiptLines.set(updated);
  }

  onRejectedQuantityChange(index: number) {
    const updated = [...this.receiptLines()];
    const receiptLine = updated[index];
    
    // Calculate accepted quantity
    receiptLine.acceptedQuantity = receiptLine.quantityToReceive - receiptLine.rejectedQuantity;
    
    // Ensure values are valid
    if (receiptLine.rejectedQuantity < 0) {
      receiptLine.rejectedQuantity = 0;
      receiptLine.acceptedQuantity = receiptLine.quantityToReceive;
    }
    
    if (receiptLine.rejectedQuantity > receiptLine.quantityToReceive) {
      receiptLine.rejectedQuantity = receiptLine.quantityToReceive;
      receiptLine.acceptedQuantity = 0;
    }
    
    this.receiptLines.set(updated);
  }

  async onSubmit() {
    if (!this.validateForm()) {
      return;
    }

    const po = this.purchaseOrder();
    if (!po) return;

    this.saving.set(true);
    try {
      const receiptDto: CreateGoodsReceiptDto = {
        tenantId: po.tenantId,
        purchaseOrderId: po.id,
        poNumber: po.poNumber,
        supplierId: po.supplierId,
        supplierName: po.supplierName,
        receiptDate: new Date(this.receiptDate()),
        lines: this.receiptLines()
          .filter(rl => rl.quantityToReceive > 0)
          .map(rl => ({
            productId: rl.line.productId,
            productName: rl.line.productName,
            sku: rl.line.sku,
            orderedQuantity: rl.line.orderedQuantity,
            receivedQuantity: rl.quantityToReceive,
            acceptedQuantity: rl.acceptedQuantity,
            rejectedQuantity: rl.rejectedQuantity,
            rejectionReason: rl.rejectionReason,
            unitPrice: rl.line.unitPrice
          })),
        notes: this.notes(),
        receivedBy: 'USER001' // Should come from auth service
      };

      await this.poService.createGoodsReceipt(receiptDto);
      
      alert('Goods receipt created successfully');
      this.router.navigate(['/procurement/purchase-orders']);
    } catch (error) {
      console.error('Error creating goods receipt:', error);
      alert('Error creating goods receipt. Please try again.');
    } finally {
      this.saving.set(false);
    }
  }

  validateForm(): boolean {
    if (!this.receiptDate()) {
      alert('Please select receipt date');
      return false;
    }

    const lines = this.receiptLines();
    let hasItemsToReceive = false;

    for (const receiptLine of lines) {
      if (receiptLine.quantityToReceive > 0) {
        hasItemsToReceive = true;
        
        // Validate quality inspection
        if (receiptLine.acceptedQuantity + receiptLine.rejectedQuantity !== receiptLine.quantityToReceive) {
          alert(`Quality inspection quantities don't match for ${receiptLine.line.productName}`);
          return false;
        }
        
        // Require rejection reason if there are rejected items
        if (receiptLine.rejectedQuantity > 0 && !receiptLine.rejectionReason.trim()) {
          alert(`Please provide rejection reason for ${receiptLine.line.productName}`);
          return false;
        }
      }
    }

    if (!hasItemsToReceive) {
      alert('Please specify quantities to receive');
      return false;
    }

    return true;
  }

  cancel() {
    if (confirm('Are you sure you want to cancel? Receipt will not be saved.')) {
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

  formatDate(date: Date): string {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  }

  formatDateInput(date: Date): string {
    return date.toISOString().split('T')[0];
  }

  getRemainingQuantity(line: PurchaseOrderLine): number {
    return line.orderedQuantity - line.receivedQuantity;
  }

  getReceiptProgress(line: PurchaseOrderLine): number {
    if (line.orderedQuantity === 0) return 0;
    return (line.receivedQuantity / line.orderedQuantity) * 100;
  }
}
