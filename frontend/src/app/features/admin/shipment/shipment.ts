import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';

import {
  Shipment,
  ShipmentStatus,
  EligibleShipmentOrder,
  CreateShipmentRequest,
  UpdateShipmentStatusRequest,
} from '../../../shared/models/shipment.model';

@Component({
  selector: 'app-shipments',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './shipment.html',
  styleUrl: './shipment.css',
})
export class ShipmentsComponent implements OnInit {
  private readonly apiUrl = 'http://localhost:8081/api/v1/shipments';

  shipments: Shipment[] = [];
  availableOrders: EligibleShipmentOrder[] = [];

  loading = false;
  loadingOrders = false;
  saving = false;

  errorMessage = '';
  successMessage = '';

  searchTerm = '';
  selectedStatus = 'All';

  showCreateForm = false;
  showDetailsModal = false;

  selectedShipment: Shipment | null = null;

  readonly shipmentStatuses: ShipmentStatus[] = [
    'Preparing',
    'Ready to Dispatch',
    'Dispatched',
    'In Transit',
    'Out for Delivery',
    'Delivered',
    'Delivery Failed',
    'Returned',
  ];

  newShipment: CreateShipmentRequest = this.emptyShipmentForm();

  constructor(private readonly http: HttpClient) {}

  ngOnInit(): void {
    this.loadShipments();
    this.loadEligibleOrders();
  }

  // Create a fresh shipment form.
  private emptyShipmentForm(): CreateShipmentRequest {
    return {
      orderId: 0,
      deliveryAddress: '',
      courier: '',
      trackingNumber: '',
      shipmentDate: new Date().toISOString().slice(0, 10),
      expectedDelivery: '',
      packageCount: 1,
      weight: 0,
      notes: '',
    };
  }

  // Load saved shipments from the backend.
  loadShipments(): void {
    this.loading = true;
    this.errorMessage = '';

    this.http.get<Shipment[]>(this.apiUrl).subscribe({
      next: (data) => {
        this.shipments = data ?? [];
        this.loading = false;
      },
      error: (error: HttpErrorResponse) => {
        this.loading = false;
        this.errorMessage = this.getErrorMessage(error, 'Unable to load shipments.');
      },
    });
  }

  // Load orders eligible for shipment creation.
  loadEligibleOrders(): void {
    this.loadingOrders = true;

    this.http.get<EligibleShipmentOrder[]>(`${this.apiUrl}/eligible-orders`).subscribe({
      next: (data) => {
        this.availableOrders = data ?? [];
        this.loadingOrders = false;
      },
      error: (error: HttpErrorResponse) => {
        this.availableOrders = [];
        this.loadingOrders = false;
        this.errorMessage = this.getErrorMessage(error, 'Unable to load eligible orders.');
      },
    });
  }

  // Dashboard summary counts.
  get totalShipments(): number {
    return this.shipments.length;
  }

  get deliveredShipments(): number {
    return this.shipments.filter((shipment) => shipment.status === 'Delivered').length;
  }

  get inTransitShipments(): number {
    return this.shipments.filter((shipment) =>
      ['Dispatched', 'In Transit', 'Out for Delivery'].includes(shipment.status),
    ).length;
  }

  get pendingShipments(): number {
    return this.shipments.filter(
      (shipment) => shipment.status === 'Preparing' || shipment.status === 'Ready to Dispatch',
    ).length;
  }

  // Search and filter shipment records.
  get filteredShipments(): Shipment[] {
    const term = this.searchTerm.trim().toLowerCase();

    return this.shipments.filter((shipment) => {
      const matchesSearch =
        !term ||
        shipment.shipmentNumber?.toLowerCase().includes(term) ||
        shipment.orderNumber?.toLowerCase().includes(term) ||
        shipment.courier?.toLowerCase().includes(term) ||
        shipment.trackingNumber?.toLowerCase().includes(term) ||
        shipment.deliveryAddress?.toLowerCase().includes(term);

      const matchesStatus =
        this.selectedStatus === 'All' || shipment.status === this.selectedStatus;

      return matchesSearch && matchesStatus;
    });
  }

  // Open the create shipment modal.
  openCreateForm(): void {
    this.newShipment = this.emptyShipmentForm();
    this.errorMessage = '';
    this.successMessage = '';
    this.showCreateForm = true;

    this.loadEligibleOrders();
  }

  closeCreateForm(): void {
    if (this.saving) {
      return;
    }

    this.showCreateForm = false;
  }

  // Create and save a shipment in the database.
  createShipment(): void {
    if (this.saving) {
      return;
    }

    this.errorMessage = '';
    this.successMessage = '';

    if (!this.newShipment.orderId) {
      this.errorMessage = 'Please select an eligible order.';
      return;
    }

    if (!this.newShipment.deliveryAddress.trim()) {
      this.errorMessage = 'Delivery address is required.';
      return;
    }

    if (!this.newShipment.courier.trim()) {
      this.errorMessage = 'Courier name is required.';
      return;
    }

    if (!this.newShipment.shipmentDate || !this.newShipment.expectedDelivery) {
      this.errorMessage = 'Please provide both shipment and expected delivery dates.';
      return;
    }

    if (this.newShipment.expectedDelivery < this.newShipment.shipmentDate) {
      this.errorMessage = 'Expected delivery cannot be before the shipment date.';
      return;
    }

    if (
      !Number.isInteger(Number(this.newShipment.packageCount)) ||
      this.newShipment.packageCount < 1
    ) {
      this.errorMessage = 'Package count must be at least 1.';
      return;
    }

    if (!Number.isFinite(Number(this.newShipment.weight)) || this.newShipment.weight <= 0) {
      this.errorMessage = 'Weight must be greater than zero.';
      return;
    }

    const payload: CreateShipmentRequest = {
      ...this.newShipment,
      orderId: Number(this.newShipment.orderId),
      deliveryAddress: this.newShipment.deliveryAddress.trim(),
      courier: this.newShipment.courier.trim(),
      trackingNumber: (this.newShipment.trackingNumber ?? '').trim(),
      notes: (this.newShipment.notes ?? '').trim(),
    };

    this.saving = true;

    this.http.post<Shipment>(this.apiUrl, payload).subscribe({
      next: () => {
        this.saving = false;
        this.showCreateForm = false;
        this.successMessage = 'Shipment created successfully.';
        this.newShipment = this.emptyShipmentForm();

        this.loadShipments();
        this.loadEligibleOrders();
      },
      error: (error: HttpErrorResponse) => {
        this.saving = false;
        this.errorMessage = this.getErrorMessage(error, 'Unable to create shipment.');
      },
    });
  }

  // Update shipment status through the backend API.
  updateStatus(shipment: Shipment, status: ShipmentStatus): void {
    if (this.saving || shipment.status === status) {
      return;
    }

    this.errorMessage = '';
    this.successMessage = '';

    const payload: UpdateShipmentStatusRequest = { status };

    this.saving = true;

    this.http.put<Shipment>(`${this.apiUrl}/${shipment.id}/status`, payload).subscribe({
      next: (updatedShipment) => {
        this.saving = false;

        // Update the details modal if this shipment is open.
        if (this.selectedShipment?.id === shipment.id && updatedShipment) {
          this.selectedShipment = updatedShipment;
        }

        this.successMessage = 'Shipment status updated successfully.';

        this.loadShipments();
      },
      error: (error: HttpErrorResponse) => {
        this.saving = false;

        this.errorMessage = this.getErrorMessage(error, 'Unable to update shipment status.');

        // Reload the saved status if the update fails.
        this.loadShipments();
      },
    });
  }

  // Open the details modal.
  viewDetails(shipment: Shipment): void {
    this.selectedShipment = shipment;
    this.showDetailsModal = true;
  }

  closeDetailsModal(): void {
    this.showDetailsModal = false;
    this.selectedShipment = null;
  }

  // Find the currently selected order.
  get selectedOrder(): EligibleShipmentOrder | undefined {
    return this.availableOrders.find((order) => order.id === Number(this.newShipment.orderId));
  }

  // Return the CSS class for each shipment status.
  getStatusClass(status: ShipmentStatus): string {
    const classes: Record<ShipmentStatus, string> = {
      Preparing: 'bg-yellow-100 text-yellow-800',
      'Ready to Dispatch': 'bg-blue-100 text-blue-800',
      Dispatched: 'bg-indigo-100 text-indigo-800',
      'In Transit': 'bg-purple-100 text-purple-800',
      'Out for Delivery': 'bg-orange-100 text-orange-800',
      Delivered: 'bg-green-100 text-green-800',
      'Delivery Failed': 'bg-red-100 text-red-800',
      Returned: 'bg-gray-100 text-gray-800',
    };

    return classes[status] ?? 'bg-gray-100 text-gray-800';
  }

  // Calculate the total quantity of all products in an order.
  getTotalUnits(order: EligibleShipmentOrder): number {
    return (order.items ?? []).reduce((total, item) => total + Number(item.quantity || 0), 0);
  }

  // Extract a useful error message from an HTTP response.
  private getErrorMessage(error: HttpErrorResponse, fallback: string): string {
    if (typeof error.error === 'string' && error.error.trim()) {
      return error.error;
    }

    if (error.error?.message) {
      return error.error.message;
    }

    if (error.status === 0) {
      return (
        'Cannot connect to the backend. ' + 'Check that the Spring Boot application is running.'
      );
    }

    if (error.status === 404) {
      return (
        'The requested shipment API endpoint was not found. ' +
        'Check the backend controller and URL.'
      );
    }

    return fallback;
  }
}
