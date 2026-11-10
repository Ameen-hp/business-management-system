
import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {ApiService} from '../../../core/guards/interceptors/services/api.service';
@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './login.html',
})
export class Login {

  loginId = '';
  password = '';
  showPassword = false;
  loading = false;
  error = '';

  constructor(
    private router: Router,
    private apiService: ApiService
  ) {}

  login(): void {

    this.error = '';

    const email = this.loginId.trim().toLowerCase();
    const password = this.password;

    if (!email || !password) {
      this.error = 'Please enter your email and password.';
      return;
    }

    this.loading = true;

    this.apiService.loginApi({
      email,
      password
    }).subscribe({

      next: (response) => {
       console.log('Login successful:', response);
        // Remove previous login information
        sessionStorage.removeItem('userId');
        sessionStorage.removeItem('customerId');
        sessionStorage.removeItem('fullName');
        sessionStorage.removeItem('role');
        sessionStorage.removeItem('accessToken');
        sessionStorage.removeItem('email');

        // Store authenticated user information
        sessionStorage.setItem('userId', response.userId.toString());
        sessionStorage.setItem('fullName', response.fullName);
        sessionStorage.setItem('email', response.email);
        sessionStorage.setItem('accessToken', response.accessToken);

        if (response.isAdmin) {

          sessionStorage.setItem('role', 'ADMIN');

          this.router.navigate(['/admin/dashboard']);

        } else {

          sessionStorage.setItem('role', 'CUSTOMER');
          sessionStorage.setItem(
            'customerId',
            response.userId.toString()
          );

          this.router.navigate(['/customer/catalog']);
        }

      },

      error: (err) => {

        if (err.status === 401) {
          this.error = 'Invalid email or password.';
        } else if (err.status === 403) {
          this.error = 'Your account is not authorized.';
        } else if (err.status === 0) {
          this.error = 'Unable to connect to the server. Please try again.';
        } else {
          this.error = err.error?.message || 'Login failed. Please try again.';
        }

        this.loading = false;
      },

      complete: () => {
        this.loading = false;
      }

    });
  }

  // Keep this method if your HTML calls submit()
  submit(): void {
    this.login();
  }
}
