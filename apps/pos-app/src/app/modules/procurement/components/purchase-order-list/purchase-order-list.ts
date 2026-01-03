import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { PurchaseOrderService } from '../../services/purchase-order.service';
import { PurchaseOrder, PurchaseOrderStatus } from '../../models/purchase-order.model';

@Component({
  selector: 'app-purchase-order-list',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './purchase-order-list.html',
  styleUrls: ['./purchase-order-list.scss']
})
export class PurchaseOrderListComponent implements OnInit {
  purchaseOrders = signal<PurchaseOrder[]>([]);
  filteredPOs = signal<PurchaseOrder[]>([]);
  loading = signal(false);
  
  // Filter options
  searchTerm = signal('');
  statusFilter = signal<PurchaseOrderStatus | 'ALL'>('ALL');
  
  // Enum reference for template
  PurchaseOrderStatus = PurchaseOrderStatus;
  
  // Statistics
  stats = signal({
    total: 0,
    draft: 0,
    pending: 0,
    approved: 0,
    sent: 0,
    receiving: 0,
    totalValue: 0
  });

  constructor(
    private poService: PurchaseOrderService,
    private router: Router
  ) {}

  async ngOnInit() {
    await this.loadPurchaseOrders();
  }

  async loadPurchaseOrders() {
    this.loading.set(true);
    try {
      const allPOs = await this.poService.getPurchaseOrders();
      this.purchaseOrders.set(allPOs);
      this.applyFilters();
      this.calculateStats();
    } catch (error) {
      console.error('Error loading purchase orders:', error);
    } finally {
      this.loading.set(false);
    }
  }

  applyFilters() {
    let filtered = this.purchaseOrders();
    
    // Apply search term
    const search = this.searchTerm().toLowerCase();
    if (search) {
      filtered = filtered.filter(po =>
        po.poNumber.toLowerCase().includes(search) ||
        po.supplierName.toLowerCase().includes(search) ||
        po.notes?.toLowerCase().includes(search)
      );
    }
    
    // Apply status filter
    if (this.statusFilter() !== 'ALL') {
      filtered = filtered.filter(po => po.status === this.statusFilter());
    }
    
    // Sort by date descending
    filtered.sort((a, b) => new Date(b.poDate).getTime() - new Date(a.poDate).getTime());
    
    this.filteredPOs.set(filtered);
  }

  calculateStats() {
    const all = this.purchaseOrders();
    const totalValue = all.reduce((sum, po) => sum + po.totalAmount, 0);
    
    this.stats.set({
      total: all.length,
      draft: all.filter(po => po.status === PurchaseOrderStatus.DRAFT).length,
      pending: all.filter(po => po.status === PurchaseOrderStatus.PENDING_APPROVAL).length,
      approved: all.filter(po => po.status === PurchaseOrderStatus.APPROVED).length,
      sent: all.filter(po => po.status === PurchaseOrderStatus.SENT_TO_SUPPLIER).length,
      receiving: all.filter(po => 
        po.status === PurchaseOrderStatus.PARTIALLY_RECEIVED ||
        po.status === PurchaseOrderStatus.FULLY_RECEIVED
      ).length,
      totalValue
    });
  }

  onSearchChange() {
    this.applyFilters();
  }

  onStatusFilterChange() {
    this.applyFilters();
  }

  createPurchaseOrder() {
    this.router.navigate(['/procurement/purchase-orders/new']);
  }

  editPurchaseOrder(po: PurchaseOrder) {
    this.router.navigate(['/procurement/purchase-orders/edit', po.id]);
  }

  viewPurchaseOrder(po: PurchaseOrder) {
    this.router.navigate(['/procurement/purchase-orders/view', po.id]);
  }

  async submitForApproval(po: PurchaseOrder) {
    if (confirm(`Submit PO ${po.poNumber} for approval?`)) {
      try {
        await this.poService.submitForApproval(po.id);
        await this.loadPurchaseOrders();
      } catch (error) {
        console.error('Error submitting for approval:', error);
        alert('Error submitting for approval');
      }
    }
  }

  async approvePurchaseOrder(po: PurchaseOrder) {
    if (confirm(`Approve PO ${po.poNumber}?`)) {
      try {
        await this.poService.approvePurchaseOrder(po.id, 'USER001'); // Should come from auth
        await this.loadPurchaseOrders();
      } catch (error) {
        console.error('Error approving PO:', error);
        alert('Error approving purchase order');
      }
    }
  }

  async rejectPurchaseOrder(po: PurchaseOrder) {
    const reason = prompt('Enter rejection reason:');
    if (reason) {
      try {
        await this.poService.rejectPurchaseOrder(po.id, 'USER001', reason);
        await this.loadPurchaseOrders();
      } catch (error) {
        console.error('Error rejecting PO:', error);
        alert('Error rejecting purchase order');
      }
    }
  }

  async sendToSupplier(po: PurchaseOrder) {
    if (confirm(`Send PO ${po.poNumber} to supplier?`)) {
      try {
        await this.poService.sendToSupplier(po.id);
        await this.loadPurchaseOrders();
        alert('Purchase order sent to supplier');
      } catch (error) {
        console.error('Error sending to supplier:', error);
        alert('Error sending to supplier');
      }
    }
  }

  receiveGoods(po: PurchaseOrder) {
    this.router.navigate(['/procurement/goods-receipt/new'], {
      queryParams: { poId: po.id }
    });
  }

  async cancelPurchaseOrder(po: PurchaseOrder) {
    const reason = prompt('Enter cancellation reason:');
    if (reason && confirm(`Cancel PO ${po.poNumber}? This cannot be undone.`)) {
      try {
        await this.poService.cancelPurchaseOrder(po.id, reason);
        await this.loadPurchaseOrders();
      } catch (error: any) {
        console.error('Error cancelling PO:', error);
        alert(error.message || 'Error cancelling purchase order');
      }
    }
  }

  getStatusBadgeClass(status: PurchaseOrderStatus): string {
    const classes: Record<PurchaseOrderStatus, string> = {
      [PurchaseOrderStatus.DRAFT]: 'bg-secondary',
      [PurchaseOrderStatus.PENDING_APPROVAL]: 'bg-warning',
      [PurchaseOrderStatus.APPROVED]: 'bg-success',
      [PurchaseOrderStatus.REJECTED]: 'bg-danger',
      [PurchaseOrderStatus.SENT_TO_SUPPLIER]: 'bg-info',
      [PurchaseOrderStatus.PARTIALLY_RECEIVED]: 'bg-primary',
      [PurchaseOrderStatus.FULLY_RECEIVED]: 'bg-dark',
      [PurchaseOrderStatus.CLOSED]: 'bg-secondary',
      [PurchaseOrderStatus.CANCELLED]: 'bg-danger'
    };
    return classes[status] || 'bg-secondary';
  }

  formatCurrency(amount: number): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  }

  formatDate(date: Date): string {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  }

  canEdit(po: PurchaseOrder): boolean {
    return po.status === PurchaseOrderStatus.DRAFT;
  }

  canSubmitForApproval(po: PurchaseOrder): boolean {
    return po.status === PurchaseOrderStatus.DRAFT;
  }

  canApprove(po: PurchaseOrder): boolean {
    return po.status === PurchaseOrderStatus.PENDING_APPROVAL;
  }

  canSendToSupplier(po: PurchaseOrder): boolean {
    return po.status === PurchaseOrderStatus.APPROVED;
  }

  canReceive(po: PurchaseOrder): boolean {
    return po.status === PurchaseOrderStatus.SENT_TO_SUPPLIER ||
           po.status === PurchaseOrderStatus.PARTIALLY_RECEIVED;
  }

  canCancel(po: PurchaseOrder): boolean {
    return po.status !== PurchaseOrderStatus.CANCELLED &&
           po.status !== PurchaseOrderStatus.CLOSED &&
           po.status !== PurchaseOrderStatus.PARTIALLY_RECEIVED &&
           po.status !== PurchaseOrderStatus.FULLY_RECEIVED;
  }
}
