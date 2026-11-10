import { Component, OnInit, ChangeDetectorRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { ApiService } from '../../../core/guards/interceptors/services/api.service';
import { OrderResponse, OrderStatus } from '../../../shared/models/order.model';

@Component({
  selector: 'app-orders',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './orders.html',
  styleUrl: './orders.css',
})
export class OrdersComponent implements OnInit {
  private readonly apiService = inject(ApiService);
  private readonly cdr = inject(ChangeDetectorRef);

  // ==================== SEARCH AND FILTERS ====================

  searchTerm = '';
  statusFilter: OrderStatus | 'All' = 'All';

  // ==================== DATA ====================

  orders: OrderResponse[] = [];
  selectedOrder: OrderResponse | null = null;

  // ==================== LOADING AND MESSAGES ====================

  loading = false;
  updatingOrderId: number | null = null;

  errorMessage = '';
  successMessage = '';

  // ==================== ORDER STATUSES ====================

  readonly orderStatuses: OrderStatus[] = [
    'Pending',
    'Confirmed',
    'Processing',
    'Shipped',
    'Completed',
    'Cancelled',
  ];

  ngOnInit(): void {
    this.loadOrders();
  }

  // ==================== LOAD ORDERS ====================

  loadOrders(): void {
    this.loading = true;
    this.errorMessage = '';
    this.cdr.detectChanges();

    this.apiService.getAllOrders().subscribe({
      next: (response: OrderResponse[]) => {
        this.orders = Array.isArray(response) ? response : [];

        if (this.selectedOrder) {
          this.selectedOrder =
            this.orders.find((order) => order.id === this.selectedOrder?.id) ?? null;
        }

        this.loading = false;
        this.cdr.detectChanges();

        console.log('Orders loaded:', this.orders.length);
      },

      error: (error) => {
        console.error('Failed to load orders:', error);

        this.orders = [];
        this.loading = false;
        this.errorMessage = error?.error?.message || 'Failed to load orders. Please try again.';

        this.cdr.detectChanges();
      },
    });
  }

  // ==================== SEARCH AND FILTER ====================

  get filteredOrders(): OrderResponse[] {
    const term = (this.searchTerm ?? '').trim().toLowerCase();

    return this.orders.filter((order) => {
      const matchesSearch =
        (order.orderNumber ?? '').toLowerCase().includes(term) ||
        (order.customerName ?? '').toLowerCase().includes(term) ||
        (order.customerEmail ?? '').toLowerCase().includes(term);

      const matchesStatus = this.statusFilter === 'All' || order.status === this.statusFilter;

      return matchesSearch && matchesStatus;
    });
  }

  // ==================== DASHBOARD COUNTS ====================

  get totalOrders(): number {
    return this.orders.length;
  }

  get pendingOrders(): number {
    return this.orders.filter((order) => order.status === 'Pending').length;
  }

  get inProgressOrders(): number {
    return this.orders.filter((order) =>
      ['Confirmed', 'Processing', 'Shipped'].includes(order.status),
    ).length;
  }

  get completedOrders(): number {
    return this.orders.filter((order) => order.status === 'Completed').length;
  }

  get cancelledOrders(): number {
    return this.orders.filter((order) => order.status === 'Cancelled').length;
  }

  // ==================== ORDER TOTALS ====================

  getOrderTotal(order: OrderResponse): number {
    return order.totalAmount ?? 0;
  }

  getTotalItems(order: OrderResponse): number {
    return (order.items ?? []).reduce((total, item) => total + (Number(item.quantity) || 0), 0);
  }

  // ==================== ORDER DETAILS ====================

  viewOrder(order: OrderResponse): void {
    this.selectedOrder = order;
    this.errorMessage = '';
    this.successMessage = '';
    this.cdr.detectChanges();
  }

  closeDetails(): void {
    this.selectedOrder = null;
    this.cdr.detectChanges();
  }

  // ==================== UPDATE ORDER STATUS ====================

  updateOrderStatus(order: OrderResponse, newStatus: OrderStatus): void {
    if (this.updatingOrderId !== null || order.status === newStatus) {
      return;
    }

    if (!this.isAllowedTransition(order.status, newStatus)) {
      this.errorMessage = `Order cannot move from ${order.status} to ${newStatus}.`;

      this.cdr.detectChanges();
      return;
    }

    if (newStatus === 'Cancelled') {
      const confirmed = window.confirm(
        `Are you sure you want to cancel order ${order.orderNumber}? ` +
          'The ordered quantities will be restored to inventory.',
      );

      if (!confirmed) {
        this.selectedOrder = { ...order };
        this.cdr.detectChanges();
        return;
      }
    }

    this.errorMessage = '';
    this.successMessage = '';
    this.updatingOrderId = order.id;
    this.cdr.detectChanges();

    this.apiService.updateOrderStatus(order.id, newStatus).subscribe({
      next: (updatedOrder: OrderResponse) => {
        this.orders = this.orders.map((existingOrder) =>
          existingOrder.id === updatedOrder.id ? updatedOrder : existingOrder,
        );

        if (this.selectedOrder?.id === updatedOrder.id) {
          this.selectedOrder = updatedOrder;
        }

        this.updatingOrderId = null;
        this.successMessage = `Order ${updatedOrder.orderNumber} updated to ${updatedOrder.status}.`;

        this.cdr.detectChanges();

        // Refresh the latest data from the backend.
        this.loadOrders();
      },

      error: (error) => {
        console.error('Failed to update order status:', error);

        this.updatingOrderId = null;
        this.errorMessage =
          error?.error?.message || 'Failed to update order status. Please try again.';

        const latestOrder = this.orders.find((existingOrder) => existingOrder.id === order.id);

        if (this.selectedOrder?.id === order.id && latestOrder) {
          this.selectedOrder = { ...latestOrder };
        }

        this.cdr.detectChanges();
      },
    });
  }

  // ==================== ALLOWED ORDER STATUS TRANSITIONS ====================

  private isAllowedTransition(current: OrderStatus, next: OrderStatus): boolean {
    if (current === next) {
      return true;
    }

    switch (current) {
      case 'Pending':
        return next === 'Confirmed' || next === 'Cancelled';

      case 'Confirmed':
        return next === 'Processing' || next === 'Cancelled';

      case 'Processing':
        return next === 'Shipped' || next === 'Cancelled';

      case 'Shipped':
        return next === 'Completed';

      case 'Completed':
      case 'Cancelled':
        return false;

      default:
        return false;
    }
  }

  getAvailableStatuses(order: OrderResponse): OrderStatus[] {
    return this.orderStatuses.filter(
      (status) => status === order.status || this.isAllowedTransition(order.status, status),
    );
  }

  // ==================== STATUS STYLING ====================

  getStatusClass(status: OrderStatus): string {
    switch (status) {
      case 'Pending':
        return 'bg-amber-100 text-amber-700';

      case 'Confirmed':
        return 'bg-blue-100 text-blue-700';

      case 'Processing':
        return 'bg-indigo-100 text-indigo-700';

      case 'Shipped':
        return 'bg-purple-100 text-purple-700';

      case 'Completed':
        return 'bg-green-100 text-green-700';

      case 'Cancelled':
        return 'bg-red-100 text-red-700';

      default:
        return '';
    }
  }
}
