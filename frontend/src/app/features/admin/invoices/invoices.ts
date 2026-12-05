import { Component, OnInit, ChangeDetectorRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../../core/guards/interceptors/services/api.service';
import {NotificationService} from "../../../core/guards/interceptors/services/notification.service"
type InvoiceStatus = 'Issued' | 'Partially Paid' | 'Paid' | 'Overdue';

interface InvoiceItem {
  productName: string;
  sku: string;
  quantity: number;
  unitPrice: number;
}

interface Invoice {
  id: number;
  invoiceNumber: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  invoiceDate: string;
  dueDate: string;
  items: InvoiceItem[];
  amountPaid: number;
  status: InvoiceStatus;
}

interface InvoiceApiItem {
  productId: number | null;
  productName: string;
  sku: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

interface InvoiceApiResponse {
  id: number;
  invoiceNumber: string;
  orderId: number;
  customerId: number;
  issueDate: string;
  totalAmount: number;
  paymentStatus: string;
  items: InvoiceApiItem[];
}

@Component({
  selector: 'app-invoices',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './invoices.html',
  styleUrl: './invoices.css',
})
export class Invoices implements OnInit {
  private apiService = inject(ApiService);
  private cdr = inject(ChangeDetectorRef);
  private notification = inject(NotificationService);

  searchTerm = '';
  statusFilter = 'All';
  selectedInvoice: Invoice | null = null;

  invoices: Invoice[] = [];
  loading = false;
  errorMessage = '';

  ngOnInit(): void {
    this.loadInvoices();
  }

  loadInvoices(): void {
    this.loading = true;
    this.errorMessage = '';

    this.apiService.getAllInvoices().subscribe({
      next: (response: InvoiceApiResponse[]) => {
        this.invoices = (response ?? []).map((apiInvoice) => this.mapInvoice(apiInvoice));
        console.log('all invoices loaded ', this.invoices);
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Failed to load invoices:', error);

        this.invoices = [];
        this.loading = false;
        this.errorMessage = error?.error?.message || 'Unable to load invoices. Please try again.';

        this.cdr.detectChanges();
      },
    });
  }

  private mapInvoice(apiInvoice: InvoiceApiResponse): Invoice {
    return {
      id: apiInvoice.id,
      invoiceNumber: apiInvoice.invoiceNumber,
      orderNumber: `ORD-${apiInvoice.orderId}`,
      customerName: `Customer #${apiInvoice.customerId}`,
      customerEmail: '',
      invoiceDate: apiInvoice.issueDate,
      dueDate: '',
      amountPaid: 0,
      status: this.mapStatus(apiInvoice.paymentStatus),
      items: (apiInvoice.items ?? []).map((item) => ({
        productName: item.productName,
        sku: item.sku,
        quantity: item.quantity,
        unitPrice: Number(item.unitPrice),
      })),
    };
  }

  private mapStatus(status: string): InvoiceStatus {
    switch ((status ?? '').toUpperCase()) {
      case 'PAID':
        return 'Paid';

      case 'PARTIALLY_PAID':
        return 'Partially Paid';

      case 'OVERDUE':
        return 'Overdue';

      case 'UNPAID':
      default:
        return 'Issued';
    }
  }

  get filteredInvoices(): Invoice[] {
    const term = this.searchTerm.trim().toLowerCase();

    return this.invoices.filter((invoice) => {
      const matchesSearch =
        invoice.invoiceNumber.toLowerCase().includes(term) ||
        invoice.orderNumber.toLowerCase().includes(term) ||
        invoice.customerName.toLowerCase().includes(term) ||
        invoice.customerEmail.toLowerCase().includes(term);

      const matchesStatus = this.statusFilter === 'All' || invoice.status === this.statusFilter;

      return matchesSearch && matchesStatus;
    });
  }

  getInvoiceTotal(invoice: Invoice): number {
    return invoice.items.reduce((total, item) => total + item.quantity * item.unitPrice, 0);
  }

  getBalance(invoice: Invoice): number {
    return Math.max(0, this.getInvoiceTotal(invoice) - invoice.amountPaid);
  }

  get totalInvoiced(): number {
    return this.invoices.reduce((total, invoice) => total + this.getInvoiceTotal(invoice), 0);
  }

  get totalOutstanding(): number {
    return this.invoices.reduce((total, invoice) => total + this.getBalance(invoice), 0);
  }

  get paidInvoicesCount(): number {
    return this.invoices.filter((invoice) => invoice.status === 'Paid').length;
  }

  get overdueInvoicesCount(): number {
    return this.invoices.filter((invoice) => invoice.status === 'Overdue').length;
  }

  viewInvoice(invoice: Invoice): void {
    this.selectedInvoice = invoice;
  }

  closeInvoice(): void {
    this.selectedInvoice = null;
  }

  printInvoice(): void {
    window.print();
  }

  getStatusClass(status: InvoiceStatus): string {
    switch (status) {
      case 'Issued':
        return 'bg-blue-100 text-blue-700';
      case 'Partially Paid':
        return 'bg-amber-100 text-amber-700';
      case 'Paid':
        return 'bg-green-100 text-green-700';
      case 'Overdue':
        return 'bg-red-100 text-red-700';
    }
  }

  // email sending method
  sendingInvoiceId: number | null = null;

  sendInvoiceEmail(invoiceId: number): void {
    if (this.sendingInvoiceId !== null) {
      return;
    }

    this.sendingInvoiceId = invoiceId;

    this.apiService.sendInvoiceEmail(invoiceId).subscribe({
      next: (response) => {
        this.sendingInvoiceId = null;
        this.notification.showSuccess(response.message || 'Invoice emailed to the customer successfully.');

      },

      error: (error) => {
        this.sendingInvoiceId = null;

        this.notification.showError(
          error?.error?.message || 'Unable to send the invoice email. Please try again.'
        );
      },
    });
  }
}
