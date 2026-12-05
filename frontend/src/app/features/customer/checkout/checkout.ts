import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { timeout, catchError } from 'rxjs/operators';
import { throwError } from 'rxjs';
import { CartService } from '../../../core/guards/interceptors/services/cart.services';
import { ApiService } from '../../../core/guards/interceptors/services/api.service';
import { OrderRequest, OrderResponse } from '../../../shared/models/order.model';
import {NotificationService} from "../../../core/guards/interceptors/services/notification.service"
@Component({
  selector: 'app-checkout',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './checkout.html',
})
export class CheckoutComponent {
  private cart = inject(CartService);
  private api = inject(ApiService);
  private notification = inject(NotificationService);

  loading = false;
  error = '';

  get items() {
    return this.cart.getItems();
  }

  get total(): number {
    return this.cart.getTotal();
  }

  
placeOrder(): void {
  this.error = '';

  if (this.items.length === 0) {
    this.error = 'Your cart is empty.';
    return;
  }

  const customerId = Number(sessionStorage.getItem('customerId'));

  if (!customerId) {
    this.error = 'Customer ID is missing. Please sign in again.';
    return;
  }

  const request: OrderRequest = {
    customerId,
    items: this.items.map((item) => ({
      productId: item.productId,
      quantity: item.quantity,
    })),
  };

  this.loading = true;

  // Step 1: Create pending order.
  this.api.createOrder(request).pipe(
    timeout(30000)
  ).subscribe({
    next: (order: OrderResponse) => {
      console.log('Order created successfully:', order);
      this.notification.showSuccess('Order created successfully.');
      // Step 2: Create Stripe Checkout Session.
      this.api.createCheckoutSession(order.id).pipe(
        timeout(30000)
      ).subscribe({
        next: (response) => {
          console.log('Stripe response:', response);

          if (!response.checkoutUrl) {
            this.loading = false;
            this.error = 'Checkout URL was not returned.';
            return;
          }

          this.cart.clear();

          // Step 3: Redirect to Stripe.
          window.location.href = response.checkoutUrl;
        },
        error: (err) => {
          this.notification.showError('Order created, but payment checkout could not be started. Please check the backend error logs.');
          console.error('Stripe checkout error:', err);
          this.loading = false;
          this.error =
            err?.error?.message ||
            'Order created, but payment checkout could not be started.';
        },
      });
    },
    error: (err) => {
      console.error('Order creation error:', err);
      this.loading = false;
      this.error =
        err?.name === 'TimeoutError'
          ? 'Server is taking too long. Please try again.'
          : err?.error?.message ||
            'Unable to place your order. Please check stock and try again.';
    },
  });
}


  getTotalQuantity(): number {
    return this.items.reduce((sum, item) => sum + item.quantity, 0);
  }

  getProductImage(product: any): string {
  if (!product?.productImage) {
    return 'assets/images/no-image.png';
  }

  if (product.productImage.startsWith('data:image/')) {
    return product.productImage;
  }

  return `data:${product.imageContentType || 'image/jpeg'};base64,${product.productImage}`;
}


}
