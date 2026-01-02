import { Injectable } from '@angular/core';

export interface PrintOptions {
  title?: string;
  pageSize?: 'A4' | 'Letter' | 'Legal';
  orientation?: 'portrait' | 'landscape';
  margins?: {
    top?: string;
    right?: string;
    bottom?: string;
    left?: string;
  };
}

@Injectable({
  providedIn: 'root'
})
export class PrintService {
  private printWindow: Window | null = null;

  /**
   * Print HTML content with custom options
   */
  printContent(content: string, options: PrintOptions = {}): void {
    const printOptions = this.getDefaultOptions(options);
    const printHtml = this.buildPrintHtml(content, printOptions);
    
    this.openPrintWindow(printHtml);
  }

  /**
   * Print an element by selector
   */
  printElement(elementId: string, options: PrintOptions = {}): void {
    const element = document.getElementById(elementId);
    if (!element) {
      console.error(`Element with id '${elementId}' not found`);
      return;
    }

    const content = element.innerHTML;
    this.printContent(content, options);
  }

  /**
   * Print HTML table with custom styling
   */
  printTable(tableData: any[], columns: { key: string; header: string }[], options: PrintOptions = {}): void {
    let tableHtml = '<table class="print-table">';
    
    // Header
    tableHtml += '<thead><tr>';
    columns.forEach(col => {
      tableHtml += `<th>${col.header}</th>`;
    });
    tableHtml += '</tr></thead>';
    
    // Body
    tableHtml += '<tbody>';
    tableData.forEach(row => {
      tableHtml += '<tr>';
      columns.forEach(col => {
        const value = row[col.key] !== undefined ? row[col.key] : '';
        tableHtml += `<td>${value}</td>`;
      });
      tableHtml += '</tr>';
    });
    tableHtml += '</tbody></table>';
    
    this.printContent(tableHtml, options);
  }

  /**
   * Print report with header and footer
   */
  printReport(data: {
    title: string;
    subtitle?: string;
    content: string;
    footer?: string;
    logo?: string;
  }, options: PrintOptions = {}): void {
    const reportHtml = `
      <div class="report-header">
        ${data.logo ? `<img src="${data.logo}" alt="Logo" class="report-logo" />` : ''}
        <h1 class="report-title">${data.title}</h1>
        ${data.subtitle ? `<p class="report-subtitle">${data.subtitle}</p>` : ''}
        <p class="report-date">Generated: ${new Date().toLocaleString()}</p>
      </div>
      <div class="report-content">
        ${data.content}
      </div>
      ${data.footer ? `<div class="report-footer">${data.footer}</div>` : ''}
    `;
    
    this.printContent(reportHtml, { ...options, title: data.title });
  }

  /**
   * Print invoice with detailed layout
   */
  printInvoice(invoice: {
    invoiceNumber: string;
    date: string;
    dueDate?: string;
    from: {
      name: string;
      address?: string;
      phone?: string;
      email?: string;
    };
    to: {
      name: string;
      address?: string;
      phone?: string;
      email?: string;
    };
    items: Array<{
      description: string;
      quantity: number;
      price: number;
      total: number;
    }>;
    subtotal: number;
    tax?: number;
    discount?: number;
    total: number;
    notes?: string;
    logo?: string;
  }, options: PrintOptions = {}): void {
    const invoiceHtml = `
      <div class="invoice-container">
        <div class="invoice-header">
          ${invoice.logo ? `<img src="${invoice.logo}" alt="Logo" class="invoice-logo" />` : ''}
          <h1>INVOICE</h1>
          <div class="invoice-details">
            <p><strong>Invoice #:</strong> ${invoice.invoiceNumber}</p>
            <p><strong>Date:</strong> ${invoice.date}</p>
            ${invoice.dueDate ? `<p><strong>Due Date:</strong> ${invoice.dueDate}</p>` : ''}
          </div>
        </div>

        <div class="invoice-parties">
          <div class="invoice-from">
            <h3>From:</h3>
            <p><strong>${invoice.from.name}</strong></p>
            ${invoice.from.address ? `<p>${invoice.from.address}</p>` : ''}
            ${invoice.from.phone ? `<p>Phone: ${invoice.from.phone}</p>` : ''}
            ${invoice.from.email ? `<p>Email: ${invoice.from.email}</p>` : ''}
          </div>
          <div class="invoice-to">
            <h3>To:</h3>
            <p><strong>${invoice.to.name}</strong></p>
            ${invoice.to.address ? `<p>${invoice.to.address}</p>` : ''}
            ${invoice.to.phone ? `<p>Phone: ${invoice.to.phone}</p>` : ''}
            ${invoice.to.email ? `<p>Email: ${invoice.to.email}</p>` : ''}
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
            ${invoice.items.map(item => `
              <tr>
                <td>${item.description}</td>
                <td class="text-center">${item.quantity}</td>
                <td class="text-right">$${item.price.toFixed(2)}</td>
                <td class="text-right">$${item.total.toFixed(2)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>

        <div class="invoice-totals">
          <div class="totals-row">
            <span>Subtotal:</span>
            <span>$${invoice.subtotal.toFixed(2)}</span>
          </div>
          ${invoice.discount ? `
            <div class="totals-row">
              <span>Discount:</span>
              <span>-$${invoice.discount.toFixed(2)}</span>
            </div>
          ` : ''}
          ${invoice.tax ? `
            <div class="totals-row">
              <span>Tax:</span>
              <span>$${invoice.tax.toFixed(2)}</span>
            </div>
          ` : ''}
          <div class="totals-row total">
            <span><strong>Total:</strong></span>
            <span><strong>$${invoice.total.toFixed(2)}</strong></span>
          </div>
        </div>

        ${invoice.notes ? `
          <div class="invoice-notes">
            <h4>Notes:</h4>
            <p>${invoice.notes}</p>
          </div>
        ` : ''}
      </div>
    `;
    
    this.printContent(invoiceHtml, { ...options, title: `Invoice ${invoice.invoiceNumber}` });
  }

  private getDefaultOptions(options: PrintOptions): Required<PrintOptions> {
    return {
      title: options.title || 'Print Document',
      pageSize: options.pageSize || 'A4',
      orientation: options.orientation || 'portrait',
      margins: {
        top: options.margins?.top || '20mm',
        right: options.margins?.right || '20mm',
        bottom: options.margins?.bottom || '20mm',
        left: options.margins?.left || '20mm'
      }
    };
  }

  private buildPrintHtml(content: string, options: Required<PrintOptions>): string {
    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="UTF-8">
          <title>${options.title}</title>
          <style>
            @page {
              size: ${options.pageSize} ${options.orientation};
              margin: ${options.margins.top} ${options.margins.right} ${options.margins.bottom} ${options.margins.left};
            }

            * {
              box-sizing: border-box;
            }

            body {
              font-family: Arial, sans-serif;
              font-size: 12pt;
              line-height: 1.6;
              color: #333;
              margin: 0;
              padding: 20px;
            }

            h1, h2, h3, h4, h5, h6 {
              margin-top: 0;
              color: #000;
            }

            h1 { font-size: 24pt; margin-bottom: 10px; }
            h2 { font-size: 20pt; margin-bottom: 8px; }
            h3 { font-size: 16pt; margin-bottom: 6px; }

            table {
              width: 100%;
              border-collapse: collapse;
              margin: 20px 0;
            }

            th, td {
              padding: 10px;
              border: 1px solid #ddd;
              text-align: left;
            }

            th {
              background-color: #f5f5f5;
              font-weight: bold;
            }

            .text-center { text-align: center; }
            .text-right { text-align: right; }
            .text-left { text-align: left; }

            /* Report Styles */
            .report-header {
              text-align: center;
              margin-bottom: 30px;
              padding-bottom: 20px;
              border-bottom: 2px solid #333;
            }

            .report-logo {
              max-width: 150px;
              max-height: 80px;
              margin-bottom: 10px;
            }

            .report-title {
              margin: 10px 0;
              color: #000;
            }

            .report-subtitle {
              color: #666;
              font-size: 14pt;
              margin: 5px 0;
            }

            .report-date {
              color: #999;
              font-size: 10pt;
              margin: 5px 0;
            }

            .report-content {
              margin: 20px 0;
            }

            .report-footer {
              margin-top: 30px;
              padding-top: 20px;
              border-top: 1px solid #ddd;
              text-align: center;
              color: #666;
              font-size: 10pt;
            }

            /* Invoice Styles */
            .invoice-container {
              max-width: 800px;
              margin: 0 auto;
            }

            .invoice-header {
              display: flex;
              justify-content: space-between;
              align-items: flex-start;
              margin-bottom: 30px;
              padding-bottom: 20px;
              border-bottom: 2px solid #333;
            }

            .invoice-logo {
              max-width: 150px;
              max-height: 80px;
            }

            .invoice-header h1 {
              margin: 0;
              font-size: 36pt;
            }

            .invoice-details {
              text-align: right;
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
              font-size: 14pt;
            }

            .invoice-items {
              margin-bottom: 20px;
            }

            .invoice-items th {
              background-color: #333;
              color: white;
            }

            .invoice-totals {
              margin-left: auto;
              width: 300px;
              margin-top: 20px;
            }

            .totals-row {
              display: flex;
              justify-content: space-between;
              padding: 8px;
              border-bottom: 1px solid #ddd;
            }

            .totals-row.total {
              background-color: #f5f5f5;
              font-size: 14pt;
              border-top: 2px solid #333;
              border-bottom: 2px solid #333;
              margin-top: 10px;
            }

            .invoice-notes {
              margin-top: 30px;
              padding: 15px;
              background-color: #f9f9f9;
              border-left: 4px solid #333;
            }

            .invoice-notes h4 {
              margin-top: 0;
            }

            /* Print-specific styles */
            @media print {
              body {
                padding: 0;
              }

              .no-print {
                display: none !important;
              }

              a {
                text-decoration: none;
                color: #000;
              }

              table {
                page-break-inside: avoid;
              }

              tr {
                page-break-inside: avoid;
                page-break-after: auto;
              }

              thead {
                display: table-header-group;
              }

              tfoot {
                display: table-footer-group;
              }
            }
          </style>
        </head>
        <body>
          ${content}
        </body>
      </html>
    `;
  }

  private openPrintWindow(html: string): void {
    // Create a hidden iframe for printing
    const iframe = document.createElement('iframe');
    iframe.style.position = 'absolute';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = 'none';
    
    document.body.appendChild(iframe);
    
    const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document;
    
    if (iframeDoc) {
      iframeDoc.open();
      iframeDoc.write(html);
      iframeDoc.close();
      
      // Wait for content to load, then print
      iframe.contentWindow?.addEventListener('load', () => {
        setTimeout(() => {
          iframe.contentWindow?.print();
          
          // Remove iframe after printing
          setTimeout(() => {
            document.body.removeChild(iframe);
          }, 100);
        }, 250);
      });
    }
  }

  /**
   * Export content as PDF (requires browser's print to PDF feature)
   */
  exportToPdf(content: string, options: PrintOptions = {}): void {
    this.printContent(content, options);
    // Note: The actual PDF export depends on the browser's "Save as PDF" option in the print dialog
  }
}
