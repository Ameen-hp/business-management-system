import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { ApiService } from '../../../core/guards/interceptors/services/api.service';
import { Shipment } from '../../../shared/models/shipment.model';
interface shipment {
  id: number;
  shipmentNumber: string;
  orderNumber: string;
  orderStatus?: string;
  courier: string;
  trackingNumber?: string;
  shipmentDate: string;
  expectedDelivery: string;
  deliveryAddress: string;
  packageCount: number;
  weight: number;
  status: string;
  notes?: string;
}

interface TrackingStep {
  label: string;
  description: string;
}

@Component({
  selector: 'app-customer-order-tracker',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './customer-order-tracker.html',
  styleUrl: './customer-order-tracker.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CustomerOrderTracker implements OnInit {
  shipments: Shipment[] = [];
  loading = false;
  errorMessage = '';

  readonly trackingSteps: TrackingStep[] = [
    {
      label: 'Preparing',
      description: 'Your parcel is being prepared.',
    },
    {
      label: 'Ready to Dispatch',
      description: 'Your parcel is ready for dispatch.',
    },
    {
      label: 'Dispatched',
      description: 'Your parcel has been handed over to the courier.',
    },
    {
      label: 'In Transit',
      description: 'Your parcel is on its way.',
    },
    {
      label: 'Out for Delivery',
      description: 'Your parcel is out for delivery.',
    },
    {
      label: 'Delivered',
      description: 'Your parcel has been delivered successfully.',
    },
  ];

  constructor(
    private api: ApiService,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.loadMyShipments();
  }

  isLoading = false;
  loadMyShipments(): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.api.getMyShipments().subscribe({
      next: (response) => {
        this.shipments = response;
        this.isLoading = false;

        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error(error);

        this.errorMessage = 'Unable to load your shipments.';
        this.isLoading = false;

        this.cdr.detectChanges();
      },
    });
  }

  getNormalizedStatus(status: string | null | undefined): string {
    return (status ?? '')
      .trim()
      .toUpperCase()
      .replace(/[\s-]+/g, '_');
  }

  getShipmentStatusLabel(status: string): string {
    const normalized = this.getNormalizedStatus(status);

    const labels: Record<string, string> = {
      PREPARING: 'Preparing',
      READY_TO_DISPATCH: 'Ready to Dispatch',
      DISPATCHED: 'Dispatched',
      IN_TRANSIT: 'In Transit',
      OUT_FOR_DELIVERY: 'Out for Delivery',
      DELIVERED: 'Delivered',
      DELIVERY_FAILED: 'Delivery Failed',
      FAILED: 'Delivery Failed',
      RETURNED: 'Returned',
      CANCELLED: 'Cancelled',
    };

    return labels[normalized] ?? status;
  }

  getShipmentStatusClass(status: string): string {
    const normalized = this.getNormalizedStatus(status);

    if (normalized === 'DELIVERED') {
      return 'bg-emerald-100 text-emerald-700';
    }

    if (
      normalized === 'DELIVERY_FAILED' ||
      normalized === 'FAILED' ||
      normalized === 'RETURNED' ||
      normalized === 'CANCELLED'
    ) {
      return 'bg-red-100 text-red-700';
    }

    return 'bg-indigo-100 text-indigo-700';
  }

  getOrderStatusClass(status: string | undefined): string {
    const normalized = this.getNormalizedStatus(status);

    if (normalized === 'COMPLETED') {
      return 'bg-emerald-100 text-emerald-700';
    }

    if (normalized === 'CANCELLED') {
      return 'bg-red-100 text-red-700';
    }

    return 'bg-slate-100 text-slate-700';
  }

  getProgressIndex(status: string): number {
    const normalized = this.getNormalizedStatus(status);

    const progress: Record<string, number> = {
      PREPARING: 0,
      READY_TO_DISPATCH: 1,
      DISPATCHED: 2,
      IN_TRANSIT: 3,
      OUT_FOR_DELIVERY: 4,
      DELIVERED: 5,
    };

    return progress[normalized] ?? -1;
  }

  isStepCompleted(shipmentStatus: string, stepIndex: number): boolean {
    return this.getProgressIndex(shipmentStatus) > stepIndex;
  }

  isStepCurrent(shipmentStatus: string, stepIndex: number): boolean {
    return this.getProgressIndex(shipmentStatus) === stepIndex;
  }

  isShipmentProblematic(status: string): boolean {
    const normalized = this.getNormalizedStatus(status);

    return ['DELIVERY_FAILED', 'FAILED', 'RETURNED', 'CANCELLED'].includes(normalized);
  }

  getShipmentProblemMessage(status: string): string {
    const normalized = this.getNormalizedStatus(status);

    if (normalized === 'RETURNED') {
      return 'Your parcel has been returned. Please contact customer support for assistance.';
    }

    if (normalized === 'CANCELLED') {
      return 'This shipment has been cancelled.';
    }

    return 'Delivery was unsuccessful. Please contact customer support for further information.';
  }
}
