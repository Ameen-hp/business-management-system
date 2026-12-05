
import { Component, OnInit, ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';
import { ApiService } from '../../../core/guards/interceptors/services/api.service';
import { CustomerResponse } from '../../../shared/models/customer.model';
import {NotificationService} from "../../../core/guards/interceptors/services/notification.service"
@Component({
  selector: 'app-customer-requests',
  imports: [],
  templateUrl: './customer-requests.html',
  styleUrl: './customer-requests.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CustomerRequests implements OnInit {

  constructor(
    private apiService: ApiService,
    private cdr: ChangeDetectorRef,
    private notification: NotificationService
  ) {}

  customerRequests: CustomerResponse[] = [];
  approvedCustomers: CustomerResponse[] = [];

  loading = false;
  approvedLoading = false;

  approvingCustomerId: number | null = null;

  successMessage = '';
  errorMessage = '';

  activeSection: 'I' | 'A' = 'I';

  ngOnInit(): void {
    this.getAllCustomerRequests();
    this.getApprovedCustomers();
  }

  // ==========================================
  // GET PENDING CUSTOMERS
  // ==========================================

  getAllCustomerRequests(): void {

    this.loading = true;
    this.errorMessage = '';

    this.cdr.markForCheck();

    this.apiService.getAllCustomers('I').subscribe({

      next: (response: CustomerResponse[]) => {

        this.customerRequests = response ?? [];
        this.loading = false;

        console.log('Pending Customers:', this.customerRequests);

        this.cdr.markForCheck();
      },

      error: (error) => {

        this.loading = false;
        this.errorMessage = 'Unable to load pending customers.';

        console.error('Pending customers error:', error);

        this.cdr.markForCheck();
      }

    });
  }

  // ==========================================
  // GET APPROVED CUSTOMERS
  // ==========================================

  getApprovedCustomers(): void {

    this.approvedLoading = true;
    this.errorMessage = '';

    this.cdr.markForCheck();

    // A = Approved according to your status convention
    this.apiService.getAllCustomers('A').subscribe({

      next: (response: CustomerResponse[]) => {

        this.approvedCustomers = response ?? [];
        this.approvedLoading = false;

        console.log('Approved Customers:', this.approvedCustomers);

        this.cdr.markForCheck();
      },

      error: (error) => {

        this.approvedLoading = false;
        this.errorMessage = 'Unable to load approved customers.';

        console.error('Approved customers error:', error);

        this.cdr.markForCheck();
      }

    });
  }

  // ==========================================
  // APPROVE CUSTOMER
  // ==========================================

 approveCustomer(customer: CustomerResponse): void {

  if (!customer.id || this.approvingCustomerId !== null) {
    return;
  }

  this.approvingCustomerId = customer.id;

  this.cdr.markForCheck();

  this.apiService.approveCustomer(customer.id).subscribe({

    next: (response: any) => {

      // Remove customer from pending list
      this.customerRequests = this.customerRequests.filter(
        item => item.id !== customer.id
      );

      // Show success notification
      this.notification.showSuccess(
        typeof response === 'string'
          ? response
          : 'approved successfully!'
      );

      // Clear approval loading
      this.approvingCustomerId = null;

      // Reload approved customers
      this.getApprovedCustomers();

      console.log('Approval response:', response);

      this.cdr.markForCheck();
    },

    error: (error) => {

      this.approvingCustomerId = null;

      // Show error notification
      this.notification.showError(
        error.error?.message ||
        'Unable to approve customer. Please try again.'
      );

      console.error('Customer approval error:', error);

      this.cdr.markForCheck();
    }

  });
}

  // ==========================================
  // OPEN APPROVED CUSTOMERS
  // ==========================================

  openApprovedCustomers(): void {

    this.activeSection = 'A';

    // Load latest approved customers when opening section
    this.getApprovedCustomers();

    this.cdr.markForCheck();
  }

  // ==========================================
  // REFRESH CURRENT SECTION
  // ==========================================

  refreshCurrentSection(): void {

    if (this.activeSection === 'I') {
      this.getAllCustomerRequests();
    } else {
      this.getApprovedCustomers();
    }

  }

  // ==========================================
  // SWITCH TO PENDING
  // ==========================================

  openPendingCustomers(): void {

    this.activeSection = 'I';

    this.getAllCustomerRequests();

    this.cdr.markForCheck();
  }

}
