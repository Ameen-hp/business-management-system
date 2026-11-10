import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { ApiService } from '../../../core/guards/interceptors/services/api.service';
import { CartService } from '../../../core/guards/interceptors/services/cart.services';

interface Product {
  id: number;
  name: string;
  sku: string;
  category: string;
  price: number;
  description?: string;
  status: string;

  // Product image fields returned by the backend
  productImage?: string | null;
  productImageContentType?: string | null;
}

interface Inventory {
  productId: number;
  quantity: number;
}

@Component({
  selector: 'app-catalog',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './catalog.html',
})
export class CatalogComponent implements OnInit {
  private api = inject(ApiService);
  private cart = inject(CartService);
  private cdr = inject(ChangeDetectorRef);

  products: Product[] = [];
  stock = new Map<number, number>();

  search = '';
  selectedCategory = '';

  loading = false;
  error = '';
  message = '';

  ngOnInit(): void {
    this.loadProducts();
  }

  // Load active products from the backend
  loadProducts(): void {
    this.loading = true;
    this.error = '';
    this.message = '';

    this.api.getAllProducts().subscribe({
      next: (data: Product[]) => {
        this.products = (Array.isArray(data) ? data : []).filter(
          (product) => product.status?.toLowerCase() === 'active',
        );

        this.loading = false;
        this.cdr.detectChanges();

        // Load stock after products have been retrieved
        this.loadInventory();
      },
      error: (err) => {
        console.error('Unable to load products:', err);

        this.products = [];
        this.loading = false;
        this.error = 'Unable to load products. Please try again.';

        this.cdr.detectChanges();
      },
    });
  }

  // Load inventory and associate stock with each product ID
  private loadInventory(): void {
    this.api.getAllInventory().subscribe({
      next: (data: Inventory[]) => {
        console.log('Inventory response:', data);

        this.stock.clear();

        (Array.isArray(data) ? data : []).forEach((item) => {
          if (typeof item.productId === 'number' && typeof item.quantity === 'number') {
            this.stock.set(item.productId, item.quantity);
          }
        });

        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Unable to load inventory:', err);

        this.error = 'Unable to load stock availability. Please try again.';
        this.cdr.detectChanges();
      },
    });
  }

  // Get unique product categories
  get categories(): string[] {
    return [
      ...new Set(
        this.products
          .map((product) => product.category)
          .filter((category): category is string => !!category),
      ),
    ].sort((a, b) => a.localeCompare(b));
  }

  // Filter products by name, SKU, description, and category
  get filteredProducts(): Product[] {
    const query = this.search.trim().toLowerCase();

    return this.products.filter((product) => {
      const matchesSearch =
        !query ||
        product.name?.toLowerCase().includes(query) ||
        product.sku?.toLowerCase().includes(query) ||
        product.category?.toLowerCase().includes(query) ||
        product.description?.toLowerCase().includes(query);

      const matchesCategory = !this.selectedCategory || product.category === this.selectedCategory;

      return matchesSearch && matchesCategory;
    });
  }

  // Get available stock for a product
  getStock(productId: number): number {
    return this.stock.get(productId) ?? 0;
  }

  // Add product and its image details to the cart
  addToCart(product: Product): void {
    this.message = '';
    this.error = '';

    const availableStock = this.getStock(product.id);

    if (availableStock <= 0) {
      this.error = `${product.name} is currently out of stock.`;
      return;
    }

    const result = this.cart.addItem({
      productId: product.id,
      name: product.name,
      sku: product.sku,
      price: Number(product.price),
      quantity: 1,
      availableStock,

      // Pass the actual product image data, not the stock quantity
      productImage: product.productImage ?? null,
      productImageContentType: product.productImageContentType ?? null,
    });

    if (result) {
      this.message = result;
    } else {
      this.message = `${product.name} added to cart.`;
    }

    this.cdr.detectChanges();
  }
}
