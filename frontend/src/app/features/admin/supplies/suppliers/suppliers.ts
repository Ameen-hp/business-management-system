import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  OnInit,
  inject,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { finalize, timeout, take } from 'rxjs';

import { ApiService } from '../../../../core/guards/interceptors/services/api.service';
import { Supplier, SupplierRequest } from '../../../../shared/models/supply.model';
import {NotificationService} from "../../../../core/guards/interceptors/services/notification.service"

@Component({
  selector: 'app-supplier-list',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './suppliers.html',
  styleUrl: './suppliers.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SupplierList implements OnInit {
  private readonly api = inject(ApiService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly notification = inject(NotificationService);
  suppliers: Supplier[] = [];

  loading = false;
  submitting = false;

  errorMessage = '';
  formErrorMessage = '';

  searchTerm = '';

  showModal = false;
  isEditMode = false;
  editingSupplierId: number | null = null;

  supplierForm: SupplierRequest = this.emptyForm();

  ngOnInit(): void {
    this.loadSuppliers();
  }

  private emptyForm(): SupplierRequest {
    return {
      supplierCode: '',
      supplierName: '',
      email: '',
      phone: '',
      address: '',
      contactPerson: '',
    };
  }

  get filteredSuppliers(): Supplier[] {
    const term = this.searchTerm.trim().toLowerCase();

    if (!term) {
      return this.suppliers;
    }

    return this.suppliers.filter((supplier) =>
      [
        supplier.supplierCode,
        supplier.supplierName,
        supplier.contactPerson,
        supplier.email,
        supplier.phone,
      ].some((value) => value?.toLowerCase().includes(term)),
    );
  }

  loadSuppliers(): void {
    this.loading = true;
    this.errorMessage = '';

    this.api
      .getSuppliers()
      .pipe(
        timeout(15000),
        take(1),
        finalize(() => {
          this.loading = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (response: Supplier[]) => {
          this.suppliers = response;
          this.cdr.markForCheck();
        },
        error: (error: unknown) => {
          console.error('Supplier loading error:', error);
          this.errorMessage = 'Unable to load suppliers. Please try again.';
          this.cdr.markForCheck();
        },
      });
  }

  openCreateModal(): void {
  this.isEditMode = false;
  this.editingSupplierId = null;
  this.supplierForm = this.emptyForm();
  this.formErrorMessage = '';

  this.generateSupplierCode();

  this.showModal = true;
  this.cdr.markForCheck();
}

  openEditModal(supplier: Supplier): void {
    this.isEditMode = true;
    this.editingSupplierId = supplier.id;

    this.supplierForm = {
      supplierCode: supplier.supplierCode,
      supplierName: supplier.supplierName,
      email: supplier.email ?? '',
      phone: supplier.phone ?? '',
      address: supplier.address ?? '',
      contactPerson: supplier.contactPerson ?? '',
    };

    this.formErrorMessage = '';
    this.showModal = true;
    this.cdr.markForCheck();
  }

  closeModal(): void {
    if (this.submitting) return;

    this.showModal = false;
    this.formErrorMessage = '';
    this.cdr.markForCheck();
  }

  saveSupplier(): void {
    if (this.submitting) return;

    const request: SupplierRequest = {
      supplierCode: this.supplierForm.supplierCode.trim(),
      supplierName: this.supplierForm.supplierName.trim(),
      email: this.supplierForm.email?.trim() || null,
      phone: this.supplierForm.phone?.trim() || null,
      address: this.supplierForm.address?.trim() || null,
      contactPerson: this.supplierForm.contactPerson?.trim() || null,
    };

    if (!request.supplierCode || !request.supplierName) {
      this.formErrorMessage = 'Supplier code and supplier name are required.';
      return;
    }

    this.submitting = true;
    this.formErrorMessage = '';

    const request$ =
      this.isEditMode && this.editingSupplierId !== null
        ? this.api.updateSupplier(this.editingSupplierId, request)
        : this.api.createSupplier(request);

    request$
      .pipe(
        timeout(15000),
        take(1),
        finalize(() => {
          this.submitting = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: () => {
          this.showModal = false;
          this.notification.showSuccess(
            this.editingSupplierId !== null
              ? 'Supplier updated successfully.'
              : 'Supplier created successfully.'
          );
          this.loadSuppliers();
          this.cdr.markForCheck();
        },
        error: (error: unknown) => {
          console.error('Supplier save error:', error);
          this.formErrorMessage =
            'Unable to save supplier. Please check the details and try again.';
          this.cdr.markForCheck();
        },
      });
  }

  toggleSupplierStatus(supplier: Supplier): void {
    const newStatus: 'Active' | 'Inactive' = supplier.status === 'Active' ? 'Inactive' : 'Active';

    this.api
      .updateSupplierStatus(supplier.id, newStatus)
      .pipe(timeout(15000), take(1))
      .subscribe({
        next: (updatedSupplier: Supplier) => {
          this.suppliers = this.suppliers.map((item) =>
            item.id === supplier.id ? updatedSupplier : item,
          );
          this.cdr.markForCheck();
        },
        error: (error: unknown) => {
          console.error('Supplier status update error:', error);
          this.errorMessage = 'Unable to update supplier status.';
          this.cdr.markForCheck();
        },
      });
  }

  getStatusClass(status: string): string {
    return status === 'Active' ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700';
  }

  get activeSuppliersCount(): number {
    return this.suppliers.filter((supplier) => supplier.status === 'Active').length;
  }

  get inactiveSuppliersCount(): number {
    return this.suppliers.filter((supplier) => supplier.status === 'Inactive').length;
  }

  generateSupplierCode(): void {
  const codes = this.suppliers
    .map(supplier => supplier.supplierCode)
    .filter(code => code?.startsWith('SUP-'))
    .map(code => Number(code.substring(4)))
    .filter(number => Number.isFinite(number));

  const highestNumber = codes.length > 0 ? Math.max(...codes) : 0;

  this.supplierForm.supplierCode =
    `SUP-${String(highestNumber + 1).padStart(3, '0')}`;
}
}
