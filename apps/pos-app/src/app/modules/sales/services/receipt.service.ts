import { Injectable } from '@angular/core';
import { Receipt, ReceiptSettings, Sale } from '../models/sale.model';
import { db } from '../../../shared/database/erp-database';

/**
 * Receipt Service
 * Handles receipt generation and printing
 */
@Injectable({
  providedIn: 'root'
})
export class ReceiptService {
  private defaultSettings: ReceiptSettings = {
    tenantId: '',
    showLogo: true,
    showCompanyName: true,
    showAddress: true,
    showPhone: true,
    showEmail: true,
    showTaxId: true,
    showSKU: true,
    showUnitPrice: true,
    showDiscounts: true,
    showFooterMessage: true,
    footerMessage: 'Thank you for your business!\nPlease come again.',
    showBarcode: true,
    showTaxBreakdown: true,
    showServedBy: true,
    paperSize: '80mm',
    fontSize: 'medium',
    autoPrint: false,
    printCopies: 1
  };

  /**
   * Generate receipt from sale
   */
  async generateReceipt(sale: Sale): Promise<Receipt> {
    const settings = await this.getReceiptSettings(sale.tenantId);
    
    // TODO: Get company info from database
    const companyInfo = {
      companyName: 'Your Company Name',
      companyAddress: '123 Business Street, City, State 12345',
      companyPhone: '+1 (555) 123-4567',
      companyEmail: 'info@company.com',
      companyTaxId: 'TAX-123456789',
      companyLogo: undefined
    };

    const receipt: Receipt = {
      ...companyInfo,
      locationName: sale.locationName,
      receiptNumber: sale.receiptNumber,
      saleNumber: sale.saleNumber,
      receiptDate: sale.saleDate,
      customerName: sale.customerName,
      customerPhone: sale.customerPhone,
      items: sale.lines.map(line => ({
        sku: line.productSKU,
        name: line.productName,
        quantity: line.quantity,
        unitPrice: line.unitPrice,
        discount: line.lineDiscount,
        total: line.subtotal
      })),
      subtotal: sale.subtotal,
      discount: sale.discountAmount,
      tax: sale.taxAmount,
      taxRate: sale.taxRate,
      total: sale.grandTotal,
      paymentMethod: this.formatPaymentMethod(sale.paymentMethod),
      paymentLines: sale.paymentLines,
      tendered: sale.tenderedAmount,
      change: sale.changeAmount,
      cashier: sale.cashier,
      footerMessage: settings.footerMessage,
      showLogo: settings.showLogo,
      showBarcode: settings.showBarcode,
      showTaxBreakdown: settings.showTaxBreakdown
    };

    return receipt;
  }

  /**
   * Print receipt
   */
  async printReceipt(receipt: Receipt, settings?: ReceiptSettings): Promise<void> {
    const receiptSettings = settings || await this.getReceiptSettings('tenant-123');
    
    // Generate HTML for receipt
    const html = this.generateReceiptHTML(receipt, receiptSettings);
    
    // Create print window
    const printWindow = window.open('', '_blank', 'width=800,height=600');
    if (!printWindow) {
      throw new Error('Failed to open print window. Please check popup blocker.');
    }

    printWindow.document.write(html);
    printWindow.document.close();

    // Wait for content to load
    printWindow.onload = () => {
      // Print
      printWindow.focus();
      printWindow.print();
      
      // Close window after printing (with delay to ensure print dialog appears)
      setTimeout(() => {
        printWindow.close();
      }, 100);
    };
  }

  /**
   * Generate receipt HTML
   */
  private generateReceiptHTML(receipt: Receipt, settings: ReceiptSettings): string {
    const width = settings.paperSize === 'A4' ? '210mm' : settings.paperSize;
    const fontSize = settings.fontSize === 'small' ? '10px' : 
                     settings.fontSize === 'large' ? '14px' : '12px';

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <title>Receipt ${receipt.receiptNumber}</title>
        <style>
          @page {
            size: ${width} auto;
            margin: 0;
          }
          
          * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
          }
          
          body {
            font-family: 'Courier New', monospace;
            font-size: ${fontSize};
            line-height: 1.4;
            padding: 10mm;
            width: ${width};
            background: white;
          }
          
          .receipt {
            width: 100%;
          }
          
          .header {
            text-align: center;
            margin-bottom: 15px;
            padding-bottom: 10px;
            border-bottom: 2px dashed #000;
          }
          
          .logo {
            max-width: 150px;
            margin-bottom: 10px;
          }
          
          .company-name {
            font-size: 1.4em;
            font-weight: bold;
            margin-bottom: 5px;
          }
          
          .company-info {
            font-size: 0.9em;
            line-height: 1.3;
          }
          
          .receipt-info {
            margin-bottom: 15px;
            padding-bottom: 10px;
            border-bottom: 1px dashed #000;
          }
          
          .info-row {
            display: flex;
            justify-content: space-between;
            margin-bottom: 3px;
          }
          
          .items-table {
            width: 100%;
            margin-bottom: 15px;
            border-bottom: 1px dashed #000;
          }
          
          .items-header {
            font-weight: bold;
            border-bottom: 1px solid #000;
            padding-bottom: 5px;
            margin-bottom: 5px;
            display: grid;
            grid-template-columns: 3fr 1fr 1fr 1fr;
            gap: 5px;
          }
          
          .item-row {
            display: grid;
            grid-template-columns: 3fr 1fr 1fr 1fr;
            gap: 5px;
            padding: 5px 0;
            align-items: start;
          }
          
          .item-name {
            font-weight: 500;
          }
          
          .item-sku {
            font-size: 0.85em;
            color: #666;
          }
          
          .text-right {
            text-align: right;
          }
          
          .totals {
            margin-bottom: 15px;
            padding-bottom: 10px;
            border-bottom: 2px dashed #000;
          }
          
          .total-row {
            display: flex;
            justify-content: space-between;
            margin-bottom: 5px;
            padding: 2px 0;
          }
          
          .total-row.grand-total {
            font-size: 1.2em;
            font-weight: bold;
            border-top: 2px solid #000;
            padding-top: 8px;
            margin-top: 8px;
          }
          
          .payment-info {
            margin-bottom: 15px;
            padding-bottom: 10px;
            border-bottom: 1px dashed #000;
          }
          
          .footer {
            text-align: center;
            margin-top: 15px;
          }
          
          .footer-message {
            white-space: pre-line;
            margin-bottom: 10px;
          }
          
          .barcode {
            margin: 15px auto;
            text-align: center;
          }
          
          .barcode-text {
            font-size: 0.85em;
            margin-top: 5px;
          }
          
          @media print {
            body {
              width: ${width};
            }
            
            .no-print {
              display: none;
            }
          }
        </style>
      </head>
      <body>
        <div class="receipt">
          <!-- Header -->
          <div class="header">
            ${receipt.showLogo && receipt.companyLogo ? 
              `<img src="${receipt.companyLogo}" alt="Logo" class="logo">` : ''}
            ${settings.showCompanyName ? 
              `<div class="company-name">${receipt.companyName}</div>` : ''}
            <div class="company-info">
              ${settings.showAddress ? `${receipt.companyAddress}<br>` : ''}
              ${settings.showPhone ? `Tel: ${receipt.companyPhone}<br>` : ''}
              ${settings.showEmail ? `Email: ${receipt.companyEmail}<br>` : ''}
              ${settings.showTaxId && receipt.companyTaxId ? 
                `TIN: ${receipt.companyTaxId}<br>` : ''}
            </div>
            <div style="margin-top: 8px; font-weight: bold;">
              ${receipt.locationName}
            </div>
          </div>

          <!-- Receipt Info -->
          <div class="receipt-info">
            <div class="info-row">
              <span>Receipt No:</span>
              <strong>${receipt.receiptNumber}</strong>
            </div>
            <div class="info-row">
              <span>Sale No:</span>
              <span>${receipt.saleNumber}</span>
            </div>
            <div class="info-row">
              <span>Date:</span>
              <span>${this.formatDateTime(receipt.receiptDate)}</span>
            </div>
            ${receipt.customerName ? `
              <div class="info-row">
                <span>Customer:</span>
                <span>${receipt.customerName}</span>
              </div>
            ` : ''}
            ${settings.showServedBy ? `
              <div class="info-row">
                <span>Cashier:</span>
                <span>${receipt.cashier}</span>
              </div>
            ` : ''}
          </div>

          <!-- Items -->
          <div class="items-table">
            <div class="items-header">
              <div>Item</div>
              <div class="text-right">Qty</div>
              <div class="text-right">Price</div>
              <div class="text-right">Total</div>
            </div>
            ${receipt.items.map(item => `
              <div class="item-row">
                <div>
                  <div class="item-name">${item.name}</div>
                  ${settings.showSKU ? 
                    `<div class="item-sku">${item.sku}</div>` : ''}
                </div>
                <div class="text-right">${item.quantity}</div>
                <div class="text-right">${this.formatCurrency(item.unitPrice)}</div>
                <div class="text-right">${this.formatCurrency(item.total)}</div>
              </div>
              ${settings.showDiscounts && item.discount > 0 ? `
                <div style="padding-left: 20px; color: #d32f2f; font-size: 0.9em;">
                  Discount: -${this.formatCurrency(item.discount)}
                </div>
              ` : ''}
            `).join('')}
          </div>

          <!-- Totals -->
          <div class="totals">
            <div class="total-row">
              <span>Subtotal:</span>
              <span>${this.formatCurrency(receipt.subtotal)}</span>
            </div>
            ${receipt.discount > 0 ? `
              <div class="total-row" style="color: #d32f2f;">
                <span>Discount:</span>
                <span>-${this.formatCurrency(receipt.discount)}</span>
              </div>
            ` : ''}
            ${settings.showTaxBreakdown ? `
              <div class="total-row">
                <span>Tax (${receipt.taxRate}%):</span>
                <span>${this.formatCurrency(receipt.tax)}</span>
              </div>
            ` : ''}
            <div class="total-row grand-total">
              <span>TOTAL:</span>
              <span>${this.formatCurrency(receipt.total)}</span>
            </div>
          </div>

          <!-- Payment Info -->
          <div class="payment-info">
            ${receipt.paymentLines.length === 1 ? `
              <div class="total-row">
                <span>Payment Method:</span>
                <strong>${receipt.paymentMethod}</strong>
              </div>
              ${receipt.tendered !== undefined ? `
                <div class="total-row">
                  <span>Tendered:</span>
                  <span>${this.formatCurrency(receipt.tendered)}</span>
                </div>
                <div class="total-row">
                  <span>Change:</span>
                  <strong>${this.formatCurrency(receipt.change || 0)}</strong>
                </div>
              ` : ''}
            ` : `
              <div style="font-weight: bold; margin-bottom: 5px;">Split Payment:</div>
              ${receipt.paymentLines.map(line => `
                <div class="total-row">
                  <span>${this.formatPaymentMethod(line.method)}:</span>
                  <span>${this.formatCurrency(line.amount)}</span>
                </div>
                ${line.reference ? `
                  <div style="padding-left: 20px; font-size: 0.85em;">
                    Ref: ${line.reference}
                  </div>
                ` : ''}
              `).join('')}
            `}
          </div>

          <!-- Footer -->
          <div class="footer">
            ${settings.showFooterMessage ? `
              <div class="footer-message">${receipt.footerMessage || ''}</div>
            ` : ''}
            
            ${receipt.showBarcode ? `
              <div class="barcode">
                <svg class="barcode-svg" width="200" height="50"></svg>
                <div class="barcode-text">${receipt.receiptNumber}</div>
              </div>
            ` : ''}
            
            <div style="font-size: 0.85em; margin-top: 10px;">
              Powered by ERP System
            </div>
          </div>
        </div>

        <script>
          // Generate barcode using Code 128
          ${receipt.showBarcode ? this.getBarcodeScript(receipt.receiptNumber) : ''}
        </script>
      </body>
      </html>
    `;
  }

  /**
   * Get barcode generation script
   */
  private getBarcodeScript(code: string): string {
    return `
      // Simple barcode generation (Code 39 style)
      function generateBarcode(text) {
        const svg = document.querySelector('.barcode-svg');
        if (!svg) return;
        
        const width = 200;
        const height = 50;
        const barWidth = 2;
        const gap = 1;
        
        let x = 0;
        for (let i = 0; i < text.length; i++) {
          const char = text.charCodeAt(i);
          const bars = char % 2 === 0 ? 3 : 4;
          
          for (let j = 0; j < bars; j++) {
            const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
            rect.setAttribute('x', x);
            rect.setAttribute('y', '0');
            rect.setAttribute('width', barWidth);
            rect.setAttribute('height', height);
            rect.setAttribute('fill', j % 2 === 0 ? 'black' : 'white');
            svg.appendChild(rect);
            x += barWidth + gap;
          }
          x += gap * 2;
        }
      }
      
      generateBarcode('${code}');
    `;
  }

  /**
   * Get receipt settings
   */
  private async getReceiptSettings(tenantId: string): Promise<ReceiptSettings> {
    // TODO: Get from database
    return { ...this.defaultSettings, tenantId };
  }

  /**
   * Format payment method
   */
  private formatPaymentMethod(method: string): string {
    const methods: Record<string, string> = {
      'CASH': 'Cash',
      'CREDIT_CARD': 'Credit Card',
      'DEBIT_CARD': 'Debit Card',
      'MOBILE_PAYMENT': 'Mobile Payment',
      'CHECK': 'Check',
      'BANK_TRANSFER': 'Bank Transfer',
      'SPLIT': 'Split Payment'
    };
    return methods[method] || method;
  }

  /**
   * Format currency
   */
  private formatCurrency(amount: number): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'PHP',
      minimumFractionDigits: 2
    }).format(amount);
  }

  /**
   * Format date time
   */
  private formatDateTime(date: Date): string {
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    }).format(new Date(date));
  }
}
