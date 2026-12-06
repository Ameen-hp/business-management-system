import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {NotificationService} from '../../../core/guards/interceptors/services/notification.service';
import { ApiService } from '../../../core/guards/interceptors/services/api.service';
import { Category } from '../../../shared/models/category.model';

@Component({
  selector: 'app-categories',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './categories.html',
  styleUrl: './categories.css',
})
export class CategoriesComponent implements OnInit {
  private apiService = inject(ApiService);
  private notificationService = inject(NotificationService);
  private cdr = inject(ChangeDetectorRef);

  searchTerm = '';
  showForm = false;
  editingId: number | null = null;
  loading = false;

  categories: Category[] = [];
  deletingCategoryId: number | null = null;

  form = {
    name: '',
    description: '',
  };

  ngOnInit(): void {
    this.loadCategories();
  }

  // Load categories from backend
  loadCategories(): void {
    this.loading = true;
    this.cdr.markForCheck();

    this.apiService.getAllCategories().subscribe({
      next: (response) => {
        this.categories = Array.isArray(response) ? response : [];

        console.log('Categories received:', this.categories);

        this.loading = false;
        this.cdr.markForCheck();
      },
      error: (error) => {
        console.error('Failed to load categories:', error);

        this.loading = false;
        this.cdr.markForCheck();
      },
    });
  }

  // Search categories
  get filteredCategories(): Category[] {
    const term = this.searchTerm.trim().toLowerCase();

    if (!term) {
      return this.categories;
    }

    return this.categories.filter(
      (category) =>
        category.name.toLowerCase().includes(term) ||
        (category.description ?? '').toLowerCase().includes(term),
    );
  }

  // Count active categories
  get activeCount(): number {
    return this.categories.filter((category) => category.status === 'Active').length;
  }

  // Count inactive categories
  get inactiveCount(): number {
    return this.categories.filter((category) => category.status === 'Inactive').length;
  }

  // Total products across all categories
  get totalProducts(): number {
    return this.categories.reduce((total, category) => total + category.productCount, 0);
  }

  // Open create form
  openCreateForm(): void {
    this.editingId = null;
    this.resetForm();
    this.showForm = true;
  }

  // Open edit form
  openEditForm(category: Category): void {
    this.editingId = category.id;

    this.form = {
      name: category.name,
      description: category.description ?? '',
    };

    this.showForm = true;
  }

  // Create or update category
  saveCategory(): void {
    const name = this.form.name.trim();
    const description = this.form.description.trim();

    if (!name) {
      alert('Please enter a category name.');
      return;
    }

    const duplicate = this.categories.some(
      (category) =>
        category.name.toLowerCase() === name.toLowerCase() && category.id !== this.editingId,
    );

    if (duplicate) {
      alert('A category with this name already exists.');
      return;
    }

    const request = {
      name,
      description,
      status:
        this.editingId === null
          ? 'Active'
          : (this.categories.find((category) => category.id === this.editingId)?.status ??
            'Active'),
    };

    this.loading = true;
    this.cdr.markForCheck();

    if (this.editingId !== null) {
      // Update existing category
      this.apiService.updateCategory(this.editingId, request).subscribe({
        next: () => {
          alert('Category updated successfully.');

          this.closeForm();
          this.loadCategories();
        },
        error: (error) => {
          console.error('Failed to update category:', error);

          this.notificationService.showError(error.error?.message || 'Unable to update category.');

          this.loading = false;
          this.cdr.markForCheck();
        },
      });
    } else {
      // Create new category
      console.log('Creating new category with request:', request);
      this.apiService.createCategory(request).subscribe({
        next: () => {
          this.notificationService.showSuccess('Category created successfully.');

          this.closeForm();
          this.loadCategories();
        },
        error: (error) => {
          console.error('Failed to create category:', error);

          this.notificationService.showError(
            error.error?.message || 'Unable to create category.',
          );
          this.loading = false;
          this.cdr.markForCheck();
        },
      });
    }
  }

  // Toggle category status
  toggleStatus(category: Category): void {
    const newStatus = category.status === 'Active' ? 'Inactive' : 'Active';

    this.apiService.updateCategoryStatus(category.id, newStatus).subscribe({
      next: () => {
        category.status = newStatus;

        console.log(`Category ${category.name} status updated to ${newStatus}`);

        this.cdr.markForCheck();
      },
      error: (error) => {
        console.error('Failed to update category status:', error);

        alert(error.error?.message || 'Unable to update category status.');
      },
    });
  }

  // Delete category
  deleteCategory(category: Category): void {
    const message =
      category.productCount > 0
        ? `The category "${category.name}" contains ${category.productCount} product(s).\n\n` +
          `You cannot delete a category while products are associated with it.\n\n` +
          `Please reassign or remove those products first.`
        : `Are you sure you want to delete the category "${category.name}"?`;

    if (category.productCount > 0) {
      this.notificationService.showError(message);
      return;
    }

    if (!confirm(message)) {
      return;
    }

    this.deletingCategoryId = category.id;
    this.cdr.markForCheck();

    this.apiService.deleteCategory(category.id).subscribe({
      next: () => {
        this.notificationService.showSuccess(`Category "${category.name}" deleted successfully.`);
        this.deletingCategoryId = null;
        this.loadCategories();
      },
      error: (error) => {
        console.error('Failed to delete category:', error);

        alert(error.error?.message || 'Unable to delete category.');

        this.deletingCategoryId = null;
        this.cdr.markForCheck();
      },
    });
  }

  // Close form
  closeForm(): void {
    this.showForm = false;
    this.resetForm();
  }

  // Reset form
  private resetForm(): void {
    this.form = {
      name: '',
      description: '',
    };
  }
}
