import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { SupplierService } from '../../services/supplier.service';
import { 
  Supplier, 
  SupplierStatus, 
  SupplierType, 
  PaymentTerms,
  SupplierContact,
  SupplierBankAccount,
  CreateSupplierDto 
} from '../../models/supplier.model';

@Component({
  selector: 'app-supplier-form',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './supplier-form.html',
  styleUrls: ['./supplier-form.scss']
})
export class SupplierFormComponent implements OnInit {
  isEditMode = signal(false);
  supplierId = signal<string | null>(null);
  loading = signal(false);
  saving = signal(false);
  
  // Form data
  formData = signal<CreateSupplierDto>({
    tenantId: 'TENANT001', // Should come from auth service
    supplierName: '',
    supplierType: SupplierType.DISTRIBUTOR,
    email: '',
    phone: '',
    website: '',
    taxId: '',
    companyRegistration: '',
    billingAddress: {
      street: '',
      city: '',
      state: '',
      country: '',
      postalCode: ''
    },
    shippingAddress: {
      street: '',
      city: '',
      state: '',
      country: '',
      postalCode: ''
    },
    paymentTerms: PaymentTerms.NET_30,
    creditLimit: 0,
    notes: ''
  });
  
  contacts = signal<SupplierContact[]>([]);
  bankAccounts = signal<SupplierBankAccount[]>([]);
  
  // Enum references for template
  SupplierType = SupplierType;
  PaymentTerms = PaymentTerms;
  
  // Use billing address for shipping
  sameAsBilling = signal(false);

  constructor(
    private supplierService: SupplierService,
    private router: Router,
    private route: ActivatedRoute
  ) {}

  async ngOnInit() {
    this.supplierId.set(this.route.snapshot.params['id']);
    
    if (this.supplierId()) {
      this.isEditMode.set(true);
      await this.loadSupplier();
    }
  }

  async loadSupplier() {
    const id = this.supplierId();
    if (!id) return;
    
    this.loading.set(true);
    try {
      const supplier = await this.supplierService.getSupplierById(id);
      if (supplier) {
        this.formData.set({
          tenantId: supplier.tenantId,
          supplierName: supplier.supplierName,
          supplierType: supplier.supplierType,
          email: supplier.email || '',
          phone: supplier.phone || '',
          website: supplier.website || '',
          taxId: supplier.taxId || '',
          companyRegistration: supplier.companyRegistration || '',
          billingAddress: supplier.billingAddress,
          shippingAddress: supplier.shippingAddress,
          paymentTerms: supplier.paymentTerms,
          creditLimit: supplier.creditLimit,
          notes: supplier.notes || ''
        });
        
        this.contacts.set(supplier.contacts || []);
        this.bankAccounts.set(supplier.bankAccounts || []);
      }
    } catch (error) {
      console.error('Error loading supplier:', error);
    } finally {
      this.loading.set(false);
    }
  }

  onSameAsBillingChange() {
    if (this.sameAsBilling()) {
      const data = this.formData();
      data.shippingAddress = { ...data.billingAddress };
      this.formData.set({ ...data });
    }
  }

  addContact() {
    const newContact: SupplierContact = {
      name: '',
      designation: '',
      email: '',
      phone: '',
      isPrimary: this.contacts().length === 0
    };
    this.contacts.set([...this.contacts(), newContact]);
  }

  removeContact(index: number) {
    const updated = [...this.contacts()];
    updated.splice(index, 1);
    // If removed was primary and there are others, make first one primary
    if (updated.length > 0 && !updated.some(c => c.isPrimary)) {
      updated[0].isPrimary = true;
    }
    this.contacts.set(updated);
  }

  setPrimaryContact(index: number) {
    const updated = this.contacts().map((c, i) => ({
      ...c,
      isPrimary: i === index
    }));
    this.contacts.set(updated);
  }

  addBankAccount() {
    const newAccount: SupplierBankAccount = {
      bankName: '',
      accountNumber: '',
      accountName: '',
      swiftCode: '',
      iban: '',
      currency: 'USD',
      isPrimary: this.bankAccounts().length === 0
    };
    this.bankAccounts.set([...this.bankAccounts(), newAccount]);
  }

  removeBankAccount(index: number) {
    const updated = [...this.bankAccounts()];
    updated.splice(index, 1);
    // If removed was primary and there are others, make first one primary
    if (updated.length > 0 && !updated.some(b => b.isPrimary)) {
      updated[0].isPrimary = true;
    }
    this.bankAccounts.set(updated);
  }

  setPrimaryBankAccount(index: number) {
    const updated = this.bankAccounts().map((b, i) => ({
      ...b,
      isPrimary: i === index
    }));
    this.bankAccounts.set(updated);
  }

  async onSubmit() {
    if (!this.validateForm()) {
      return;
    }

    this.saving.set(true);
    try {
      const supplierData: CreateSupplierDto & { 
        contacts?: SupplierContact[], 
        bankAccounts?: SupplierBankAccount[] 
      } = {
        ...this.formData(),
        contacts: this.contacts(),
        bankAccounts: this.bankAccounts()
      };

      if (this.isEditMode() && this.supplierId()) {
        await this.supplierService.updateSupplier(this.supplierId()!, {
          ...supplierData,
          supplierCode: '' // Will be ignored in update
        });
      } else {
        await this.supplierService.createSupplier(supplierData);
      }

      this.router.navigate(['/procurement/suppliers']);
    } catch (error) {
      console.error('Error saving supplier:', error);
      alert('Error saving supplier. Please try again.');
    } finally {
      this.saving.set(false);
    }
  }

  validateForm(): boolean {
    const data = this.formData();
    
    if (!data.supplierName.trim()) {
      alert('Supplier name is required');
      return false;
    }

    if (data.email && !this.isValidEmail(data.email)) {
      alert('Please enter a valid email address');
      return false;
    }

    if (data.creditLimit < 0) {
      alert('Credit limit cannot be negative');
      return false;
    }

    return true;
  }

  isValidEmail(email: string): boolean {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }

  cancel() {
    if (confirm('Are you sure you want to cancel? Any unsaved changes will be lost.')) {
      this.router.navigate(['/procurement/suppliers']);
    }
  }

  getSupplierTypeOptions() {
    return Object.values(SupplierType);
  }

  getPaymentTermsOptions() {
    return Object.values(PaymentTerms);
  }
}
