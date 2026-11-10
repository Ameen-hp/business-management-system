export type PaymentStatus = 'PENDING' | 'PAID' | 'FAILED' | 'CANCELLED' | 'REFUNDED';

export interface Payment {
  id: number;
  orderId: number;
  amount: number;
  currency: string;
  paymentStatus: PaymentStatus;
  stripeSessionId: string | null;
  stripePaymentIntentId: string | null;
  createdOn: string;
  paidOn: string | null;
}

export interface StripeCheckoutResponse {
  checkoutUrl: string;
}
