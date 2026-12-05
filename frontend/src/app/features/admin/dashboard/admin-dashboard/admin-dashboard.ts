import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { finalize, timeout } from 'rxjs';

import { ApiService } from '../../../../core/guards/interceptors/services/api.service';
import {
  DashboardResponse,
  DashboardStat,
  OrderStatus,
  RecentOrder,
} from '../../../../shared/models/dashboard.model';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './admin-dashboard.html',
  styleUrl: './admin-dashboard.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminDashboard implements OnInit {
  constructor(
    private api: ApiService,
    private cdr: ChangeDetectorRef,
  ) {}

  readonly today = new Date();

  dashboardData: DashboardResponse | null = null;

  isLoading = false;
  errorMessage = '';

  // Cached dashboard values
  stats: DashboardStat[] = [];

  salesData: DashboardResponse['monthlySales'] = [];

  recentOrders: RecentOrder[] = [];

  inventoryAlerts: DashboardResponse['inventoryAlerts'] = [];

  completedOrders = 0;
  pendingOrders = 0;
  processingOrders = 0;
  cancelledOrders = 0;

  maxSales = 1;
  maxOrders = 1;

  // Initialize dashboard
  ngOnInit(): void {
    this.loadDashboardData();
  }

  // Load dashboard data
  loadDashboardData(): void {
    if (this.isLoading) {
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';

    this.cdr.markForCheck();

    console.time('Dashboard API Duration');

    this.api
      .getDashboardData()
      .pipe(
        // Prevent indefinite loading
        timeout({ first: 30000 }),

        // Always reset loading state
        finalize(() => {
          this.isLoading = false;

          console.timeEnd('Dashboard API Duration');

          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        // Successful API response
        next: (response: DashboardResponse) => {
          console.log('Dashboard response received:', response);

          this.dashboardData = response;

          this.prepareDashboardData(response);

          console.log('Dashboard data prepared successfully.');

          // Update OnPush component view
          this.cdr.markForCheck();
        },

        // API error handling
        error: (error) => {
          console.error('Dashboard API error:', error);

          this.errorMessage =
            error.name === 'TimeoutError'
              ? 'Dashboard request timed out. Please try again.'
              : error.error?.message || 'Unable to load dashboard data. Please try again.';

          this.cdr.markForCheck();
        },
      });
  }

  // Prepare all dashboard calculations once
  private prepareDashboardData(data: DashboardResponse): void {
    // Dashboard statistics
    this.stats = [
      {
        title: 'Total Products',
        value: Number(data.totalProducts || 0).toLocaleString(),
        description: 'Total registered products',
        icon: 'package',
        iconClass: 'bg-blue-50 text-blue-600',
        trendClass: 'text-emerald-600',
      },

      {
        title: 'Total Customers',
        value: Number(data.totalCustomers || 0).toLocaleString(),
        description: 'Total registered customers',
        icon: 'users',
        iconClass: 'bg-violet-50 text-violet-600',
        trendClass: 'text-emerald-600',
      },

      {
        title: 'Total Orders',
        value: Number(data.totalOrders || 0).toLocaleString(),
        description: 'Total recorded orders',
        icon: 'shopping-cart',
        iconClass: 'bg-amber-50 text-amber-600',
        trendClass: 'text-emerald-600',
      },

      {
        title: 'Total Revenue',
        value: `$ ${Number(data.totalRevenue || 0).toLocaleString('en-US', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })}`,
        description: 'Revenue from eligible orders',
        icon: 'wallet',
        iconClass: 'bg-emerald-50 text-emerald-600',
        trendClass: 'text-emerald-600',
      },
    ];

    // Monthly sales performance
    this.salesData = (data.monthlySales ?? []).map((item) => ({
      ...item,
      sales: Number(item.sales) || 0,
      orders: Number(item.orders) || 0,
    }));

    this.maxSales = Math.max(1, ...this.salesData.map((item) => item.sales));

    this.maxOrders = Math.max(1, ...this.salesData.map((item) => item.orders));

    // Recent orders
    this.recentOrders = data.recentOrders ?? [];

    this.completedOrders = 0;
    this.pendingOrders = 0;
    this.processingOrders = 0;
    this.cancelledOrders = 0;

    for (const order of this.recentOrders) {
      switch (order.status) {
        case 'Completed':
          this.completedOrders++;
          break;

        case 'Pending':
          this.pendingOrders++;
          break;

        case 'Processing':
          this.processingOrders++;
          break;

        case 'Cancelled':
          this.cancelledOrders++;
          break;
      }
    }

    // Inventory alerts
    this.inventoryAlerts = data.inventoryAlerts ?? [];
  }

  // Refresh dashboard
  refreshDashboard(): void {
    this.loadDashboardData();
  }

  // Order status styling
  statusClass(status: OrderStatus): string {
    const classes: Record<OrderStatus, string> = {
      Completed: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',

      Processing: 'bg-blue-50 text-blue-700 ring-blue-600/20',

      Pending: 'bg-amber-50 text-amber-700 ring-amber-600/20',

      Cancelled: 'bg-red-50 text-red-700 ring-red-600/20',
    };

    return classes[status];
  }

  // Inventory alert styling
  alertClass(level: string): string {
    return level === 'Critical' ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-700';
  }
}