import { Component, Input } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';

export interface PrintColumn {
  key: string;
  header: string;
}

@Component({
  selector: 'lib-print-table',
  standalone: true,
  imports: [CommonModule, DatePipe],
  template: `
    <div class="print-table-container" [id]="printId">
      @if (title) {
        <h2 class="table-title">{{ title }}</h2>
      }
      @if (description) {
        <p class="table-description">{{ description }}</p>
      }
      
      <table class="print-table">
        <thead>
          <tr>
            @for (column of columns; track column.key) {
              <th>{{ column.header }}</th>
            }
          </tr>
        </thead>
        <tbody>
          @for (row of data; track $index) {
            <tr>
              @for (column of columns; track column.key) {
                <td>{{ getColumnValue(row, column.key) }}</td>
              }
            </tr>
          }
        </tbody>
      </table>

      @if (showFooter) {
        <div class="table-footer">
          <p>Total Records: {{ data.length }}</p>
          <p>Generated: {{ generatedDate | date: 'medium' }}</p>
        </div>
      }
    </div>
  `,
  styles: [`
    .print-table-container {
      padding: 20px;
      background: white;
    }

    .table-title {
      margin: 0 0 10px 0;
      color: #333;
      font-size: 24px;
    }

    .table-description {
      margin: 0 0 20px 0;
      color: #666;
      font-size: 14px;
    }

    .print-table {
      width: 100%;
      border-collapse: collapse;
      margin: 20px 0;
    }

    .print-table th,
    .print-table td {
      padding: 12px;
      border: 1px solid #ddd;
      text-align: left;
    }

    .print-table th {
      background-color: #f5f5f5;
      font-weight: bold;
      color: #333;
    }

    .print-table tbody tr:nth-child(even) {
      background-color: #fafafa;
    }

    .print-table tbody tr:hover {
      background-color: #f0f0f0;
    }

    .table-footer {
      margin-top: 20px;
      padding-top: 15px;
      border-top: 1px solid #ddd;
      font-size: 12px;
      color: #666;
    }

    .table-footer p {
      margin: 5px 0;
    }

    @media print {
      .print-table-container {
        padding: 0;
      }

      .print-table tbody tr:hover {
        background-color: transparent;
      }

      .print-table tbody tr:nth-child(even) {
        background-color: #fafafa !important;
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
      }

      .print-table th {
        background-color: #f5f5f5 !important;
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
      }
    }
  `]
})
export class PrintTableComponent {
  @Input() printId = 'print-table';
  @Input() title?: string;
  @Input() description?: string;
  @Input() columns: PrintColumn[] = [];
  @Input() data: Record<string, unknown>[] = [];
  @Input() showFooter = true;

  generatedDate = new Date();

  getColumnValue(row: Record<string, unknown>, key: string): unknown {
    return row[key] !== undefined ? row[key] : '';
  }
}
