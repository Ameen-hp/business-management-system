import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  OnInit,
  inject,
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';

import { finalize, timeout, take } from 'rxjs';

import { ProductResponse } from '../../../../shared/models/product.model';
import {
  Supplier,
  Supply,
  SupplyRequest,
  SupplyItemRequest,
} from '../../../../shared/models/supply.model';

import { ApiService } from '../../../../core/guards/interceptors/services/api.service';
import {NotificationService} from "../../../../core/guards/interceptors/services/notification.service"
interface SupplyItemForm {
  productId: number | null;
  orderedQuantity: number;
  unitCost: number;
  notes: string;
}

@Component({
  selector: 'app-supply-list',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule],
  templateUrl: './supply-list.html',
  styleUrl: './supply-list.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SupplyList implements OnInit {
  private readonly api = inject(ApiService);
  private readonly cdr = inject(ChangeDetectorRef);
  private notification = inject(NotificationService);

  // Supply records
  supplies: Supply[] = [];

  loading = false;
  errorMessage = '';

  // Create supply modal
  showCreateModal = false;
  saving = false;
  saveErrorMessage = '';

  // Supply form fields
  supplyNumber = '';
  selectedSupplierId: number | null = null;
  expectedDeliveryDate: string | null = null;
  notes = '';

  // Products
  products: ProductResponse[] = [];
  productsLoading = false;
  productErrorMessage = '';

  // Suppliers
  suppliers: Supplier[] = [];

  // Supply items
  supplyItems: SupplyItemForm[] = [this.emptySupplyItem()];
  searchTerm = '';
  ngOnInit(): void {
    this.loadSupplies();
    this.getAllSuppliers();
  }

  private emptySupplyItem(): SupplyItemForm {
    return {
      productId: null,
      orderedQuantity: 1,
      unitCost: 0,
      notes: '',
    };
  }

  // Load all supplies

  loadSupplies(): void {
    this.loading = true;
    this.errorMessage = '';

    this.api
      .getSupplies()
      .pipe(
        timeout(15000),
        take(1),
        finalize(() => {
          this.loading = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (response: Supply[]) => {
          this.supplies = response ?? [];
        },
        error: (error: unknown) => {
          console.error('Supply loading error:', error);

          this.errorMessage = 'Unable to load supplies. Please try again.';
        },
      });
  }

  // Load all suppliers
  getAllSuppliers(): void {
    this.api
      .getSuppliers()
      .pipe(timeout(15000), take(1))
      .subscribe({
        next: (response: Supplier[]) => {
          this.suppliers = response;
          this.cdr.markForCheck();
        },
        error: (error: unknown) => {
          console.error('Supplier loading error:', error);

          this.suppliers = [];
          this.cdr.markForCheck();
        },
      });
  }

  // Open create supply modal
  openCreateModal(): void {
    this.resetSupplyForm();

    this.showCreateModal = true;
    this.loadProducts();

  this.generateSupplyNumber();

    this.cdr.markForCheck();
  }

  // Close create supply modal
  closeCreateModal(): void {
    if (this.saving) {
      return;
    }

    this.showCreateModal = false;
    this.saveErrorMessage = '';

    this.cdr.markForCheck();
  }

  // Reset supply form
  private resetSupplyForm(): void {
    this.supplyNumber = '';
    this.selectedSupplierId = null;
    this.expectedDeliveryDate = null;
    this.notes = '';

    this.supplyItems = [this.emptySupplyItem()];

    this.saveErrorMessage = '';
  }

  // Save supply
  saveSupply(): void {
    if (this.saving) {
      return;
    }

    this.saveErrorMessage = '';

    // Validate supply number
    if (!this.supplyNumber.trim()) {
      this.saveErrorMessage = 'Supply number is required.';
      return;
    }

    // Validate supplier
    if (this.selectedSupplierId === null) {
      this.saveErrorMessage = 'Please select a supplier.';
      return;
    }

    // Validate supply items
    if (this.supplyItems.length === 0) {
      this.saveErrorMessage = 'Please add at least one supply item.';
      return;
    }

    for (const item of this.supplyItems) {
      if (
        item.productId === null ||
        !Number.isInteger(item.orderedQuantity) ||
        item.orderedQuantity < 1 ||
        !Number.isFinite(item.unitCost) ||
        item.unitCost < 0
      ) {
        this.saveErrorMessage =
          'Please provide a valid product, quantity and unit cost for all items.';
        return;
      }
    }

    // Prevent duplicate products
    const productIds = this.supplyItems.map((item) => item.productId);

    if (new Set(productIds).size !== productIds.length) {
      this.saveErrorMessage = 'Duplicate products are not allowed.';
      return;
    }

    // Prepare supply items request
    const items: SupplyItemRequest[] = this.supplyItems.map((item) => ({
      productId: item.productId!,
      orderedQuantity: item.orderedQuantity,
      unitCost: item.unitCost,
      notes: item.notes.trim() || null,
    }));

    // Prepare supply request using existing model fields
    const request: SupplyRequest = {
      supplyNumber: this.supplyNumber.trim(),
      supplierId: this.selectedSupplierId,
      expectedDeliveryDate: this.expectedDeliveryDate || null,
      notes: this.notes.trim() || null,
      items,
    };

    this.saving = true;
    this.cdr.markForCheck();

    this.api
      .createSupply(request)
      .pipe(
        take(1),
        timeout(15000),
        finalize(() => {
          this.saving = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (response: Supply) => {
          this.notification.showSuccess('Supply created successfully.');
          console.log('Supply created successfully:', response);

          this.resetSupplyForm();
          this.onSupplyCreated();
        },
        error: (error: unknown) => {
          this.notification.showError('Unable to create supply. Please check your information and try again.');
          console.error('Supply creation failed:', error);

          this.saveErrorMessage =
            'Unable to create supply. Please check your information and try again.';

          this.cdr.markForCheck();
        },
      });
  }

  // Supply created successfully
  onSupplyCreated(): void {
    this.showCreateModal = false;
    this.loadSupplies();

    this.cdr.markForCheck();
  }

  // Get status CSS class
  getStatusClass(status: string): string {
    switch (status) {
      case 'DRAFT':
        return 'bg-slate-100 text-slate-700';

      case 'ORDERED':
        return 'bg-blue-100 text-blue-700';

      case 'PARTIALLY_RECEIVED':
        return 'bg-amber-100 text-amber-700';

      case 'RECEIVED':
        return 'bg-emerald-100 text-emerald-700';

      case 'CANCELLED':
        return 'bg-red-100 text-red-700';

      default:
        return 'bg-gray-100 text-gray-700';
    }
  }

  // Load products
  loadProducts(): void {
    this.productsLoading = true;
    this.productErrorMessage = '';
    this.products = [];

    this.cdr.detectChanges();

    this.api
      .getAllProducts()
      .pipe(
        timeout(15000),
        take(1),
        finalize(() => {
          this.productsLoading = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (response: ProductResponse[]) => {
          this.products = response;

          console.log('Products loaded:', this.products);

          this.cdr.markForCheck();
        },
        error: (error: unknown) => {
          console.error('Product loading error:', error);

          this.productErrorMessage = 'Unable to load products. Please try again.';

          this.cdr.markForCheck();
        },
      });
  }

  // Add supply item
  addSupplyItem(): void {
    this.supplyItems = [...this.supplyItems, this.emptySupplyItem()];

    this.cdr.markForCheck();
  }

  // Remove supply item
  removeSupplyItem(index: number): void {
    if (this.supplyItems.length <= 1) {
      return;
    }

    this.supplyItems = this.supplyItems.filter((_, itemIndex) => itemIndex !== index);

    this.cdr.markForCheck();
  }

  get filteredSupplies(): Supply[] {
    const search = this.searchTerm.trim().toLowerCase();

    if (!search) {
      return this.supplies;
    }

    return this.supplies.filter((supply) =>
      [supply.supplyNumber, supply.supplierName, supply.supplierCode, supply.status].some((value) =>
        value?.toLowerCase().includes(search),
      ),
    );
  }

generateSupplyNumber(): void {
  const numbers = this.supplies
    .map(supply => supply.supplyNumber)
    .filter(number => number?.startsWith('SPLY-'))
    .map(number => Number(number.substring(5)))
    .filter(number => Number.isFinite(number));

  const highestNumber = numbers.length > 0 ? Math.max(...numbers) : 0;

  this.supplyNumber = `SPLY-${String(highestNumber + 1).padStart(3, '0')}`;
}

  
}
