import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

export interface InvoiceItem {
  description: string;
  quantity: number;
  price: number;
  total: number;
}

export interface InvoiceParty {
  name: string;
  address?: string;
  phone?: string;
  email?: string;
}

@Component({
  selector: 'lib-print-invoice',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="print-invoice" [id]="printId">
      <div class="invoice-header">
        <div class="logo-section">
          <img *ngIf="logo" [src]="logo" alt="Logo" class="invoice-logo" />
        </div>
        <div class="invoice-title-section">
          <h1>INVOICE</h1>
        </div>
        <div class="invoice-details">
          <p><strong>Invoice #:</strong> {{ invoiceNumber }}</p>
          <p><strong>Date:</strong> {{ invoiceDate | date: 'mediumDate' }}</p>
          <p *ngIf="dueDate"><strong>Due Date:</strong> {{ dueDate | date: 'mediumDate' }}</p>
        </div>
      </div>

      <div class="invoice-parties">
        <div class="invoice-from">
          <h3>From:</h3>
          <p><strong>{{ from.name }}</strong></p>
          <p *ngIf="from.address">{{ from.address }}</p>
          <p *ngIf="from.phone">Phone: {{ from.phone }}</p>
          <p *ngIf="from.email">Email: {{ from.email }}</p>
        </div>
        <div class="invoice-to">
          <h3>To:</h3>
          <p><strong>{{ to.name }}</strong></p>
          <p *ngIf="to.address">{{ to.address }}</p>
          <p *ngIf="to.phone">Phone: {{ to.phone }}</p>
          <p *ngIf="to.email">Email: {{ to.email }}</p>
        </div>
      </div>

      <table class="invoice-items">
        <thead>
          <tr>
            <th>Description</th>
            <th class="text-center">Quantity</th>
            <th class="text-right">Price</th>
            <th class="text-right">Total</th>
          </tr>
        </thead>
        <tbody>
          <tr *ngFor="let item of items">
            <td>{{ item.description }}</td>
            <td class="text-center">{{ item.quantity }}</td>
            <td class="text-right">\${{ item.price | number: '1.2-2' }}</td>
            <td class="text-right">\${{ item.total | number: '1.2-2' }}</td>
          </tr>
        </tbody>
      </table>

      <div class="invoice-totals">
        <div class="totals-row">
          <span>Subtotal:</span>
          <span>\${{ subtotal | number: '1.2-2' }}</span>
        </div>
        <div class="totals-row" *ngIf="discount">
          <span>Discount:</span>
          <span>-\${{ discount | number: '1.2-2' }}</span>
        </div>
        <div class="totals-row" *ngIf="tax">
          <span>Tax:</span>
          <span>\${{ tax | number: '1.2-2' }}</span>
        </div>
        <div class="totals-row total">
          <span><strong>Total:</strong></span>
          <span><strong>\${{ total | number: '1.2-2' }}</strong></span>
        </div>
      </div>

      <div *ngIf="notes" class="invoice-notes">
        <h4>Notes:</h4>
        <p>{{ notes }}</p>
      </div>

      <div *ngIf="terms" class="invoice-terms">
        <h4>Terms & Conditions:</h4>
        <p>{{ terms }}</p>
      </div>
    </div>
  `,
  styles: [`
    .print-invoice {
      padding: 20px;
      background: white;
      max-width: 800px;
      margin: 0 auto;
    }

    .invoice-header {
      display: grid;
      grid-template-columns: 1fr 1fr 1fr;
      align-items: start;
      margin-bottom: 30px;
      padding-bottom: 20px;
      border-bottom: 2px solid #333;
    }

    .logo-section {
      text-align: left;
    }

    .invoice-logo {
      max-width: 150px;
      max-height: 80px;
    }

    .invoice-title-section {
      text-align: center;
    }

    .invoice-title-section h1 {
      margin: 0;
      font-size: 36px;
      color: #333;
    }

    .invoice-details {
      text-align: right;
      font-size: 14px;
    }

    .invoice-details p {
      margin: 5px 0;
    }

    .invoice-parties {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 30px;
      margin-bottom: 30px;
    }

    .invoice-from, .invoice-to {
      padding: 15px;
      background-color: #f9f9f9;
      border-radius: 5px;
    }

    .invoice-from h3, .invoice-to h3 {
      margin-top: 0;
      margin-bottom: 10px;
      color: #333;
      font-size: 16px;
    }

    .invoice-from p, .invoice-to p {
      margin: 5px 0;
      font-size: 14px;
    }

    .invoice-items {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 20px;
    }

    .invoice-items th,
    .invoice-items td {
      padding: 12px;
      border: 1px solid #ddd;
    }

    .invoice-items th {
      background-color: #333;
      color: white;
      font-weight: bold;
      text-align: left;
    }

    .invoice-items tbody tr:nth-child(even) {
      background-color: #f9f9f9;
    }

    .text-center {
      text-align: center;
    }

    .text-right {
      text-align: right;
    }

    .invoice-totals {
      margin-left: auto;
      width: 300px;
      margin-top: 20px;
    }

    .totals-row {
      display: flex;
      justify-content: space-between;
      padding: 10px;
      border-bottom: 1px solid #ddd;
    }

    .totals-row.total {
      background-color: #f5f5f5;
      font-size: 18px;
      border-top: 2px solid #333;
      border-bottom: 2px solid #333;
      margin-top: 10px;
    }

    .invoice-notes,
    .invoice-terms {
      margin-top: 30px;
      padding: 15px;
      background-color: #f9f9f9;
      border-left: 4px solid #333;
    }

    .invoice-notes h4,
    .invoice-terms h4 {
      margin-top: 0;
      margin-bottom: 10px;
      font-size: 16px;
    }

    .invoice-notes p,
    .invoice-terms p {
      margin: 0;
      font-size: 14px;
      line-height: 1.6;
    }

    @media print {
      .print-invoice {
        padding: 0;
      }

      .invoice-items tbody tr:nth-child(even) {
        background-color: #f5f5f5 !important;
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
      }

      .invoice-items th {
        background-color: #333 !important;
        color: white !important;
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
      }
    }
  `]
})
export class PrintInvoiceComponent {
  @Input() printId: string = 'print-invoice';
  @Input() invoiceNumber: string = '';
  @Input() invoiceDate: Date = new Date();
  @Input() dueDate?: Date;
  @Input() logo?: string;
  @Input() from!: InvoiceParty;
  @Input() to!: InvoiceParty;
  @Input() items: InvoiceItem[] = [];
  @Input() subtotal: number = 0;
  @Input() tax?: number;
  @Input() discount?: number;
  @Input() total: number = 0;
  @Input() notes?: string;
  @Input() terms?: string;
}
