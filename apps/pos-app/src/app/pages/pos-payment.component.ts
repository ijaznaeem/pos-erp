import { Component, OnInit, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Product } from '../../modules/inventory/models/inventory.model';
import { db } from '../../shared/database/erp-database';
import { ReceiptService } from '../../modules/sales/services/receipt.service';
import { Sale, SaleType, SaleStatus, PaymentLine } from '../../modules/sales/models/sale.model';

/**
 * Payment Method
 */
export enum PaymentMethod {
  CASH = 'CASH',
  CREDIT_CARD = 'CREDIT_CARD',
  DEBIT_CARD = 'DEBIT_CARD',
  MOBILE_PAYMENT = 'MOBILE_PAYMENT',
  CHECK = 'CHECK',
  SPLIT = 'SPLIT'
}

/**
 * Payment Line (for split payments)
 */
export interface PaymentLine {
  method: PaymentMethod;
  amount: number;
  reference?: string;
}

/**
 * Cart Item
 */
export interface CartItem {
  product: Product;
  quantity: number;
  unitPrice: number;
  discount: number;
  subtotal: number;
}

/**
 * POS Payment Component
 * Handles payment processing for cash sales
 */
@Component({
  selector: 'app-pos-payment',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="pos-payment-container">
      <!-- Left Panel: Order Summary -->
      <div class="order-summary-panel">
        <div class="panel-header">
          <h4>Order Summary</h4>
          <button class="btn btn-outline-secondary btn-sm" (click)="backToCart()">
            <i class="bi bi-arrow-left"></i> Back to Cart
          </button>
        </div>

        <div class="order-items">
          @for (item of cartItems(); track item.product.id) {
            <div class="order-item">
              <div class="item-details">
                <div class="item-name">{{ item.product.productName }}</div>
                <div class="item-quantity">{{ item.quantity }} × {{ formatCurrency(item.unitPrice) }}</div>
              </div>
              <div class="item-total">{{ formatCurrency(item.subtotal) }}</div>
            </div>
          }
        </div>

        <div class="order-totals">
          <div class="total-row">
            <span>Subtotal:</span>
            <span class="total-value">{{ formatCurrency(subtotal()) }}</span>
          </div>
          <div class="total-row">
            <span>Discount:</span>
            <span class="total-value text-danger">-{{ formatCurrency(totalDiscount()) }}</span>
          </div>
          <div class="total-row">
            <span>Tax ({{ taxRate() }}%):</span>
            <span class="total-value">{{ formatCurrency(taxAmount()) }}</span>
          </div>
          <div class="total-row final-total">
            <span>Total:</span>
            <span class="total-value">{{ formatCurrency(grandTotal()) }}</span>
          </div>
        </div>
      </div>

      <!-- Right Panel: Payment -->
      <div class="payment-panel">
        <div class="panel-header">
          <h4>Payment</h4>
        </div>

        <!-- Payment Method Selection -->
        <div class="payment-methods">
          @for (method of paymentMethods; track method.value) {
            <button 
              class="payment-method-btn"
              [class.active]="selectedPaymentMethod() === method.value"
              (click)="selectPaymentMethod(method.value)">
              <i [class]="method.icon"></i>
              <span>{{ method.label }}</span>
            </button>
          }
        </div>

        <!-- Cash Payment -->
        @if (selectedPaymentMethod() === 'CASH') {
          <div class="payment-form">
            <div class="amount-due-display">
              <div class="label">Amount Due</div>
              <div class="amount">{{ formatCurrency(grandTotal()) }}</div>
            </div>

            <div class="quick-amounts">
              <div class="quick-amount-label">Quick Amount</div>
              <div class="quick-amount-buttons">
                @for (amount of quickAmounts(); track amount) {
                  <button class="btn btn-outline-primary btn-lg" (click)="setTenderedAmount(amount)">
                    {{ formatCurrency(amount) }}
                  </button>
                }
              </div>
            </div>

            <div class="tendered-input">
              <label class="form-label">Amount Tendered</label>
              <input 
                type="number" 
                class="form-control form-control-lg text-end"
                [(ngModel)]="tenderedAmount"
                (input)="calculateChange()"
                min="0"
                step="0.01"
                autofocus>
            </div>

            <div class="change-display" [class.insufficient]="change() < 0">
              <div class="label">Change</div>
              <div class="amount" [class.text-danger]="change() < 0">
                {{ formatCurrency(Math.abs(change())) }}
              </div>
            </div>

            @if (change() < 0) {
              <div class="alert alert-warning">
                <i class="bi bi-exclamation-triangle"></i>
                Insufficient payment
              </div>
            }
          </div>
        }

        <!-- Card Payment -->
        @if (selectedPaymentMethod() === 'CREDIT_CARD' || selectedPaymentMethod() === 'DEBIT_CARD') {
          <div class="payment-form">
            <div class="amount-due-display">
              <div class="label">Amount to Charge</div>
              <div class="amount">{{ formatCurrency(grandTotal()) }}</div>
            </div>

            <div class="card-payment-info">
              <div class="mb-3">
                <label class="form-label">Card Number</label>
                <input 
                  type="text" 
                  class="form-control form-control-lg"
                  placeholder="**** **** **** ****"
                  [(ngModel)]="cardNumber"
                  maxlength="19">
              </div>

              <div class="row">
                <div class="col-md-6 mb-3">
                  <label class="form-label">Expiry</label>
                  <input 
                    type="text" 
                    class="form-control form-control-lg"
                    placeholder="MM/YY"
                    [(ngModel)]="cardExpiry"
                    maxlength="5">
                </div>
                <div class="col-md-6 mb-3">
                  <label class="form-label">CVV</label>
                  <input 
                    type="text" 
                    class="form-control form-control-lg"
                    placeholder="***"
                    [(ngModel)]="cardCvv"
                    maxlength="4">
                </div>
              </div>

              <div class="alert alert-info">
                <i class="bi bi-shield-check"></i>
                Card will be charged {{ formatCurrency(grandTotal()) }}
              </div>
            </div>
          </div>
        }

        <!-- Mobile Payment -->
        @if (selectedPaymentMethod() === 'MOBILE_PAYMENT') {
          <div class="payment-form">
            <div class="amount-due-display">
              <div class="label">Amount to Charge</div>
              <div class="amount">{{ formatCurrency(grandTotal()) }}</div>
            </div>

            <div class="mobile-payment-info">
              <div class="mb-3">
                <label class="form-label">Mobile Payment Provider</label>
                <select class="form-select form-select-lg" [(ngModel)]="mobileProvider">
                  <option value="">Select Provider</option>
                  <option value="GCASH">GCash</option>
                  <option value="PAYMAYA">PayMaya</option>
                  <option value="ALIPAY">Alipay</option>
                  <option value="WECHAT">WeChat Pay</option>
                </select>
              </div>

              <div class="mb-3">
                <label class="form-label">Reference Number</label>
                <input 
                  type="text" 
                  class="form-control form-control-lg"
                  placeholder="Enter reference number"
                  [(ngModel)]="mobileReference">
              </div>

              <div class="qr-code-display">
                <div class="qr-placeholder">
                  <i class="bi bi-qr-code"></i>
                  <p>Show QR code to customer</p>
                </div>
              </div>
            </div>
          </div>
        }

        <!-- Action Buttons -->
        <div class="payment-actions">
          @if (selectedPaymentMethod() === 'CASH') {
            <button 
              class="btn btn-success btn-lg w-100"
              [disabled]="change() < 0 || processing()"
              (click)="processPayment()">
              @if (processing()) {
                <span class="spinner-border spinner-border-sm me-2"></span>
              }
              <i class="bi bi-check-circle me-2"></i>
              Complete Sale
            </button>
          } @else {
            <button 
              class="btn btn-success btn-lg w-100"
              [disabled]="!isPaymentValid() || processing()"
              (click)="processPayment()">
              @if (processing()) {
                <span class="spinner-border spinner-border-sm me-2"></span>
              }
              <i class="bi bi-credit-card me-2"></i>
              Process Payment
            </button>
          }

          <button 
            class="btn btn-outline-secondary btn-lg w-100 mt-2"
            (click)="cancel()"
            [disabled]="processing()">
            <i class="bi bi-x-circle me-2"></i>
            Cancel
          </button>
        </div>
      </div>

      <!-- Success Modal -->
      @if (showSuccess()) {
        <div class="success-overlay" (click)="closeSuccess()">
          <div class="success-dialog" (click)="$event.stopPropagation()">
            <div class="success-icon">
              <i class="bi bi-check-circle-fill text-success"></i>
            </div>
            <h3>Payment Successful!</h3>
            <div class="receipt-info">
              <div class="receipt-number">Receipt #{{ receiptNumber() }}</div>
              <div class="receipt-amount">{{ formatCurrency(grandTotal()) }}</div>
              @if (selectedPaymentMethod() === 'CASH' && change() > 0) {
                <div class="change-info">
                  Change: <strong>{{ formatCurrency(change()) }}</strong>
                </div>
              }
            </div>
            <div class="success-actions">
              <button class="btn btn-primary btn-lg" (click)="printReceipt()">
                <i class="bi bi-printer me-2"></i>
                Print Receipt
              </button>
              <button class="btn btn-outline-primary btn-lg" (click)="newSale()">
                <i class="bi bi-plus-circle me-2"></i>
                New Sale
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .pos-payment-container {
      display: grid;
      grid-template-columns: 400px 1fr;
      height: 100vh;
      background: #f5f5f5;
    }

    .order-summary-panel,
    .payment-panel {
      background: white;
      display: flex;
      flex-direction: column;
    }

    .panel-header {
      padding: 1.5rem;
      border-bottom: 2px solid #e0e0e0;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .panel-header h4 {
      margin: 0;
      font-weight: 600;
    }

    /* Order Summary */
    .order-items {
      flex: 1;
      overflow-y: auto;
      padding: 1rem;
    }

    .order-item {
      display: flex;
      justify-content: space-between;
      padding: 1rem;
      border-bottom: 1px solid #f0f0f0;
    }

    .item-name {
      font-weight: 500;
      margin-bottom: 0.25rem;
    }

    .item-quantity {
      font-size: 0.875rem;
      color: #666;
    }

    .item-total {
      font-weight: 600;
      font-size: 1.1rem;
    }

    .order-totals {
      padding: 1.5rem;
      border-top: 2px solid #e0e0e0;
      background: #fafafa;
    }

    .total-row {
      display: flex;
      justify-content: space-between;
      margin-bottom: 0.75rem;
      font-size: 1rem;
    }

    .total-row.final-total {
      font-size: 1.5rem;
      font-weight: bold;
      margin-top: 1rem;
      padding-top: 1rem;
      border-top: 2px solid #333;
    }

    /* Payment Panel */
    .payment-panel {
      padding: 2rem;
    }

    .payment-methods {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 1rem;
      margin-bottom: 2rem;
    }

    .payment-method-btn {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.5rem;
      padding: 1.5rem;
      border: 2px solid #e0e0e0;
      border-radius: 12px;
      background: white;
      cursor: pointer;
      transition: all 0.2s;
    }

    .payment-method-btn:hover {
      border-color: #007bff;
      background: #f8f9fa;
    }

    .payment-method-btn.active {
      border-color: #007bff;
      background: #e7f3ff;
    }

    .payment-method-btn i {
      font-size: 2rem;
    }

    /* Payment Form */
    .payment-form {
      max-width: 600px;
      margin: 0 auto;
    }

    .amount-due-display {
      text-align: center;
      padding: 2rem;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      border-radius: 12px;
      color: white;
      margin-bottom: 2rem;
    }

    .amount-due-display .label {
      font-size: 1rem;
      opacity: 0.9;
      margin-bottom: 0.5rem;
    }

    .amount-due-display .amount {
      font-size: 3rem;
      font-weight: bold;
    }

    .quick-amounts {
      margin-bottom: 2rem;
    }

    .quick-amount-label {
      font-size: 0.875rem;
      color: #666;
      margin-bottom: 0.75rem;
    }

    .quick-amount-buttons {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 0.75rem;
    }

    .tendered-input {
      margin-bottom: 2rem;
    }

    .tendered-input input {
      font-size: 2rem;
      font-weight: bold;
      text-align: right;
    }

    .change-display {
      text-align: center;
      padding: 2rem;
      background: #e8f5e9;
      border-radius: 12px;
      margin-bottom: 2rem;
    }

    .change-display.insufficient {
      background: #ffebee;
    }

    .change-display .label {
      font-size: 1rem;
      color: #666;
      margin-bottom: 0.5rem;
    }

    .change-display .amount {
      font-size: 2.5rem;
      font-weight: bold;
      color: #2e7d32;
    }

    .card-payment-info,
    .mobile-payment-info {
      margin-top: 2rem;
    }

    .qr-code-display {
      margin-top: 2rem;
    }

    .qr-placeholder {
      text-align: center;
      padding: 3rem;
      border: 2px dashed #ddd;
      border-radius: 12px;
    }

    .qr-placeholder i {
      font-size: 4rem;
      color: #999;
      margin-bottom: 1rem;
    }

    .payment-actions {
      margin-top: 2rem;
    }

    /* Success Modal */
    .success-overlay {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(0, 0, 0, 0.7);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 9999;
    }

    .success-dialog {
      background: white;
      border-radius: 16px;
      padding: 3rem;
      max-width: 500px;
      text-align: center;
    }

    .success-icon i {
      font-size: 5rem;
      margin-bottom: 1rem;
    }

    .receipt-info {
      margin: 2rem 0;
      padding: 2rem;
      background: #f8f9fa;
      border-radius: 12px;
    }

    .receipt-number {
      font-size: 1.25rem;
      color: #666;
      margin-bottom: 0.5rem;
    }

    .receipt-amount {
      font-size: 2.5rem;
      font-weight: bold;
      color: #333;
      margin-bottom: 1rem;
    }

    .change-info {
      font-size: 1.25rem;
      color: #2e7d32;
    }

    .success-actions {
      display: flex;
      gap: 1rem;
      margin-top: 2rem;
    }

    .success-actions button {
      flex: 1;
    }
  `]
})
export class PosPaymentComponent implements OnInit {
  private router = inject(Router);
  private receiptService = inject(ReceiptService);

  // Mock cart data - in real app, this would come from a service
  cartItems = signal<CartItem[]>([]);
  
  // Payment
  paymentMethods = [
    { value: PaymentMethod.CASH, label: 'Cash', icon: 'bi bi-cash-coin' },
    { value: PaymentMethod.CREDIT_CARD, label: 'Credit Card', icon: 'bi bi-credit-card' },
    { value: PaymentMethod.DEBIT_CARD, label: 'Debit Card', icon: 'bi bi-credit-card-2-front' },
    { value: PaymentMethod.MOBILE_PAYMENT, label: 'Mobile Pay', icon: 'bi bi-phone' },
    { value: PaymentMethod.CHECK, label: 'Check', icon: 'bi bi-receipt' },
    { value: PaymentMethod.SPLIT, label: 'Split Payment', icon: 'bi bi-split' }
  ];

  selectedPaymentMethod = signal<PaymentMethod>(PaymentMethod.CASH);
  
  // Cash payment
  tenderedAmount = 0;
  change = signal(0);
  
  // Card payment
  cardNumber = '';
  cardExpiry = '';
  cardCvv = '';
  
  // Mobile payment
  mobileProvider = '';
  mobileReference = '';

  // Totals
  subtotal = computed(() => {
    return this.cartItems().reduce((sum, item) => sum + item.subtotal, 0);
  });

  totalDiscount = computed(() => {
    return this.cartItems().reduce((sum, item) => sum + item.discount, 0);
  });

  taxRate = signal(12); // 12% VAT

  taxAmount = computed(() => {
    const taxableAmount = this.subtotal() - this.totalDiscount();
    return (taxableAmount * this.taxRate()) / 100;
  });

  grandTotal = computed(() => {
    return this.subtotal() - this.totalDiscount() + this.taxAmount();
  });

  quickAmounts = computed(() => {
    const total = this.grandTotal();
    const roundedUp = Math.ceil(total / 100) * 100;
    return [
      roundedUp,
      roundedUp + 100,
      roundedUp + 500,
      roundedUp + 1000
    ];
  });

  // Processing
  processing = signal(false);
  showSuccess = signal(false)
  currentSale = signal<Sale | null>(null);;
  receiptNumber = signal('');

  ngOnInit() {
    this.loadCartItems();
  }

  async loadCartItems() {
    // Mock data - replace with actual cart service
    const products = await db.products.limit(3).toArray();
    
    this.cartItems.set(products.map(product => ({
      product,
      quantity: Math.floor(Math.random() * 3) + 1,
      unitPrice: product.sellingPrice,
      discount: 0,
      subtotal: product.sellingPrice * (Math.floor(Math.random() * 3) + 1)
    })));

    // Set initial tendered amount to total
    this.tenderedAmount = Math.ceil(this.grandTotal() / 100) * 100;
    this.calculateChange();
  }

  selectPaymentMethod(method: PaymentMethod) {
    this.selectedPaymentMethod.set(method);
  }

  setTenderedAmount(amount: number) {
    this.tenderedAmount = amount;
    this.calculateChange();
  }

  calculateChange() {
    this.change.set(this.tenderedAmount - this.grandTotal());
  }

  isPaymentValid(): boolean {
    const method = this.selectedPaymentMethod();
    
    if (method === PaymentMethod.CASH) {
      return this.change() >= 0;
    }
    
    if (method === PaymentMethod.CREDIT_CARD || method === PaymentMethod.DEBIT_CARD) {
      return this.cardNumber.length >= 15 && this.cardExpiry.length === 5 && this.cardCvv.length >= 3;
    }
    
    if (method === PaymentMethod.MOBILE_PAYMENT) {
      return this.mobileProvider !== '' && this.mobileReference !== '';
    }
    
    return false;
  }

  async processPayment() {
    this.processing.set(true);

    try {
      // Simulate payment processing
      await new Promise(resolve => setTimeout(resolve, 1500));
numbers
      const receiptNum = `RCP-${Date.now()}`;
      const saleNum = `SALE-${Date.now()}`;
      this.receiptNumber.set(receiptNum);

      // Create payment lines
      const paymentLines: PaymentLine[] = [];
      const method = this.selectedPaymentMethod();
      
      if (method === PaymentMethod.CASH) {
        paymentLines.push({
          id: this.generateId(),
          method: PaymentMethod.CASH,
          amount: this.grandTotal(),
          reference: undefined
        });
      } else if (method === PaymentMethod.CREDIT_CARD || method === PaymentMethod.DEBIT_CARD) {
        paymentLines.push({
          id: this.generateId(),
          method,
          amount: this.grandTotal(),
          reference: this.cardNumber ? `****${this.cardNumber.slice(-4)}` : undefined,
          cardLast4: this.cardNumber ? this.cardNumber.slice(-4) : undefined,
          approvalCode: `APR-${Math.floor(Math.random() * 1000000)}`
        });
      } else if (method === PaymentMethod.MOBILE_PAYMENT) {
        paymentLines.push({
          id: this.generateId(),
          method: PaymentMethod.MOBILE_PAYMENT,
          amount: this.grandTotal(),
          reference: this.mobileReference || undefined
        });
      }
async printReceipt() {
    const sale = this.currentSale();
    if (!sale) {
      console.error('No sale data available');
      return;
    }

    try {
      // Generate receipt
      const receipt = await this.receiptService.generateReceipt(sale);
      
      // Print receipt
      await this.receiptService.printReceipt(receipt);
      
      console.log('Receipt printed:', this.receiptNumber());
    } catch (error) {
      console.error('Failed to print receipt:', error);

  private generateId(): string {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }
      alert('Failed to print receipt. Please try again.');
    }nerateId(),
        tenantId: 'tenant-123', // TODO: Get from auth
        saleNumber: saleNum,
        receiptNumber: receiptNum,
        saleType: SaleType.CASH_SALE,
        status: SaleStatus.COMPLETED,
        saleDate: new Date(),
        lines: this.cartItems().map((item, index) => ({
          id: this.generateId(),
          saleId: '',
          lineNumber: index + 1,
          productId: item.product.id,
          productSKU: item.product.sku,
          productName: item.product.productName,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          lineDiscount: item.discount,
          lineDiscountPercentage: 0,
          subtotal: item.subtotal,
          unitCost: item.product.costPrice,
          totalCost: item.product.costPrice * item.quantity,
          grossProfit: item.subtotal - (item.product.costPrice * item.quantity),
          marginPercentage: item.subtotal > 0 
            ? ((item.subtotal - (item.product.costPrice * item.quantity)) / item.subtotal) * 100 
            : 0,
          taxable: true,
          taxAmount: 0
        })),
        subtotal: this.subtotal(),
        discountAmount: this.totalDiscount(),
        discountPercentage: 0,
        taxAmount: this.taxAmount(),
        taxRate: this.taxRate(),
        grandTotal: this.grandTotal(),
        paymentMethod: method,
        paymentLines,
        tenderedAmount: method === PaymentMethod.CASH ? this.tenderedAmount : this.grandTotal(),
        changeAmount: method === PaymentMethod.CASH ? this.change() : 0,
        locationId: 'LOC-001',
        locationName: 'Main Store',
        cashier: 'System User', // TODO: Get from auth
        createdAt: new Date(),
        createdBy: 'system'
      };

      this.currentSale.set(sale);

      // TODO: Save to
      // TODO: Create sale transaction in database
      // TODO: Update inventory
      // TODO: Create journal entries

      this.showSuccess.set(true);
    } catch (error) {
      console.error('Payment processing failed:', error);
      alert('Payment processing failed. Please try again.');
    } finally {
      this.processing.set(false);
    }
  }

  backToCart() {
    this.router.navigate(['/pos']);
  }

  cancel() {
    if (confirm('Cancel this transaction?')) {
      this.router.navigate(['/pos']);
    }
  }

  closeSuccess() {
    this.showSuccess.set(false);
    this.router.navigate(['/pos']);
  }

  printReceipt() {
    console.log('Printing receipt:', this.receiptNumber());
    // TODO: Implement receipt printing
    window.print();
  }

  newSale() {
    this.showSuccess.set(false);
    this.router.navigate(['/pos']);
  }

  formatCurrency(amount: number): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'PHP'
    }).format(amount);
  }
}
