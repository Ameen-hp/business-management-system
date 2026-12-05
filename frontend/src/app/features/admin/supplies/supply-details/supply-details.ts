import { CommonModule, DatePipe, DecimalPipe } from '@angular/common';
import { Component, ChangeDetectorRef, OnInit, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize, take, timeout } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';

import { ApiService } from '../../../../core/guards/interceptors/services/api.service';
import { Supply } from '../../../../shared/models/supply.model';
import {NotificationService} from "../../../../core/guards/interceptors/services/notification.service"
@Component({
  selector: 'app-supply-details',
  standalone: true,
  imports: [CommonModule, RouterLink, DatePipe, DecimalPipe],
  templateUrl: './supply-details.html',
  styleUrl: './supply-details.css',
})
export class SupplyDetails implements OnInit {
  private api = inject(ApiService);
  private route = inject(ActivatedRoute);
  private cdr = inject(ChangeDetectorRef);
  private notification = inject(NotificationService);
  supply: Supply | null = null;

  loading = false;
  saving = false;
  errorMessage = '';

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));

    if (!Number.isInteger(id) || id <= 0) {
      this.errorMessage = 'Invalid supply ID.';
      return;
    }

    this.loadSupply(id);
  }

  loadSupply(id?: number): void {
    const supplyId = id ?? Number(this.route.snapshot.paramMap.get('id'));

    if (!Number.isInteger(supplyId) || supplyId <= 0) {
      this.errorMessage = 'Invalid supply ID.';
      return;
    }

    this.loading = true;
    this.errorMessage = '';

    this.cdr.markForCheck();

    this.api
      .getSupplyById(supplyId)
      .pipe(
        take(1),
        timeout(15000),
        finalize(() => {
          this.loading = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (response) => {
          this.supply = response;
          this.cdr.markForCheck();
        },
        error: (error: unknown) => {
          console.error('Failed to load supply details:', error);

          this.supply = null;

          this.errorMessage =
            error instanceof HttpErrorResponse && error.status === 404
              ? 'Supply record not found.'
              : 'Unable to load supply details. Please try again.';

          this.cdr.markForCheck();
        },
      });
  }

  getStatusClass(status: Supply['status']): string {
    switch (status) {
      case 'ORDERED':
        return 'bg-blue-100 text-blue-700';

      case 'RECEIVED':
        return 'bg-emerald-100 text-emerald-700';

      case 'CANCELLED':
        return 'bg-red-100 text-red-700';

      default:
        return 'bg-slate-100 text-slate-700';
    }
  }

  get totalSupplyCost(): number {
    return (
      this.supply?.items.reduce((total, item) => total + item.orderedQuantity * item.unitCost, 0) ??
      0
    );
  }

  get totalReceivedCost(): number {
    return (
      this.supply?.items.reduce(
        (total, item) => total + item.receivedQuantity * item.unitCost,
        0,
      ) ?? 0
    );
  }

  // Receive all products in full.
  receiveSupply(): void {
    if (!this.supply || this.supply.status !== 'ORDERED' || this.saving) {
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to mark supply ${this.supply.supplyNumber} as received? All ordered quantities will be added to inventory.`,
    );

    if (!confirmed) {
      return;
    }

    const supplyId = this.supply.id;

    this.saving = true;
    this.errorMessage = '';

    this.api
      .receiveSupply(supplyId)
      .pipe(
        take(1),
        timeout(15000),
        finalize(() => {
          this.saving = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: () => {
          this.notification.showSuccess(`Supply ${this.supply?.supplyNumber} marked as received successfully.`);
          this.loadSupply(supplyId);
        },
        error: (error: unknown) => {
          this.notification.showSuccess(`Failed to mark supply ${this.supply?.supplyNumber} as received. Please check the backend error logs.`);
          console.error('Supply receiving error:', error);

          if (error instanceof HttpErrorResponse) {
            console.error('HTTP Status:', error.status);
            console.error('Backend Response:', error.error);
          }

          this.errorMessage = 'Unable to receive this supply. Please check the backend error logs.';

          this.cdr.markForCheck();
        },
      });
  }

  // Cancel an ORDERED supply.
  cancelSupply(): void {
    if (!this.supply || this.supply.status !== 'ORDERED' || this.saving) {
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to cancel supply ${this.supply.supplyNumber}?`,
    );

    if (!confirmed) {
      return;
    }

    const supplyId = this.supply.id;

    this.saving = true;
    this.errorMessage = '';

    this.api
      .cancelSupply(supplyId)
      .pipe(
        take(1),
        timeout(15000),
        finalize(() => {
          this.saving = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: () => {
          this.loadSupply(supplyId);
        },
        error: (error: unknown) => {
          console.error('Supply cancellation error:', error);

          if (error instanceof HttpErrorResponse) {
            console.error('HTTP Status:', error.status);
            console.error('Backend Response:', error.error);
          }

          this.errorMessage = 'Unable to cancel this supply. Please try again.';

          this.cdr.markForCheck();
        },
      });
  }
}
