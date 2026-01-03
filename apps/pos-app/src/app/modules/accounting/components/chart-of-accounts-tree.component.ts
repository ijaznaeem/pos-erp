import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ChartOfAccountsService } from '../services/chart-of-accounts.service';
import { AccountHierarchyNode } from '../models/chart-of-accounts.model';
import { AccountCategory } from '../models/account-type.enum';

/**
 * Chart of Accounts Tree View Component
 * Displays hierarchical COA structure with expand/collapse
 */
@Component({
  selector: 'app-chart-of-accounts-tree',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="coa-tree-container">
      <div class="header">
        <h3>Chart of Accounts</h3>
        <div class="actions">
          <button class="btn btn-sm btn-outline-primary" (click)="expandAll()">
            <i class="bi bi-arrows-expand"></i> Expand All
          </button>
          <button class="btn btn-sm btn-outline-primary" (click)="collapseAll()">
            <i class="bi bi-arrows-collapse"></i> Collapse All
          </button>
          <button class="btn btn-sm btn-primary" (click)="addAccount()">
            <i class="bi bi-plus-circle"></i> Add Account
          </button>
        </div>
      </div>

      <div class="filters mb-3">
        <div class="btn-group" role="group">
          <input type="radio" class="btn-check" id="all" name="category" [value]="null" 
                 [(ngModel)]="selectedCategory" (change)="filterByCategory()">
          <label class="btn btn-outline-secondary" for="all">All</label>
          
          <input type="radio" class="btn-check" id="assets" name="category" [value]="'ASSET'" 
                 [(ngModel)]="selectedCategory" (change)="filterByCategory()">
          <label class="btn btn-outline-secondary" for="assets">Assets</label>
          
          <input type="radio" class="btn-check" id="liabilities" name="category" [value]="'LIABILITY'" 
                 [(ngModel)]="selectedCategory" (change)="filterByCategory()">
          <label class="btn btn-outline-secondary" for="liabilities">Liabilities</label>
          
          <input type="radio" class="btn-check" id="equity" name="category" [value]="'EQUITY'" 
                 [(ngModel)]="selectedCategory" (change)="filterByCategory()">
          <label class="btn btn-outline-secondary" for="equity">Equity</label>
          
          <input type="radio" class="btn-check" id="revenue" name="category" [value]="'REVENUE'" 
                 [(ngModel)]="selectedCategory" (change)="filterByCategory()">
          <label class="btn btn-outline-secondary" for="revenue">Revenue</label>
          
          <input type="radio" class="btn-check" id="expenses" name="category" [value]="'EXPENSE'" 
                 [(ngModel)]="selectedCategory" (change)="filterByCategory()">
          <label class="btn btn-outline-secondary" for="expenses">Expenses</label>
        </div>
      </div>

      @if (loading()) {
        <div class="loading text-center py-5">
          <div class="spinner-border text-primary" role="status">
            <span class="visually-hidden">Loading...</span>
          </div>
        </div>
      } @else if (error()) {
        <div class="alert alert-danger">{{ error() }}</div>
      } @else {
        <div class="tree-view">
          @for (node of filteredNodes(); track node.account.id) {
            <div class="tree-node" [class.has-children]="node.hasChildren">
              @if (renderNode(node); as rendered) {
                <div [innerHTML]="rendered"></div>
              }
            </div>
          }
        </div>
      }
    </div>
  `,
  styles: [`
    .coa-tree-container {
      padding: 1.5rem;
      background: white;
      border-radius: 8px;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
    }

    .header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 1.5rem;
    }

    .header h3 {
      margin: 0;
      font-size: 1.5rem;
      font-weight: 600;
    }

    .actions {
      display: flex;
      gap: 0.5rem;
    }

    .filters {
      padding: 1rem;
      background: #f8f9fa;
      border-radius: 6px;
    }

    .tree-view {
      font-family: 'Courier New', monospace;
      font-size: 0.9rem;
    }

    .tree-node {
      margin-bottom: 0.25rem;
    }

    .account-row {
      display: flex;
      align-items: center;
      padding: 0.5rem;
      cursor: pointer;
      border-radius: 4px;
      transition: background-color 0.2s;
    }

    .account-row:hover {
      background-color: #f0f7ff;
    }

    .account-row.header-account {
      font-weight: 600;
      background-color: #e7f3ff;
    }

    .account-row.system-account {
      background-color: #fff3cd;
    }

    .account-row.inactive {
      opacity: 0.5;
      text-decoration: line-through;
    }

    .expand-icon {
      width: 20px;
      text-align: center;
      margin-right: 0.5rem;
      cursor: pointer;
    }

    .account-number {
      font-weight: 600;
      color: #0066cc;
      min-width: 80px;
    }

    .account-name {
      flex: 1;
      margin-left: 1rem;
    }

    .account-balance {
      min-width: 120px;
      text-align: right;
      font-weight: 500;
    }

    .balance-debit {
      color: #28a745;
    }

    .balance-credit {
      color: #dc3545;
    }

    .account-actions {
      margin-left: 1rem;
      display: flex;
      gap: 0.5rem;
      opacity: 0;
      transition: opacity 0.2s;
    }

    .account-row:hover .account-actions {
      opacity: 1;
    }

    .badge {
      font-size: 0.7rem;
      margin-left: 0.5rem;
    }
  `]
})
export class ChartOfAccountsTreeComponent implements OnInit {
  private coaService = inject(ChartOfAccountsService);

  // Signals
  loading = signal(true);
  error = signal<string | null>(null);
  nodes = signal<AccountHierarchyNode[]>([]);
  filteredNodes = signal<AccountHierarchyNode[]>([]);
  expandedNodes = signal<Set<string>>(new Set());
  
  selectedCategory: AccountCategory | null = null;

  async ngOnInit() {
    await this.loadAccounts();
  }

  async loadAccounts() {
    try {
      this.loading.set(true);
      this.error.set(null);
      
      // TODO: Get tenant ID from auth service
      const tenantId = 'tenant-123';
      const hierarchy = await this.coaService.getAccountHierarchy(tenantId);
      
      this.nodes.set(hierarchy);
      this.filteredNodes.set(hierarchy);
    } catch (err) {
      this.error.set('Failed to load chart of accounts');
      console.error(err);
    } finally {
      this.loading.set(false);
    }
  }

  renderNode(node: AccountHierarchyNode, level = 0): string {
    const indent = '&nbsp;&nbsp;&nbsp;&nbsp;'.repeat(level);
    const isExpanded = this.expandedNodes().has(node.account.id);
    const expandIcon = node.hasChildren 
      ? (isExpanded ? '▼' : '▶') 
      : '&nbsp;&nbsp;';

    const rowClass = [
      'account-row',
      node.account.accountLevel === 'HEADER' ? 'header-account' : '',
      node.account.isSystemAccount ? 'system-account' : '',
      !node.account.isActive ? 'inactive' : ''
    ].filter(Boolean).join(' ');

    const balance = this.formatBalance(node.account);

    let html = `
      <div class="${rowClass}">
        ${indent}
        <span class="expand-icon" onclick="toggleNode('${node.account.id}')">
          ${expandIcon}
        </span>
        <span class="account-number">${node.account.accountNumber}</span>
        <span class="account-name">${node.account.accountName}</span>
        ${balance}
        ${node.account.isSystemAccount ? '<span class="badge bg-warning">System</span>' : ''}
        ${!node.account.isActive ? '<span class="badge bg-secondary">Inactive</span>' : ''}
        <div class="account-actions">
          <button class="btn btn-sm btn-link" title="Edit">
            <i class="bi bi-pencil"></i>
          </button>
          ${!node.account.isSystemAccount ? `
            <button class="btn btn-sm btn-link text-danger" title="Delete">
              <i class="bi bi-trash"></i>
            </button>
          ` : ''}
        </div>
      </div>
    `;

    if (isExpanded && node.children.length > 0) {
      for (const child of node.children) {
        html += this.renderNode(child, level + 1);
      }
    }

    return html;
  }

  formatBalance(account: any): string {
    if (account.currentBalance === 0) {
      return '<span class="account-balance">$0.00</span>';
    }

    const formattedAmount = Math.abs(account.currentBalance).toLocaleString('en-US', {
      style: 'currency',
      currency: 'USD'
    });

    const balanceClass = account.balanceType === 'DEBIT' ? 'balance-debit' : 'balance-credit';
    
    return `<span class="account-balance ${balanceClass}">${formattedAmount}</span>`;
  }

  toggleNode(nodeId: string) {
    const expanded = new Set(this.expandedNodes());
    if (expanded.has(nodeId)) {
      expanded.delete(nodeId);
    } else {
      expanded.add(nodeId);
    }
    this.expandedNodes.set(expanded);
  }

  expandAll() {
    const allNodeIds = this.getAllNodeIds(this.nodes());
    this.expandedNodes.set(new Set(allNodeIds));
  }

  collapseAll() {
    this.expandedNodes.set(new Set());
  }

  filterByCategory() {
    if (!this.selectedCategory) {
      this.filteredNodes.set(this.nodes());
      return;
    }

    const filtered = this.nodes().filter(node => 
      this.nodeMatchesCategory(node, this.selectedCategory!)
    );
    this.filteredNodes.set(filtered);
  }

  private nodeMatchesCategory(node: AccountHierarchyNode, category: AccountCategory): boolean {
    if (node.account.category === category) return true;
    return node.children.some(child => this.nodeMatchesCategory(child, category));
  }

  private getAllNodeIds(nodes: AccountHierarchyNode[]): string[] {
    const ids: string[] = [];
    for (const node of nodes) {
      ids.push(node.account.id);
      if (node.children.length > 0) {
        ids.push(...this.getAllNodeIds(node.children));
      }
    }
    return ids;
  }

  addAccount() {
    // TODO: Open modal to create new account
    console.log('Add account clicked');
  }
}

function inject(service: any) {
  // This will be replaced by Angular's inject function
  return new service();
}
