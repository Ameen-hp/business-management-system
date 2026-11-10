
import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { finalize } from 'rxjs';

import { ApiService } from '../../../../core/guards/interceptors/services/api.service';

import {
  DashboardResponse,
  DashboardStat,
  RecentOrder,
  OrderStatus,
} from '../../../../shared/models/dashboard.model';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './admin-dashboard.html',
  styleUrl: './admin-dashboard.css',
})
export class AdminDashboard implements OnInit {

  constructor(private api: ApiService) {}

  today = new Date();

  dashboardData: DashboardResponse | null = null;

  isLoading = false;
  errorMessage = '';

  ngOnInit(): void {
    this.loadDashboardData();
  }

  // Load dashboard data from backend

  loadDashboardData(): void {

    if (this.isLoading) {
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';

    this.api.getDashboardData()
      .pipe(
        finalize(() => {
          this.isLoading = false;
        })
      )
      .subscribe({

        next: (response: DashboardResponse) => {
          this.dashboardData = response;
        },

        error: (error) => {

          console.error('Dashboard API error:', error);

          this.errorMessage =
            error.error?.message ||
            'Unable to load dashboard data. Please try again.';
        },

      });
  }

  // Dashboard statistics

  get stats(): DashboardStat[] {

    const data = this.dashboardData;

    if (!data) {
      return [];
    }

    return [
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
        value: `Rs ${Number(data.totalRevenue || 0).toLocaleString('en-PK', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })}`,
        description: 'Revenue from eligible orders',
        icon: 'wallet',
        iconClass: 'bg-emerald-50 text-emerald-600',
        trendClass: 'text-emerald-600',
      },
    ];
  }

  // Monthly sales and orders

  get salesData() {
    return this.dashboardData?.monthlySales ?? [];
  }

  // Recent orders

  get recentOrders(): RecentOrder[] {
    return this.dashboardData?.recentOrders ?? [];
  }

  // Inventory alerts

  get inventoryAlerts() {
    return this.dashboardData?.inventoryAlerts ?? [];
  }

  // Order status counts (latest five orders only)

  get completedOrders(): number {
    return this.recentOrders.filter(
      order => order.status === 'Completed'
    ).length;
  }

  get pendingOrders(): number {
    return this.recentOrders.filter(
      order => order.status === 'Pending'
    ).length;
  }

  get processingOrders(): number {
    return this.recentOrders.filter(
      order => order.status === 'Processing'
    ).length;
  }

  get cancelledOrders(): number {
    return this.recentOrders.filter(
      order => order.status === 'Cancelled'
    ).length;
  }

  // Maximum values for chart scaling

  get maxSales(): number {
    return Math.max(
      ...this.salesData.map(item => Number(item.sales)),
      1
    );
  }

  get maxOrders(): number {
    return Math.max(
      ...this.salesData.map(item => Number(item.orders)),
      1
    );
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

    return level === 'Critical'
      ? 'bg-red-50 text-red-700'
      : 'bg-amber-50 text-amber-700';
  }
}
