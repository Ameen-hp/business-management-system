import { Component, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ApiService } from '../../../core/guards/interceptors/services/api.service';
import { CaptchaVerifyResponse } from '../../../shared/models/captcha';

interface CaptchaChallenge {
  challengeId: string;
  question: string;
  items: string[];
}

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './login.html',
})
export class Login {
  // =========================
  // LOGIN VARIABLES
  // =========================

  loginId = '';
  password = '';
  showPassword = false;
  loading = false;
  error = '';

  // =========================
  // CAPTCHA VARIABLES
  // =========================

  showCaptchaBox = false;

  captchaLoading = false;
  captchaVerifying = false;

  captchaVerified = false;

  captcha: CaptchaChallenge | null = null;

  selectedCaptchaItem: string | null = null;

  captchaError = '';

  captchaVerificationToken: string | null = null;
  currentYear = new Date().getFullYear();
  constructor(
    private router: Router,
    private apiService: ApiService,
    private cdr: ChangeDetectorRef,
  ) {}

  // =========================
  // CAPTCHA DISPLAY
  // =========================

  showCaptcha(): void {
    console.log('SHOW CAPTCHA CLICKED', { loading: this.loading });
    this.showCaptchaBox = true;

    this.loadCaptcha();
  }

  // =========================
  // CAPTCHA LOADING
  // =========================

  loadCaptcha(): void {
    this.captchaLoading = true;

    this.captchaError = '';

    this.selectedCaptchaItem = null;

    this.captchaVerified = false;

    this.captchaVerificationToken = null;

    this.captcha = null;

    this.apiService.getCaptchaChallenge().subscribe({
      next: (response: CaptchaChallenge) => {
        this.captcha = response;
        this.captchaLoading = false;

        this.cdr.markForCheck();
      },

      error: (error) => {
        console.error('CAPTCHA loading failed:', error);

        this.captchaLoading = false;
        this.captchaError = 'Unable to load security verification. Please try again.';

        this.cdr.markForCheck();
      },
    });
  }

  // =========================
  // CAPTCHA ITEM SELECTION
  // =========================

  selectCaptchaItem(item: string): void {
    this.selectedCaptchaItem = item;

    this.captchaError = '';

    this.captchaVerified = false;

    this.captchaVerificationToken = null;
  }

  // =========================
  // CAPTCHA VERIFICATION
  // =========================

  verifyCaptcha(): void {
    console.log('VERIFY STATE:', {
      loading: this.loading,
      captchaLoading: this.captchaLoading,
      captchaVerifying: this.captchaVerifying,
      captchaVerified: this.captchaVerified,
    });
    if (!this.captcha || !this.selectedCaptchaItem) {
      this.captchaError = 'Please select an answer.';

      return;
    }

    if (this.captchaVerifying) {
      return;
    }

    this.captchaVerifying = true;

    this.captchaError = '';

    this.captchaVerified = false;

    this.captchaVerificationToken = null;

    this.apiService.verifyCaptcha(this.captcha.challengeId, this.selectedCaptchaItem).subscribe({
      next: (response: CaptchaVerifyResponse) => {
        this.captchaVerifying = false;

        if (response?.verified === true && response.verificationToken) {
          this.captchaVerificationToken = response.verificationToken;
          this.captchaVerified = true;

          console.log('CAPTCHA VERIFIED SUCCESSFULLY');

          this.cdr.markForCheck();
          return;
        }

        this.captchaVerified = false;
        this.captchaVerificationToken = null;
        this.captchaError = response?.message || 'Verification failed. Please try again.';

        this.cdr.markForCheck();
      },

      error: (error) => {
        console.error('CAPTCHA VERIFY ERROR:', error);

        this.captchaVerifying = false;
        this.captchaVerified = false;
        this.captchaVerificationToken = null;

        this.captchaError =
          error?.error?.message ||
          error?.message ||
          'Incorrect verification answer. Please try again.';

        this.cdr.markForCheck();
      },
    });
  }

  // =========================
  // LOGIN SUBMISSION
  // =========================

  submit(): void {
    this.error = '';

    const email = this.loginId.trim().toLowerCase();
    const password = this.password;

    if (!email || !password) {
      this.error = 'Please enter your email and password.';
      return;
    }

    // CAPTCHA MUST BE VERIFIED FIRST
    if (!this.captchaVerified || !this.captchaVerificationToken) {
      this.error = 'Please complete security verification.';
      return;
    }

    this.login();
  }

  // =========================
  // LOGIN API
  // =========================

  login(): void {
    console.log('LOGIN METHOD CALLED');
    this.error = '';

    const email = this.loginId.trim().toLowerCase();
    const password = this.password;

    if (!email || !password) {
      this.error = 'Please enter your email and password.';
      return;
    }

    this.loading = true;

    this.apiService
      .loginApi({
        email,
        password,
      })
      .subscribe({
        next: (response) => {
          console.log('Login successful:', response);

          // REMOVE PREVIOUS LOGIN INFORMATION
          sessionStorage.removeItem('userId');
          sessionStorage.removeItem('customerId');
          sessionStorage.removeItem('fullName');
          sessionStorage.removeItem('role');
          sessionStorage.removeItem('accessToken');
          sessionStorage.removeItem('email');

          // STORE AUTHENTICATED USER INFORMATION
          sessionStorage.setItem('jwtToken', response.accessToken);

          sessionStorage.setItem('userId', response.userId.toString());
          sessionStorage.setItem('fullName', response.fullName);
          sessionStorage.setItem('email', response.email);
          sessionStorage.setItem('isAdmin', String(response.isAdmin));

          if (response.isAdmin) {
            sessionStorage.setItem('role', 'ADMIN');

            this.router.navigate(['/admin/dashboard']);
          } else {
            sessionStorage.setItem('role', 'CUSTOMER');

            sessionStorage.setItem('customerId', response.userId.toString());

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
        },
      });
  }

  redirectToRegistration(): void {
    console.log('Registration link clicked');
    this.router.navigate(['/customer/register']);
  }
}
