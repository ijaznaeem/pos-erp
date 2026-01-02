import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-reports',
  imports: [CommonModule],
  templateUrl: './reports.html',
  styleUrl: './reports.css',
})
export class Reports {
  Math = Math;
  
  reports = [
    { 
      id: 1, 
      title: 'User Activity Report', 
      description: 'Detailed report of user login activities and session durations', 
      icon: 'bi-person-check',
      color: 'primary',
      lastGenerated: new Date(Date.now() - 2 * 60 * 60 * 1000)
    },
    { 
      id: 2, 
      title: 'System Usage Report', 
      description: 'Overview of system resources and feature usage statistics', 
      icon: 'bi-graph-up',
      color: 'success',
      lastGenerated: new Date(Date.now() - 24 * 60 * 60 * 1000)
    },
    { 
      id: 3, 
      title: 'Menu Access Report', 
      description: 'Analysis of menu item access patterns by user groups', 
      icon: 'bi-list-ul',
      color: 'info',
      lastGenerated: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000)
    },
    { 
      id: 4, 
      title: 'User Groups Report', 
      description: 'Summary of user group memberships and permissions', 
      icon: 'bi-people-fill',
      color: 'warning',
      lastGenerated: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
    },
    { 
      id: 5, 
      title: 'Error Log Report', 
      description: 'System errors and exceptions with timestamps', 
      icon: 'bi-exclamation-triangle',
      color: 'danger',
      lastGenerated: new Date(Date.now() - 1 * 60 * 60 * 1000)
    },
    { 
      id: 6, 
      title: 'Performance Report', 
      description: 'Application performance metrics and response times', 
      icon: 'bi-speedometer2',
      color: 'secondary',
      lastGenerated: new Date(Date.now() - 12 * 60 * 60 * 1000)
    }
  ];

  generateReport(reportId: number): void {
    const report = this.reports.find(r => r.id === reportId);
    if (report) {
      report.lastGenerated = new Date();
      alert(`Generating ${report.title}...`);
    }
  }

  downloadReport(reportId: number, format: string): void {
    const report = this.reports.find(r => r.id === reportId);
    if (report) {
      alert(`Downloading ${report.title} as ${format.toUpperCase()}...`);
    }
  }

  scheduleReport(reportId: number): void {
    const report = this.reports.find(r => r.id === reportId);
    if (report) {
      alert(`Schedule report feature for ${report.title} - Coming soon!`);
    }
  }
}
