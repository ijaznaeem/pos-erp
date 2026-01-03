/**
 * Core Tenant Model for Multi-Tenancy
 */

export interface Tenant {
  id: string;                       // UUID
  name: string;                     // Company name
  subdomain: string;                // e.g., "acme" for acme.erp.com
  
  // Contact information
  email: string;
  phone?: string;
  website?: string;
  
  // Address
  address?: {
    street: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
  };
  
  // Subscription
  subscriptionPlan: 'trial' | 'basic' | 'professional' | 'enterprise';
  subscriptionStatus: 'active' | 'suspended' | 'cancelled';
  subscriptionStartDate: Date;
  subscriptionEndDate?: Date;
  
  // Financial Settings
  baseCurrency: string;             // ISO code (e.g., "USD")
  fiscalYearStart: string;          // e.g., "01-01" for January 1st
  fiscalYearEnd: string;            // e.g., "12-31" for December 31st
  taxId?: string;                   // Business tax ID
  
  // Accounting Configuration
  accountingMethod: 'accrual' | 'cash';
  inventoryValuationMethod: 'fifo' | 'weighted-average';
  enableMultiCurrency: boolean;
  enableMultiWarehouse: boolean;
  
  // Status
  isActive: boolean;
  
  // Metadata
  createdAt: Date;
  createdBy: string;
  lastModifiedAt: Date;
  version: number;
}

/**
 * User Session Context
 */
export interface UserContext {
  userId: string;
  username: string;
  email: string;
  tenantId: string;
  tenantName: string;
  roles: string[];
  permissions: string[];
  
  // Current session
  sessionId: string;
  loginAt: Date;
  lastActivityAt: Date;
  
  // Preferences
  language: string;
  timezone: string;
  dateFormat: string;
  numberFormat: string;
}

/**
 * Tenant Configuration
 */
export interface TenantConfig {
  tenantId: string;
  
  // Features enabled
  features: {
    inventory: boolean;
    creditSales: boolean;
    multiWarehouse: boolean;
    multiCurrency: boolean;
    advancedReporting: boolean;
  };
  
  // Limits
  limits: {
    maxUsers: number;
    maxTransactionsPerMonth: number;
    maxStorageGB: number;
  };
  
  // Customization
  branding: {
    logoUrl?: string;
    primaryColor?: string;
    companyName: string;
  };
}
