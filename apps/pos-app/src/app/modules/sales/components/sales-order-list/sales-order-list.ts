import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { SalesOrderService } from '../../services/sales-order.service';
import { SalesOrder, SalesOrderStatus, FulfillmentStatus } from '../../models/sales-order.model';

@Component({
  selector: 'app-sales-order-list',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './sales-order-list.html',
  styleUrls: ['./sales-order-list.scss']
})
export class SalesOrderListComponent implements OnInit {
  salesOrders = signal<SalesOrder[]>([]);
  filteredOrders = signal<SalesOrder[]>([]);
  loading = signal(false);
  
  // Filter options
  searchTerm = signal('');
  statusFilter = signal<SalesOrderStatus | 'ALL'>('ALL');
  
  // Enum references
  SalesOrderStatus = SalesOrderStatus;
  
  // Statistics
  stats = signal({
    total: 0,
    draft: 0,
    approved: 0,
    inProgress: 0,
    fulfilled: 0,
    totalValue: 0
  });

  constructor(
    private salesOrderService: SalesOrderService,
    private router: Router
  ) {}

  async ngOnInit() {
    await this.loadSalesOrders();
  }

  async loadSalesOrders() {
    this.loading.set(true);
    try {
      const orders = await this.salesOrderService.getSalesOrders();
      this.salesOrders.set(orders);
      this.applyFilters();
      this.calculateStats();
    } catch (error) {
      console.error('Error loading sales orders:', error);
    } finally {
      this.loading.set(false);
    }
  }

  applyFilters() {
    let filtered = this.salesOrders();
    
    const search = this.searchTerm().toLowerCase();
    if (search) {
      filtered = filtered.filter(so =>
        so.orderNumber.toLowerCase().includes(search) ||
        so.customerName.toLowerCase().includes(search) ||
        so.notes?.toLowerCase().includes(search)
      );
    }
    
    if (this.statusFilter() !== 'ALL') {
      filtered = filtered.filter(so => so.status === this.statusFilter());
    }
    
    this.filteredOrders.set(filtered);
  }

  calculateStats() {
    const all = this.salesOrders();
    const totalValue = all.reduce((sum, so) => sum + so.totalAmount, 0);
    
    this.stats.set({
      total: all.length,
      draft: all.filter(so => so.status === SalesOrderStatus.DRAFT).length,
      approved: all.filter(so => so.status === SalesOrderStatus.APPROVED).length,
      inProgress: all.filter(so => 
        so.status === SalesOrderStatus.IN_PROGRESS ||
        so.status === SalesOrderStatus.PARTIALLY_FULFILLED
      ).length,
      fulfilled: all.filter(so => so.status === SalesOrderStatus.FULLY_FULFILLED).length,
      totalValue
    });
  }

  onSearchChange() {
    this.applyFilters();
  }

  onStatusFilterChange() {
    this.applyFilters();
  }

  createSalesOrder() {
    this.router.navigate(['/sales/orders/new']);
  }

  editSalesOrder(order: SalesOrder) {
    this.router.navigate(['/sales/orders/edit', order.id]);
  }

  viewSalesOrder(order: SalesOrder) {
    this.router.navigate(['/sales/orders/view', order.id]);
  }

  async submitForApproval(order: SalesOrder) {
    if (confirm(`Submit order ${order.orderNumber} for approval?`)) {
      try {
        await this.salesOrderService.submitForApproval(order.id);
        await this.loadSalesOrders();
      } catch (error) {
        console.error('Error submitting for approval:', error);
        alert('Error submitting for approval');
      }
    }
  }

  async approveSalesOrder(order: SalesOrder) {
    if (confirm(`Approve order ${order.orderNumber}?`)) {
      try {
        await this.salesOrderService.approveSalesOrder(order.id, 'USER001');
        await this.loadSalesOrders();
      } catch (error) {
        console.error('Error approving order:', error);
        alert('Error approving order');
      }
    }
  }

  async rejectSalesOrder(order: SalesOrder) {
    const reason = prompt('Enter rejection reason:');
    if (reason) {
      try {
        await this.salesOrderService.rejectSalesOrder(order.id, 'USER001', reason);
        await this.loadSalesOrders();
      } catch (error) {
        console.error('Error rejecting order:', error);
        alert('Error rejecting order');
      }
    }
  }

  fulfillOrder(order: SalesOrder) {
    this.router.navigate(['/sales/fulfillment/new'], {
      queryParams: { orderId: order.id }
    });
  }

  async cancelSalesOrder(order: SalesOrder) {
    const reason = prompt('Enter cancellation reason:');
    if (reason && confirm(`Cancel order ${order.orderNumber}? This cannot be undone.`)) {
      try {
        await this.salesOrderService.cancelSalesOrder(order.id, reason);
        await this.loadSalesOrders();
      } catch (error: any) {
        console.error('Error cancelling order:', error);
        alert(error.message || 'Error cancelling order');
      }
    }
  }

  getStatusBadgeClass(status: SalesOrderStatus): string {
    const classes: Record<SalesOrderStatus, string> = {
      [SalesOrderStatus.DRAFT]: 'bg-secondary',
      [SalesOrderStatus.PENDING_APPROVAL]: 'bg-warning',
      [SalesOrderStatus.APPROVED]: 'bg-success',
      [SalesOrderStatus.REJECTED]: 'bg-danger',
      [SalesOrderStatus.IN_PROGRESS]: 'bg-info',
      [SalesOrderStatus.PARTIALLY_FULFILLED]: 'bg-primary',
      [SalesOrderStatus.FULLY_FULFILLED]: 'bg-success',
      [SalesOrderStatus.PARTIALLY_INVOICED]: 'bg-info',
      [SalesOrderStatus.FULLY_INVOICED]: 'bg-dark',
      [SalesOrderStatus.CLOSED]: 'bg-secondary',
      [SalesOrderStatus.CANCELLED]: 'bg-danger'
    };
    return classes[status] || 'bg-secondary';
  }

  getFulfillmentBadgeClass(status: FulfillmentStatus): string {
    const classes: Record<FulfillmentStatus, string> = {
      [FulfillmentStatus.PENDING]: 'bg-secondary',
      [FulfillmentStatus.PARTIAL]: 'bg-warning',
      [FulfillmentStatus.COMPLETE]: 'bg-success',
      [FulfillmentStatus.OVER_FULFILLED]: 'bg-danger'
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

  canEdit(order: SalesOrder): boolean {
    return order.status === SalesOrderStatus.DRAFT;
  }

  canSubmitForApproval(order: SalesOrder): boolean {
    return order.status === SalesOrderStatus.DRAFT;
  }

  canApprove(order: SalesOrder): boolean {
    return order.status === SalesOrderStatus.PENDING_APPROVAL;
  }

  canFulfill(order: SalesOrder): boolean {
    return order.status === SalesOrderStatus.APPROVED ||
           order.status === SalesOrderStatus.IN_PROGRESS ||
           order.status === SalesOrderStatus.PARTIALLY_FULFILLED;
  }

  canCancel(order: SalesOrder): boolean {
    return order.status !== SalesOrderStatus.CANCELLED &&
           order.status !== SalesOrderStatus.CLOSED &&
           order.status !== SalesOrderStatus.PARTIALLY_FULFILLED &&
           order.status !== SalesOrderStatus.FULLY_FULFILLED;
  }
}
