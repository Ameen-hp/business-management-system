import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  OnInit,
  inject,
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';

import { ApiService } from '../../../core/guards/interceptors/services/api.service';

import { Payment, PaymentStatus } from '../../../shared/models/Payments.model';

@Component({
  selector: 'app-payments',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './payments.html',
  styleUrl: './payments.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaymentsComponent implements OnInit {
  private readonly api = inject(ApiService);

  private readonly cdr = inject(ChangeDetectorRef);

  payments: Payment[] = [];

  searchTerm = '';

  statusFilter: 'All' | PaymentStatus = 'All';

  loading = false;

  error = '';

  // Initialize component.
  ngOnInit(): void {
    this.loadPayments();
  }

  // Load payments using ApiService.
  loadPayments(): void {
    if (this.loading) {
      return;
    }

    this.loading = true;
    this.error = '';

    this.cdr.markForCheck();

    this.api
      .getAllPayments()
      .pipe(
        finalize(() => {
          this.loading = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (payments: Payment[]) => {
          this.payments = payments ?? [];

          console.log('Loaded payments:', this.payments);

          this.cdr.markForCheck();
        },

        error: (err: unknown) => {
          console.error('Unable to load payments:', err);

          const error = err as {
            error?: { message?: string };
          };

          this.error =
            error.error?.message ??
            'Unable to load payments. Please check the backend API and your access permissions.';

          this.cdr.markForCheck();
        },
      });
  }

  // Search and filter payments.
  get filteredPayments(): Payment[] {
    const term = this.searchTerm.trim().toLowerCase();

    return this.payments.filter((payment) => {
      const matchesSearch =
        String(payment.id).includes(term) ||
        String(payment.orderId).includes(term) ||
        (payment.stripeSessionId ?? '').toLowerCase().includes(term) ||
        (payment.stripePaymentIntentId ?? '').toLowerCase().includes(term);

      const matchesStatus =
        this.statusFilter === 'All' || payment.paymentStatus === this.statusFilter;

      return matchesSearch && matchesStatus;
    });
  }

  // Total amount successfully paid in GBP.
  get totalPaidAmount(): number {
    return this.payments
      .filter(
        (payment) => payment.paymentStatus === 'PAID' && payment.currency.toUpperCase() === 'GBP',
      )
      .reduce((total, payment) => total + payment.amount, 0);
  }

  // Pending payment count.
  get pendingPaymentsCount(): number {
    return this.payments.filter((payment) => payment.paymentStatus === 'PENDING').length;
  }

  // Successful payment count.
  get paidPaymentsCount(): number {
    return this.payments.filter((payment) => payment.paymentStatus === 'PAID').length;
  }

  // Failed and cancelled payment count.
  get failedPaymentsCount(): number {
    return this.payments.filter(
      (payment) => payment.paymentStatus === 'FAILED' || payment.paymentStatus === 'CANCELLED',
    ).length;
  }

  // Refunded payment count.
  get refundedPaymentsCount(): number {
    return this.payments.filter((payment) => payment.paymentStatus === 'REFUNDED').length;
  }

  // Payment status styling.
  getStatusClass(status: PaymentStatus): string {
    switch (status) {
      case 'PENDING':
        return 'bg-amber-100 text-amber-700';

      case 'PAID':
        return 'bg-green-100 text-green-700';

      case 'FAILED':
        return 'bg-red-100 text-red-700';

      case 'CANCELLED':
        return 'bg-slate-100 text-slate-700';

      case 'REFUNDED':
        return 'bg-purple-100 text-purple-700';
    }
  }
}
