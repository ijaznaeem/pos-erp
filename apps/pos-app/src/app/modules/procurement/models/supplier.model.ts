/**
 * Supplier Models
 * Defines supplier master data and related structures
 */

export enum SupplierStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
  BLOCKED = 'BLOCKED'
}

export enum SupplierType {
  MANUFACTURER = 'MANUFACTURER',
  DISTRIBUTOR = 'DISTRIBUTOR',
  WHOLESALER = 'WHOLESALER',
  IMPORTER = 'IMPORTER',
  SERVICE_PROVIDER = 'SERVICE_PROVIDER'
}

export enum PaymentTerms {
  NET_15 = 'NET_15',
  NET_30 = 'NET_30',
  NET_45 = 'NET_45',
  NET_60 = 'NET_60',
  COD = 'COD',
  CIA = 'CIA' // Cash In Advance
}

export interface SupplierContact {
  name: string;
  position: string;
  phone: string;
  email: string;
  isPrimary: boolean;
}

export interface SupplierBankAccount {
  bankName: string;
  accountNumber: string;
  accountName: string;
  swiftCode?: string;
  branchName?: string;
}

export interface Supplier {
  id: string;
  tenantId: string;
  supplierCode: string;
  supplierName: string;
  supplierType: SupplierType;
  status: SupplierStatus;
  
  // Contact Information
  email: string;
  phone: string;
  mobile?: string;
  website?: string;
  
  // Address
  address: string;
  city: string;
  state?: string;
  postalCode?: string;
  country: string;
  
  // Business Details
  taxIdNumber?: string;
  businessRegistrationNumber?: string;
  
  // Payment Terms
  paymentTerms: PaymentTerms;
  creditLimit?: number;
  currentBalance: number;
  
  // Contacts
  contacts: SupplierContact[];
  
  // Bank Details
  bankAccounts: SupplierBankAccount[];
  
  // Categories
  productCategories: string[];
  
  // Rating & Notes
  rating?: number; // 1-5 stars
  notes?: string;
  
  // Metadata
  createdAt: Date;
  updatedAt: Date;
  createdBy: string;
  isDeleted: boolean;
}

export interface CreateSupplierDto {
  supplierName: string;
  supplierType: SupplierType;
  email: string;
  phone: string;
  address: string;
  city: string;
  country: string;
  paymentTerms: PaymentTerms;
  contacts?: SupplierContact[];
  bankAccounts?: SupplierBankAccount[];
  productCategories?: string[];
  creditLimit?: number;
  taxIdNumber?: string;
  notes?: string;
}

export interface UpdateSupplierDto extends Partial<CreateSupplierDto> {
  status?: SupplierStatus;
  rating?: number;
}
