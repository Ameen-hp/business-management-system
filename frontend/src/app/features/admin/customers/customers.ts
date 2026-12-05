
import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
} from '@angular/core';

import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';

import { ApiService } from '../../../core/guards/interceptors/services/api.service';
import { CustomerRequest, CustomerResponse } from '../../../shared/models/customer.model';
import { CommonModule } from '@angular/common';
import {NotificationService} from "../../../core/guards/interceptors/services/notification.service"
import { Router } from '@angular/router';
@Component({
  selector: 'app-customers',
  standalone: true,
  imports: [FormsModule, CommonModule],
  templateUrl: './customers.html',
  styleUrl: './customers.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CustomersComponent {
  constructor(
    private apiService: ApiService,
    private cdr: ChangeDetectorRef,
    private notification: NotificationService,
    private router:Router
  ) {}

  loading = false;
  submitted = false;

form = {
  name: '',
  email: '',
  phone: '',
  address: '',
  password: '',
  confirmPassword: ''
};

  saveCustomer(): void {
    const name = this.form.name.trim();
    const email = this.form.email.trim().toLowerCase();
    const phone = this.form.phone.trim();
    const address = this.form.address.trim();
    const password = this.form.password.trim();
    const confirmPassword = this.form.confirmPassword;

    if (!name || !email || !phone || !address || !password || !confirmPassword) {
      alert('Please fill in all required fields.');
      return;
    }

    if (password.length < 8) {
      alert('Password must contain at least 8 characters.');
      return;
    }

    if (password !== confirmPassword) {
      alert('Password and confirm password do not match.');
      return;
    }

    const request: CustomerRequest = {
      fullName: name,
      email,
      phone,
      address,
      password,
    };

    this.loading = true;
    this.cdr.markForCheck();

    this.apiService
      .createCustomer(request)
      .pipe(
        finalize(() => {
          this.loading = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (response: CustomerResponse) => {
          console.log('Customer registered successfully:', response);

          this.submitted = true;
          this.resetForm();

          this.notification.showSuccess('registration successfull!');
          this.router.navigate(['/login']);

          this.cdr.markForCheck();
        },

        error: (error: unknown) => {
          console.error('Customer registration failed:', error);

          this.notification.showError(
            error instanceof Error ? error.message : 'Unable to register customer. Please try again.',
          );

          this.cdr.markForCheck();
        },
      });
  }

  resetForm(): void {
    this.form = {
      name: '',
      email: '',
      phone: '',
      address: '',
      password: '',
      confirmPassword: '',
    };

    this.cdr.markForCheck();
  }

  currentYear = new Date().getFullYear();

  redirectOnLogin():void {
    this.router.navigate(['/login']);
  }
}
