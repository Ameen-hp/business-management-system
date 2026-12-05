import { Component, OnInit, ChangeDetectorRef, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DecimalPipe, DatePipe } from '@angular/common';
import { ApiService } from '../../../core/guards/interceptors/services/api.service';
import { ProductRequest, ProductResponse } from '../../../shared/models/product.model';
import { Category } from '../../../shared/models/category.model';
import { Router } from '@angular/router';
import {NotificationService} from "../../../core/guards/interceptors/services/notification.service"

type ProductStatus = 'Active' | 'Inactive';

@Component({
  selector: 'app-products',
  standalone: true,
  imports: [FormsModule, DecimalPipe, DatePipe],
  templateUrl: './products.html',
  styleUrl: './products.css',
})
export class ProductsComponent implements OnInit {
  private apiService = inject(ApiService);
  private cdr = inject(ChangeDetectorRef);
  private notification = inject(NotificationService);

  constructor(private router: Router) {}

  searchTerm = '';
  categoryFilter = 'All';
  statusFilter = 'All';

  showForm = false;
  editingId: number | null = null;

  loading = false;
  saving = false;
  categoriesLoading = false;

  categories: Category[] = [];
  products: ProductResponse[] = [];

  selectedImage: File | null = null;
  imagePreview: string | null = null;

  form = {
    name: '',
    categoryId: null as number | null,
    price: 0,
    description: '',
    legalId: '',
  };

  ngOnInit(): void {
    this.loadCategories();
    this.loadProducts();
  }

  // Load categories
  loadCategories(): void {
    this.categoriesLoading = true;

    this.apiService.getAllCategories().subscribe({
      next: (response) => {
        this.categories = Array.isArray(response)
          ? response.filter((category) => category.status === 'Active')
          : [];

        this.categoriesLoading = false;
        this.cdr.markForCheck();
      },
      error: (error) => {
        console.error('Error loading categories:', error);

        this.categories = [];
        this.categoriesLoading = false;
        this.cdr.markForCheck();

        alert('Unable to load categories. Please check the backend connection.');
      },
    });
  }

  // Load products
  loadProducts(): void {
    this.loading = true;
    this.cdr.markForCheck();

    this.apiService.getAllProducts().subscribe({
      next: (response) => {
        console.log('Products received from backend:', response);

        this.products = Array.isArray(response) ? [...response] : [];

        this.loading = false;
        this.cdr.markForCheck();
      },
      error: (error) => {
        console.error('Error loading products:', error);

        this.products = [];
        this.loading = false;
        this.cdr.markForCheck();

        alert('Unable to load products. Please check the backend connection.');
      },
    });
  }

  get filteredProducts(): ProductResponse[] {
    const term = this.searchTerm.trim().toLowerCase();

    return this.products.filter((product) => {
      const matchesSearch =
        product.name.toLowerCase().includes(term) ||
        (product.legalId ?? '').toLowerCase().includes(term) ||
        product.category.toLowerCase().includes(term);

      const matchesCategory =
        this.categoryFilter === 'All' || product.category === this.categoryFilter;

      const matchesStatus = this.statusFilter === 'All' || product.status === this.statusFilter;

      return matchesSearch && matchesCategory && matchesStatus;
    });
  }

  get activeCount(): number {
    return this.products.filter((p) => p.status === 'Active').length;
  }

  get inactiveCount(): number {
    return this.products.filter((p) => p.status === 'Inactive').length;
  }

  get totalProductValue(): number {
    return this.products.reduce((total, product) => total + Number(product.price), 0);
  }

  // Open create form
  openCreateForm(): void {
    this.editingId = null;
    this.resetForm();
    this.showForm = true;
  }

  // Open edit form
  openEditForm(product: ProductResponse): void {
    this.editingId = product.id;

    this.form = {
      name: product.name,
      categoryId: product.categoryId,
      price: Number(product.price),
      description: product.description ?? '',
      legalId: product.legalId ?? '',
    };

    this.selectedImage = null;

    this.imagePreview =
      product.productImage && product.productImageContentType
        ? `data:${product.productImageContentType};base64,${product.productImage}`
        : null;

    this.showForm = true;
  }

  // Select and validate an image
  onImageSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    if (!file) {
      return;
    }

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];

    if (!allowedTypes.includes(file.type)) {
      alert('Only JPEG, PNG, and WebP images are allowed.');
      input.value = '';
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      alert('Product image must not exceed 5 MB.');
      input.value = '';
      return;
    }

    this.selectedImage = file;

    const reader = new FileReader();

    reader.onload = () => {
      this.imagePreview = reader.result as string;
      this.cdr.markForCheck();
    };

    reader.readAsDataURL(file);
  }

  // Create or update product
  saveProduct(): void {
    const name = this.form.name.trim();
    const categoryId = this.form.categoryId;
    const description = this.form.description.trim();
    const legalId = this.form.legalId.trim();
    const price = Number(this.form.price);

    if (!name || categoryId === null) {
      alert('Please enter the product name and select a category.');
      return;
    }

    if (!Number.isFinite(price) || price <= 0) {
      alert('Please enter a price greater than zero.');
      return;
    }

    const request: ProductRequest = {
      name,
      categoryId,
      price,
      description,
      legalId,
    };

    const formData = new FormData();

    formData.append(
      'product',
      new Blob([JSON.stringify(request)], {
        type: 'application/json',
      }),
    );

    if (this.selectedImage) {
      formData.append('image', this.selectedImage);
    }

    this.saving = true;

    const request$ =
      this.editingId !== null
        ? this.apiService.updateProduct(this.editingId, formData)
        : this.apiService.createProduct(formData);

    request$.subscribe({
      next: (savedProduct: ProductResponse) => {
        this.notification.showSuccess(
          this.editingId !== null
            ? 'Product updated successfully.'
            : 'Product created successfully.',
        );
        const index = this.products.findIndex((product) => product.id === savedProduct.id);

        if (index !== -1) {
          this.products[index] = savedProduct;
        } else {
          this.products.unshift(savedProduct);
        }

        this.saving = false;
        this.closeForm();
        this.cdr.markForCheck();
      },
      error: (error) => {
        console.error('Error saving product:', error);

        this.saving = false;
        this.cdr.markForCheck();

        alert(
          error.status === 409
            ? 'This product already exists.'
            : 'Unable to save product. Please check the backend and try again.',
        );
      },
    });
  }

  // Activate or deactivate product
  toggleStatus(product: ProductResponse): void {
    const newStatus: ProductStatus = product.status === 'Active' ? 'Inactive' : 'Active';

    this.apiService.updateProductStatus(product.id, newStatus).subscribe({
      next: (updatedProduct) => {
        const index = this.products.findIndex((item) => item.id === updatedProduct.id);

        if (index !== -1) {
          this.products[index] = updatedProduct;
        }

        this.cdr.markForCheck();
      },
      error: (error) => {
        console.error('Error updating product status:', error);
        alert('Unable to update product status. Please try again.');
      },
    });
  }

  // Delete product
  deleteProduct(product: ProductResponse): void {
    const confirmed = confirm(`Are you sure you want to delete "${product.name}"?`);

    if (!confirmed) {
      return;
    }

    this.apiService.deleteProduct(product.id).subscribe({
      next: () => {
        this.notification.showSuccess(`Product "${product.name}" deleted successfully.`);
        this.products = this.products.filter((item) => item.id !== product.id);
        this.cdr.markForCheck();
      },
      error: (error) => {
        console.error('Error deleting product:', error);
        alert('Unable to delete product. Please try again.');
      },
    });
  }

  closeForm(): void {
    this.showForm = false;
    this.resetForm();
  }

  private resetForm(): void {
    this.form = {
      name: '',
      categoryId: null,
      price: 0,
      description: '',
      legalId: '',
    };

    this.selectedImage = null;
    this.imagePreview = null;
  }

  selectedProduct: ProductResponse | null = null;

  openProductDetails(product: ProductResponse): void {
    this.selectedProduct = product;
  }

  closeProductDetails(): void {
    this.selectedProduct = null;
  }

  openLegalIdPage(legalId: string): void {
    this.router.navigate(['/products/legal-id', legalId]);
  }
}
