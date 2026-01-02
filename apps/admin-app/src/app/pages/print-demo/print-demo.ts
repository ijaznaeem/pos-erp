import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { inject } from '@angular/core';
import { PrintService } from '@admin-theme/shared/print';
import { 
  PrintReportComponent, 
  PrintInvoiceComponent, 
  PrintTableComponent,
  InvoiceItem,
  InvoiceParty
} from '@admin-theme/shared/print';

@Component({
  selector: 'app-print-demo',
  standalone: true,
  imports: [CommonModule, PrintReportComponent, PrintInvoiceComponent, PrintTableComponent],
  templateUrl: './print-demo.html',
  styleUrl: './print-demo.css',
})
export class PrintDemo {
  // Sample data for demonstrations
  sampleTableData = [
    { id: 1, name: 'John Doe', email: 'john@example.com', role: 'Admin', status: 'Active' },
    { id: 2, name: 'Jane Smith', email: 'jane@example.com', role: 'Manager', status: 'Active' },
    { id: 3, name: 'Bob Johnson', email: 'bob@example.com', role: 'Editor', status: 'Inactive' },
    { id: 4, name: 'Alice Brown', email: 'alice@example.com', role: 'Viewer', status: 'Active' },
    { id: 5, name: 'Charlie Wilson', email: 'charlie@example.com', role: 'Editor', status: 'Active' }
  ];

  tableColumns = [
    { key: 'id', header: 'ID' },
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'role', header: 'Role' },
    { key: 'status', header: 'Status' }
  ];

  invoiceFrom: InvoiceParty = {
    name: 'Acme Corporation',
    address: '123 Business St, Suite 100, New York, NY 10001',
    phone: '+1 (555) 123-4567',
    email: 'billing@acmecorp.com'
  };

  invoiceTo: InvoiceParty = {
    name: 'Tech Solutions Inc.',
    address: '456 Enterprise Ave, San Francisco, CA 94102',
    phone: '+1 (555) 987-6543',
    email: 'accounts@techsolutions.com'
  };

  invoiceItems: InvoiceItem[] = [
    { description: 'Web Development Services', quantity: 40, price: 150, total: 6000 },
    { description: 'UI/UX Design', quantity: 20, price: 120, total: 2400 },
    { description: 'SEO Optimization', quantity: 10, price: 100, total: 1000 },
    { description: 'Hosting & Maintenance (Annual)', quantity: 1, price: 1200, total: 1200 }
  ];

  invoiceSubtotal = 10600;
  invoiceTax = 1060; // 10%
  invoiceDiscount = 500;
  invoiceTotal = 11160;

  currentDate = new Date();
  dueDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

  private printService = inject(PrintService);

  // Print simple table
  printSimpleTable(): void {
    this.printService.printTable(this.sampleTableData, this.tableColumns, {
      title: 'User List Report',
      orientation: 'landscape'
    });
  }

  // Print report using component
  printReportComponent(): void {
    this.printService.printElement('report-component', {
      title: 'Monthly User Activity Report',
      orientation: 'portrait'
    });
  }

  // Print invoice using component
  printInvoiceComponent(): void {
    this.printService.printElement('invoice-component', {
      title: 'Invoice INV-2024-001',
      orientation: 'portrait'
    });
  }

  // Print table using component
  printTableComponent(): void {
    this.printService.printElement('table-component', {
      title: 'Users Table',
      orientation: 'landscape'
    });
  }

  // Print custom report using service
  printCustomReport(): void {
    const reportContent = `
      <h2>Sales Performance Report</h2>
      <p><strong>Period:</strong> Q4 2024</p>
      
      <div style="margin: 20px 0;">
        <h3>Summary</h3>
        <ul>
          <li>Total Sales: $125,000</li>
          <li>Total Orders: 450</li>
          <li>Average Order Value: $278</li>
          <li>Customer Satisfaction: 4.8/5</li>
        </ul>
      </div>

      <table>
        <thead>
          <tr>
            <th>Month</th>
            <th>Sales</th>
            <th>Orders</th>
            <th>Growth</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>October</td>
            <td>$38,500</td>
            <td>142</td>
            <td>+12%</td>
          </tr>
          <tr>
            <td>November</td>
            <td>$42,200</td>
            <td>156</td>
            <td>+15%</td>
          </tr>
          <tr>
            <td>December</td>
            <td>$44,300</td>
            <td>152</td>
            <td>+8%</td>
          </tr>
        </tbody>
      </table>
    `;

    this.printService.printReport({
      title: 'Sales Performance Report',
      subtitle: 'Q4 2024 Analysis',
      content: reportContent,
      footer: 'Confidential - Internal Use Only',
      logo: 'assets/images/logos/logo-big.png'
    }, {
      orientation: 'portrait',
      pageSize: 'A4'
    });
  }

  // Print invoice using service
  printInvoiceService(): void {
    this.printService.printInvoice({
      invoiceNumber: 'INV-2024-001',
      date: new Date().toLocaleDateString(),
      dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toLocaleDateString(),
      from: this.invoiceFrom,
      to: this.invoiceTo,
      items: this.invoiceItems,
      subtotal: this.invoiceSubtotal,
      tax: this.invoiceTax,
      discount: this.invoiceDiscount,
      total: this.invoiceTotal,
      notes: 'Payment is due within 30 days. Please include invoice number with payment.',
      logo: 'assets/images/logos/logo-big.png'
    });
  }
}
