import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'lib-print-report',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="print-report" [id]="printId">
      <div class="report-header">
        <img *ngIf="logo" [src]="logo" alt="Logo" class="report-logo" />
        <h1 class="report-title">{{ title }}</h1>
        <p *ngIf="subtitle" class="report-subtitle">{{ subtitle }}</p>
        <p class="report-date">Generated: {{ generatedDate | date: 'medium' }}</p>
      </div>

      <div class="report-content">
        <ng-content></ng-content>
      </div>

      <div *ngIf="footer" class="report-footer">
        {{ footer }}
      </div>
    </div>
  `,
  styles: [`
    .print-report {
      padding: 20px;
      background: white;
    }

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
      font-size: 28px;
    }

    .report-subtitle {
      color: #666;
      font-size: 18px;
      margin: 5px 0;
    }

    .report-date {
      color: #999;
      font-size: 14px;
      margin: 5px 0;
    }

    .report-content {
      margin: 20px 0;
      min-height: 200px;
    }

    .report-footer {
      margin-top: 30px;
      padding-top: 20px;
      border-top: 1px solid #ddd;
      text-align: center;
      color: #666;
      font-size: 12px;
    }

    @media print {
      .print-report {
        padding: 0;
      }
    }
  `]
})
export class PrintReportComponent {
  @Input() printId: string = 'print-report';
  @Input() title: string = '';
  @Input() subtitle?: string;
  @Input() logo?: string;
  @Input() footer?: string;
  @Input() generatedDate: Date = new Date();
}
