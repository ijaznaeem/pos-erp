# Print Library

A clean and reusable Angular library for printing reports, invoices, and tables with professional formatting.

## Features

- 🖨️ **Print Service**: Programmatic printing with custom options
- 📊 **Report Component**: Print-ready report templates
- 🧾 **Invoice Component**: Professional invoice layouts
- 📋 **Table Component**: Formatted table printing
- 🎨 **Print Styling**: Optimized CSS for print media
- 📄 **Multiple Page Sizes**: Support for A4, Letter, and Legal
- 🔄 **Orientation Control**: Portrait and landscape modes
- ⚙️ **Customizable**: Margins, headers, footers, and more

## Installation

The library is already included in the workspace. Import it in your component:

```typescript
import { PrintService } from '@admin-theme/shared/print';
import { 
  PrintReportComponent, 
  PrintInvoiceComponent, 
  PrintTableComponent 
} from '@admin-theme/shared/print';
```

## Usage

### 1. Print Service

#### Print a Simple Table

```typescript
constructor(private printService: PrintService) {}

printTable() {
  const data = [
    { id: 1, name: 'John Doe', email: 'john@example.com' },
    { id: 2, name: 'Jane Smith', email: 'jane@example.com' }
  ];

  const columns = [
    { key: 'id', header: 'ID' },
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' }
  ];

  this.printService.printTable(data, columns, {
    title: 'User List',
    orientation: 'landscape'
  });
}
```

#### Print a Custom Report

```typescript
printReport() {
  this.printService.printReport({
    title: 'Sales Report',
    subtitle: 'Q4 2024',
    content: '<h2>Summary</h2><p>Total sales: $125,000</p>',
    footer: 'Confidential',
    logo: 'assets/images/logo.png'
  }, {
    pageSize: 'A4',
    orientation: 'portrait'
  });
}
```

#### Print an Invoice

```typescript
printInvoice() {
  this.printService.printInvoice({
    invoiceNumber: 'INV-2024-001',
    date: '2024-01-02',
    dueDate: '2024-02-01',
    from: {
      name: 'Acme Corp',
      address: '123 Business St',
      email: 'billing@acme.com'
    },
    to: {
      name: 'Client Inc',
      address: '456 Client Ave',
      email: 'accounts@client.com'
    },
    items: [
      { description: 'Service 1', quantity: 10, price: 100, total: 1000 },
      { description: 'Service 2', quantity: 5, price: 200, total: 1000 }
    ],
    subtotal: 2000,
    tax: 200,
    total: 2200,
    notes: 'Payment due within 30 days'
  });
}
```

#### Print Any HTML Element

```typescript
printElement() {
  this.printService.printElement('my-element-id', {
    title: 'My Document',
    orientation: 'portrait'
  });
}
```

### 2. Print Components

#### Report Component

```html
<lib-print-report
  printId="my-report"
  title="Monthly Report"
  subtitle="December 2024"
  [logo]="'assets/images/logo.png'"
  footer="© 2024 Company Name">
  
  <h2>Section 1</h2>
  <p>Your report content goes here...</p>
  
  <table>
    <tr><td>Data</td><td>Value</td></tr>
  </table>
</lib-print-report>

<button (click)="printService.printElement('my-report')">
  Print Report
</button>
```

#### Invoice Component

```html
<lib-print-invoice
  printId="my-invoice"
  invoiceNumber="INV-001"
  [invoiceDate]="new Date()"
  [logo]="'assets/images/logo.png'"
  [from]="invoiceFrom"
  [to]="invoiceTo"
  [items]="invoiceItems"
  [subtotal]="1000"
  [tax]="100"
  [total]="1100"
  notes="Payment terms...">
</lib-print-invoice>

<button (click)="printService.printElement('my-invoice')">
  Print Invoice
</button>
```

#### Table Component

```html
<lib-print-table
  printId="my-table"
  title="User List"
  description="Active users"
  [columns]="tableColumns"
  [data]="tableData"
  [showFooter]="true">
</lib-print-table>

<button (click)="printService.printElement('my-table')">
  Print Table
</button>
```

## Print Options

```typescript
interface PrintOptions {
  title?: string;              // Document title
  pageSize?: 'A4' | 'Letter' | 'Legal';  // Page size
  orientation?: 'portrait' | 'landscape'; // Page orientation
  margins?: {
    top?: string;    // e.g., '20mm'
    right?: string;  // e.g., '20mm'
    bottom?: string; // e.g., '20mm'
    left?: string;   // e.g., '20mm'
  };
}
```

## Component Inputs

### PrintReportComponent

- `printId`: Element ID for printing (default: 'print-report')
- `title`: Report title
- `subtitle`: Report subtitle (optional)
- `logo`: Logo URL (optional)
- `footer`: Footer text (optional)
- `generatedDate`: Report generation date

### PrintInvoiceComponent

- `printId`: Element ID for printing (default: 'print-invoice')
- `invoiceNumber`: Invoice number
- `invoiceDate`: Invoice date
- `dueDate`: Due date (optional)
- `logo`: Logo URL (optional)
- `from`: Sender information (InvoiceParty)
- `to`: Recipient information (InvoiceParty)
- `items`: Invoice items array (InvoiceItem[])
- `subtotal`: Subtotal amount
- `tax`: Tax amount (optional)
- `discount`: Discount amount (optional)
- `total`: Total amount
- `notes`: Additional notes (optional)
- `terms`: Terms and conditions (optional)

### PrintTableComponent

- `printId`: Element ID for printing (default: 'print-table')
- `title`: Table title (optional)
- `description`: Table description (optional)
- `columns`: Column definitions ({ key: string; header: string }[])
- `data`: Table data array
- `showFooter`: Show table footer with metadata

## Demo

Visit `/demo/print` to see live examples of all print functionality.

## Best Practices

1. **Use Components for Templates**: Use print components for consistent, reusable layouts
2. **Use Service for Dynamic Content**: Use print service for programmatic, dynamic content
3. **Test Print Preview**: Always test with browser's print preview before final print
4. **Optimize Images**: Use optimized images for faster printing
5. **Consider Page Breaks**: Use `page-break-inside: avoid` for important content
6. **Mobile Friendly**: Components are responsive but optimized for print

## Browser Compatibility

- Chrome/Edge: Full support
- Firefox: Full support
- Safari: Full support
- Print to PDF: Supported in all modern browsers

## Tips

- Use the browser's "Print to PDF" feature to save documents
- Adjust print settings in browser for best results
- Consider landscape orientation for wide tables
- Use A4 for international documents, Letter for US documents

## License

Part of the Admin Theme workspace.
