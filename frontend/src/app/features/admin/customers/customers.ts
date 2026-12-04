import { ChangeDetectionStrategy, ChangeDetectorRef, Component, OnInit } from '@angular/core';

import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';

import { ApiService } from '../../../core/guards/interceptors/services/api.service';

import { CustomerRequest, CustomerResponse } from '../../../shared/models/customer.model';

// Keep the same properties used by your existing HTML.
interface Customer {
  id: number;
  name: string;
  email: string;
  address: string;
  phone: string;
  status: 'Active' | 'Inactive';
}

@Component({
  selector: 'app-customers',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './customers.html',
  styleUrl: './customers.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CustomersComponent implements OnInit {
  constructor(
    private apiService: ApiService,
    private cdr: ChangeDetectorRef,
  ) {}

  searchTerm = '';

  showForm = false;
  editingId: number | null = null;

  loading = false;
  saving = false;

  customers: Customer[] = [];

  form = {
    name: '',
    email: '',
    phone: '',
    address: '',
    temporaryPassword: '',
  };

  // Initialize component
  ngOnInit(): void {
    this.loadCustomers();
  }

  // Load real customers from Spring Boot.
  loadCustomers(): void {
    if (this.loading) {
      return;
    }

    this.loading = true;
    this.cdr.markForCheck();

    this.apiService
      .getAllCustomers()
      .pipe(
        finalize(() => {
          this.loading = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (response: CustomerResponse[]) => {
          this.customers = response.map((customer) => this.mapCustomer(customer));

          console.log('Loaded customers:', this.customers);
          this.cdr.detectChanges();
          // Notify Angular that customer data has changed.
          this.cdr.markForCheck();
        },

        error: (error: unknown) => {
          console.error('Failed to load customers:', error);

          alert('Unable to load customers. Please check the backend.');

          this.cdr.markForCheck();
        },
      });
  }

  // Convert backend fields into existing HTML field names.
  private mapCustomer(customer: CustomerResponse): Customer {
    return {
      id: customer.id,
      name: customer.fullName,
      email: customer.email,
      phone: customer.phone,
      address: customer.address,
      status: customer.active ? 'Active' : 'Inactive',
    };
  }

  // Search customers.
  get filteredCustomers(): Customer[] {
    const term = this.searchTerm.trim().toLowerCase();

    if (!term) {
      return this.customers;
    }

    return this.customers.filter(
      (customer) =>
        customer.name.toLowerCase().includes(term) ||
        customer.email.toLowerCase().includes(term) ||
        customer.phone.includes(term),
    );
  }

  // Active customer count.
  get activeCount(): number {
    return this.customers.filter((customer) => customer.status === 'Active').length;
  }

  // Inactive customer count.
  get inactiveCount(): number {
    return this.customers.filter((customer) => customer.status === 'Inactive').length;
  }

  // Open create form.
  openCreateForm(): void {
    this.editingId = null;
    this.resetForm();
    this.showForm = true;
  }

  // Open edit form.
  openEditForm(customer: Customer): void {
    this.editingId = customer.id;

    this.form = {
      name: customer.name,
      email: customer.email,
      phone: customer.phone,
      address: customer.address,
      temporaryPassword: '',
    };

    this.showForm = true;
  }

  // Save customer.
  saveCustomer(): void {
    const name = this.form.name.trim();
    const email = this.form.email.trim().toLowerCase();
    const phone = this.form.phone.trim();
    const address = this.form.address.trim();
    const password = this.form.temporaryPassword;

    if (!name || !email || !phone || !address) {
      alert('Please fill in all required fields.');
      return;
    }

    if (this.editingId === null && password.length < 8) {
      alert('Temporary password must contain at least 8 characters.');
      return;
    }

    const duplicateEmail = this.customers.some(
      (customer) => customer.email.toLowerCase() === email && customer.id !== this.editingId,
    );

    if (duplicateEmail) {
      alert('A customer with this email already exists.');
      return;
    }

    const request: CustomerRequest = {
      fullName: name,
      email,
      phone,
      password,
      address,
    };

    this.saving = true;
    this.cdr.markForCheck();

    // Update existing customer.
    if (this.editingId !== null) {
      this.apiService
        .updateCustomer(this.editingId, request)
        .pipe(
          finalize(() => {
            this.saving = false;
            this.cdr.markForCheck();
          }),
        )
        .subscribe({
          next: (response: CustomerResponse) => {
            this.replaceCustomer(response);

            this.finishSave('Customer updated successfully.');
          },

          error: (error: unknown) => {
            this.handleSaveError(error, 'update');
          },
        });
    } else {
      // Create new customer.
      this.apiService
        .createCustomer(request)
        .pipe(
          finalize(() => {
            this.saving = false;
            this.cdr.markForCheck();
          }),
        )
        .subscribe({
          next: (response: CustomerResponse) => {
            this.customers = [this.mapCustomer(response), ...this.customers];

            this.finishSave('Customer created successfully.');
          },

          error: (error: unknown) => {
            this.handleSaveError(error, 'create');
          },
        });
    }
  }

  // Persist customer status using backend update endpoint.
  toggleStatus(customer: Customer): void {
    const newActiveStatus = customer.status !== 'Active';

    const request: CustomerRequest = {
      fullName: customer.name,
      email: customer.email,
      phone: customer.phone,
      address: customer.address,
      active: newActiveStatus,
    };

    this.apiService.updateCustomer(customer.id, request).subscribe({
      next: (response: CustomerResponse) => {
        this.replaceCustomer(response);

        this.cdr.markForCheck();
      },

      error: (error: unknown) => {
        console.error('Failed to update customer status:', error);

        alert('Unable to update customer status.');

        this.cdr.markForCheck();
      },
    });
  }

  // Close form.
  closeForm(): void {
    this.showForm = false;
    this.resetForm();
  }

  // Replace updated customer.
  private replaceCustomer(response: CustomerResponse): void {
    const updatedCustomer = this.mapCustomer(response);

    this.customers = this.customers.map((customer) =>
      customer.id === updatedCustomer.id ? updatedCustomer : customer,
    );

    this.cdr.markForCheck();
  }

  // Finish save operation.
  private finishSave(message: string): void {
    this.showForm = false;

    this.resetForm();

    alert(message);

    this.cdr.markForCheck();
  }

  // Handle save errors.
  private handleSaveError(error: unknown, action: string): void {
    console.error(`Failed to ${action} customer:`, error);

    alert(`Unable to ${action} customer. Please try again.`);

    this.cdr.markForCheck();
  }

  // Reset customer form.
  private resetForm(): void {
    this.form = {
      name: '',
      email: '',
      phone: '',
      address: '',
      temporaryPassword: '',
    };
  }
}
