import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  OnInit,
  NgZone,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { finalize } from 'rxjs';
import { ApiService } from '../../../core/guards/interceptors/services/api.service';
import {NotificationService} from "../../../core/guards/interceptors/services/notification.service"
import {
  Shipment,
  ShipmentStatus,
  EligibleShipmentOrder,
  CreateShipmentRequest,
  UpdateShipmentStatusRequest,
} from '../../../shared/models/shipment.model';
import { CustomerResponse } from '../../../shared/models/customer.model';
@Component({
  selector: 'app-shipments',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './shipment.html',
  styleUrl: './shipment.css',
  changeDetection: ChangeDetectionStrategy.Default,
})
export class ShipmentsComponent implements OnInit {
  private readonly apiUrl = 'http://localhost:8082/api/v1/shipments';

  constructor(
    private readonly http: HttpClient,
    private readonly cdr: ChangeDetectorRef,
    private readonly ngZone: NgZone,
    private api: ApiService,
    private notification: NotificationService
  ) {}

  // ==============================
  // DATA
  // ==============================

  shipments: Shipment[] = [];
  availableOrders: EligibleShipmentOrder[] = [];
  currentCustomer: CustomerResponse | null = null;
  // ==============================
  // LOADING STATES
  // ==============================

  loading = false;
  loadingOrders = false;
  saving = false;
  loadingCustomer = false;
  // ==============================
  // MESSAGES
  // ==============================

  errorMessage = '';
  successMessage = '';

  // ==============================
  // SEARCH AND FILTERS
  // ==============================

  searchTerm = '';
  selectedStatus = 'All';

  // ==============================
  // MODALS
  // ==============================

  showCreateForm = false;
  showDetailsModal = false;

  selectedShipment: Shipment | null = null;

  // ==============================
  // SHIPMENT STATUSES
  // ==============================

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

  // ==============================
  // CREATE SHIPMENT FORM
  // ==============================

  newShipment: CreateShipmentRequest = this.emptyShipmentForm();

  ngOnInit(): void {
    this.loadShipments();
    this.loadEligibleOrders();
  }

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

  // ==============================
  // LOAD SHIPMENTS
  // ==============================

  loadShipments(): void {
    if (this.loading) {
      return;
    }

    this.loading = true;
    this.errorMessage = '';

    this.cdr.detectChanges();

    console.log('Requesting shipments:', this.apiUrl);

    this.http
      .get<Shipment[]>(this.apiUrl)
      .pipe(
        finalize(() => {
          this.ngZone.run(() => {
            this.loading = false;
            this.cdr.detectChanges();
          });
        }),
      )
      .subscribe({
        next: (data) => {
          this.ngZone.run(() => {
            console.log('API response:', data);

            this.shipments = Array.isArray(data) ? [...data] : [];

            console.log('Shipment array:', this.shipments);
            console.log('Shipment count:', this.shipments.length);

            this.cdr.detectChanges();
          });
        },

        error: (error: HttpErrorResponse) => {
          this.ngZone.run(() => {
            this.shipments = [];

            this.errorMessage = this.getErrorMessage(error, 'Unable to load shipments.');

            console.error('Shipment API error:', error);

            this.cdr.detectChanges();
          });
        },
      });
  }

  getCustomerData(customerId: number | null | undefined): void {
    // Clear previous customer information
    this.currentCustomer = null;
    this.loadingCustomer = false;

    if (customerId == null || customerId <= 0) {
      return;
    }

    this.loadingCustomer = true;

    console.log('Fetching customer ID:', customerId);

    this.api
      .getCustomerById(customerId)
      .pipe(
        finalize(() => {
          this.loadingCustomer = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (customer) => {
  this.currentCustomer = customer;

  // Automatically populate delivery address
  this.newShipment.deliveryAddress = customer.address || '';

  console.log('Customer information loaded:', customer);

  this.cdr.markForCheck();
},

        error: (error: HttpErrorResponse) => {
          this.currentCustomer = null;

          console.error('Error fetching customer information:', error);

          this.errorMessage = this.getErrorMessage(error, 'Unable to load customer information.');

          this.cdr.markForCheck();
        },
      });
  }

 onOrderChange(): void {
  const order = this.selectedOrder;

  console.log('Selected order:', order);

  this.currentCustomer = null;
  this.newShipment.deliveryAddress = '';

  if (!order?.customerId) {
    console.warn('Customer ID is missing for selected order');
    return;
  }

  console.log('Fetching customer ID:', order.customerId);

  this.getCustomerData(order.customerId);
}
  // ==============================
  // LOAD ELIGIBLE ORDERS
  // ==============================

  loadEligibleOrders(): void {
    if (this.loadingOrders) {
      return;
    }

    this.loadingOrders = true;

    this.cdr.markForCheck();

    console.log('Loading eligible orders...');

    this.http
      .get<EligibleShipmentOrder[]>(`${this.apiUrl}/eligible-orders`)
      .pipe(
        finalize(() => {
          this.loadingOrders = false;
          this.cdr.markForCheck();

          console.log('Eligible orders loading completed.');
        }),
      )
      .subscribe({
        next: (data) => {
          this.availableOrders = Array.isArray(data) ? data : [];

          console.log('Loaded eligible orders:', this.availableOrders);
          console.log('Total eligible orders:', this.availableOrders.length);

          this.cdr.markForCheck();
        },

        error: (error: HttpErrorResponse) => {
          this.availableOrders = [];

          this.errorMessage = this.getErrorMessage(error, 'Unable to load eligible orders.');

          console.error('Failed to load eligible orders:', error);

          this.cdr.markForCheck();
        },
      });
  }

  // ==============================
  // DASHBOARD COUNTS
  // ==============================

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

  // ==============================
  // SEARCH AND FILTER SHIPMENTS
  // ==============================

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

  // ==============================
  // CREATE SHIPMENT MODAL
  // ==============================

  openCreateForm(): void {
    this.newShipment = this.emptyShipmentForm();

    this.errorMessage = '';
    this.successMessage = '';

    this.showCreateForm = true;
    this.generateTrackingNumber();
    this.loadEligibleOrders();
    console.log("get customer order id ",this.selectedOrder?.customerId);
    this.getCustomerData(this.selectedOrder?.customerId ?? null);
    this.cdr.markForCheck();
    
  }

  closeCreateForm(): void {
    if (this.saving) {
      return;
    }

    this.showCreateForm = false;

    this.cdr.markForCheck();
  }

  // ==============================
  // SELECTED ORDER
  // ==============================

get selectedOrder(): EligibleShipmentOrder | undefined {
  return this.availableOrders.find(
    (order) => order.id === Number(this.newShipment.orderId)
  );
}

  // ==============================
  // CREATE SHIPMENT
  // ==============================

  createShipment(): void {
    if (this.saving) {
      return;
    }

    this.errorMessage = '';
    this.successMessage = '';

    // Validate order selection
    if (!this.newShipment.orderId) {
      this.errorMessage = 'Please select an eligible order.';
      this.cdr.markForCheck();
      return;
    }

    const selectedOrder = this.selectedOrder;

    if (!selectedOrder) {
      this.errorMessage = 'Selected order could not be found. Please select again.';

      this.cdr.markForCheck();
      return;
    }

    // Validate customer ID
    if (selectedOrder.customerId == null) {
      this.errorMessage = 'Customer ID is missing for the selected order.';

      this.cdr.markForCheck();
      return;
    }

    // Validate delivery address
    if (!this.newShipment.deliveryAddress.trim()) {
      this.errorMessage = 'Delivery address is required.';
      this.cdr.markForCheck();
      return;
    }

    // Validate courier
    if (!this.newShipment.courier.trim()) {
      this.errorMessage = 'Courier name is required.';
      this.cdr.markForCheck();
      return;
    }

    // Validate dates
    if (!this.newShipment.shipmentDate || !this.newShipment.expectedDelivery) {
      this.errorMessage = 'Please provide both shipment and expected delivery dates.';

      this.cdr.markForCheck();
      return;
    }

    if (this.newShipment.expectedDelivery < this.newShipment.shipmentDate) {
      this.errorMessage = 'Expected delivery cannot be before the shipment date.';

      this.cdr.markForCheck();
      return;
    }

    // Validate package count
    if (
      !Number.isInteger(Number(this.newShipment.packageCount)) ||
      Number(this.newShipment.packageCount) < 1
    ) {
      this.errorMessage = 'Package count must be at least 1.';

      this.cdr.markForCheck();
      return;
    }

    // Validate weight
    if (!Number.isFinite(Number(this.newShipment.weight)) || Number(this.newShipment.weight) <= 0) {
      this.errorMessage = 'Weight must be greater than zero.';

      this.cdr.markForCheck();
      return;
    }

    // Prepare API payload
    const payload: CreateShipmentRequest = {
      ...this.newShipment,
      orderId: Number(this.newShipment.orderId),
      deliveryAddress: this.newShipment.deliveryAddress.trim(),
      courier: this.newShipment.courier.trim(),
      trackingNumber: (this.newShipment.trackingNumber ?? '').trim(),
      packageCount: Number(this.newShipment.packageCount),
      weight: Number(this.newShipment.weight),
      notes: (this.newShipment.notes ?? '').trim(),
    };

    console.log('Selected order:', selectedOrder);
    console.log('Customer ID:', selectedOrder.customerId);
    console.log('Creating shipment payload:', payload);

    this.saving = true;

    this.cdr.markForCheck();

    this.http
      .post<Shipment>(this.apiUrl, payload)
      .pipe(
        finalize(() => {
          this.saving = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (createdShipment) => {

          this.notification.showSuccess('Shipment created successfully.');
          console.log('Shipment created successfully:', createdShipment);

          this.showCreateForm = false;

          this.successMessage = 'Shipment created successfully.';

          this.newShipment = this.emptyShipmentForm();

          this.loadShipments();
          this.loadEligibleOrders();

          this.cdr.markForCheck();
        },

        error: (error: HttpErrorResponse) => {
          this.errorMessage = this.getErrorMessage(error, 'Unable to create shipment.');

          console.error('Failed to create shipment:', error);

          this.cdr.markForCheck();
        },
      });
  }

  // ==============================
  // UPDATE SHIPMENT STATUS
  // ==============================

  updateStatus(shipment: Shipment, status: ShipmentStatus): void {
    if (this.saving || shipment.status === status) {
      return;
    }

    this.errorMessage = '';
    this.successMessage = '';

    const payload: UpdateShipmentStatusRequest = {
      status,
    };

    this.saving = true;

    this.cdr.markForCheck();

    console.log('Updating shipment status:', {
      shipmentId: shipment.id,
      status,
    });

    this.http
      .put<Shipment>(`${this.apiUrl}/${shipment.id}/status`, payload)
      .pipe(
        finalize(() => {
          this.saving = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (updatedShipment) => {
          this.notification.showSuccess(`Shipment status updated to "${status}".`);
          console.log('Shipment status updated:', updatedShipment);

          if (this.selectedShipment?.id === shipment.id && updatedShipment) {
            this.selectedShipment = updatedShipment;
          }

          this.successMessage = 'Shipment status updated successfully.';

          this.loadShipments();

          this.cdr.markForCheck();
        },

        error: (error: HttpErrorResponse) => {
          this.errorMessage = this.getErrorMessage(error, 'Unable to update shipment status.');

          console.error('Failed to update shipment status:', error);

          this.cdr.markForCheck();
        },
      });
  }

  // ==============================
  // SHIPMENT DETAILS MODAL
  // ==============================

  viewDetails(shipment: Shipment): void {
    this.selectedShipment = shipment;

    this.showDetailsModal = true;

    this.cdr.markForCheck();
  }

  closeDetailsModal(): void {
    this.showDetailsModal = false;

    this.selectedShipment = null;

    this.cdr.markForCheck();
  }

  // ==============================
  // SHIPMENT STATUS CSS
  // ==============================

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

  // ==============================
  // TOTAL ORDER UNITS
  // ==============================

  getTotalUnits(order: EligibleShipmentOrder): number {
    return (order.items ?? []).reduce((total, item) => total + Number(item.quantity || 0), 0);
  }

  // ==============================
  // ERROR HANDLING
  // ==============================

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

    if (error.status === 500) {
      return (
        'Internal server error. Please check the Spring Boot console ' +
        'for the actual backend exception.'
      );
    }

    return fallback;
  }

  openDetailsModal(shipment: Shipment): void {
    this.selectedShipment = shipment;
    this.showDetailsModal = true;
  }


generateTrackingNumber(): void {
  const prefix = 'TRK-';

  const existingNumbers = this.shipments
    .map(s => s.trackingNumber)
    .filter((num): num is string =>
      typeof num === 'string' && num.startsWith(prefix)
    )
    .map(num => parseInt(num.replace(prefix, ''), 10))
    .filter(num => !isNaN(num));

  const nextNumber = existingNumbers.length > 0
    ? Math.max(...existingNumbers) + 1
    : 1;

  this.newShipment.trackingNumber =
    `${prefix}${String(nextNumber).padStart(3, '0')}`;
}

courierServices: string[] = [
  'TCS',
  'Leopards Courier',
  'M&P Courier',
  'Pakistan Post',
  'Trax',
  'BlueEX',
  'Call Courier',
  'PostEx',
  'DHL',
  'FedEx',
];
  
}
