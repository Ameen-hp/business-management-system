import { Component, OnInit, ChangeDetectorRef, PLATFORM_ID, Inject, inject } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ApiService } from '../../../core/guards/interceptors/services/api.service';
import { OrderResponse } from '../../../shared/models/order.model';

@Component({
  selector: 'app-customer-orders',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './customer-orders.html',
})
export class CustomerOrdersComponent implements OnInit {
  private api = inject(ApiService);
  private route = inject(ActivatedRoute);

  private isBrowser: boolean;

  orders: OrderResponse[] = [];
  loading = false;
  error = '';
  success = '';

  constructor(
    private cdr: ChangeDetectorRef,
    @Inject(PLATFORM_ID) platformId: object,
  ) {
    this.isBrowser = isPlatformBrowser(platformId);
  }

  ngOnInit(): void {
    this.route.queryParams.subscribe((params) => {
      if (params['placed']) {
        this.success = `Order ${params['placed']} was placed successfully.`;
      } else {
        this.success = '';
      }

      this.cdr.detectChanges();
    });

    if (this.isBrowser) {
      this.loadOrders();
    }
  }

  loadOrders(): void {
    if (!this.isBrowser) {
      return;
    }

    this.loading = true;
    this.error = '';
    this.cdr.detectChanges();

    const storedCustomerId = sessionStorage.getItem('customerId');
    const customerId = Number(storedCustomerId);

    console.log('Stored customer ID:', storedCustomerId);
    console.log('Parsed customer ID:', customerId);

    if (!storedCustomerId || !Number.isInteger(customerId) || customerId <= 0) {
      this.error = 'Customer information is missing or invalid. Please sign in.';
      this.loading = false;
      this.cdr.detectChanges();
      return;
    }

    this.api.getCustomerOrders(customerId).subscribe({
      next: (data: OrderResponse[]) => {
        console.log('Customer orders API response:', data);

        this.orders = Array.isArray(data) ? data : [];

        console.log('Orders assigned to template:', this.orders);
        console.log('Number of orders:', this.orders.length);

        this.loading = false;
        this.cdr.detectChanges();
      },

      error: (err) => {
        console.error('Failed to load customer orders:', err);

        this.orders = [];
        this.error = 'Unable to load your orders.';
        this.loading = false;
        this.cdr.detectChanges();
      },
    });
  }
}
