export interface InvoiceApiItem {
  productId: number | null;
  productName: string;
  sku: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface InvoiceApiResponse {
  id: number;
  invoiceNumber: string;
  orderId: number;
  customerId: number;
  issueDate: string;
  totalAmount: number;
  paymentStatus: string;
  items: InvoiceApiItem[];
}
