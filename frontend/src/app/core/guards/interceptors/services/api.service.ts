import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../../../enviroment';
import { CustomerRequest, CustomerResponse } from '../../../../shared/models/customer.model';
import { ProductRequest, ProductResponse } from '../../../../shared/models/product.model';
import { InvoiceApiResponse } from '../../../../shared/models/InvoiceApiResponse.model';
import { Payment } from '../../../../shared/models/Payments.model';
import { LoginRequest, LoginResponse } from '../../../../shared/models/login.model';
import { DashboardResponse } from '../../../../shared/models/dashboard.model';
import { Category } from '../../../../shared/models/category.model';
import { CaptchaResponse, CaptchaVerifyResponse } from '../../../../shared/models/captcha';
import { SupplyReceiveRequest } from '../../../../shared/models/supply.model';
import {
  Supply,
  SupplyRequest,
  Supplier,
  SupplierRequest,
} from '../../../../shared/models/supply.model';
import {
  Shipment,
  EligibleShipmentOrder,
  CreateShipmentRequest,
  UpdateShipmentStatusRequest,
} from '../../../../shared/models/shipment.model';
import {
  OrderRequest,
  OrderResponse,
  OrderStatus,
  UpdateOrderStatusRequest,
} from '../../../../shared/models/order.model';
import {
  InventoryResponse,
  OpeningStockRequest,
  StockAdjustmentRequest,
  StockMovementResponse,
} from '../../../../shared/models/inventory.model';
import { text } from 'node:stream/consumers';

export interface DeleteProductsResponse {
  deletedCount: number;
}

export interface StripeCheckoutResponse {
  checkoutUrl: string;
}

@Injectable({
  providedIn: 'root',
})
export class ApiService {
  private http = inject(HttpClient);

  private customerUrl = `${environment.apiUrl}/customers`;
  private productUrl = `${environment.apiUrl}/products`;
  private inventoryUrl = `${environment.apiUrl}/inventory`;
  private orderUrl = `${environment.apiUrl}/orders`;
  private invoicesUrl = `${environment.apiUrl}/invoices`;
  private readonly shipmentUrl = `${environment.apiUrl}/shipments`;
  private readonly paymentUrl = `${environment.apiUrl}/payments`;
  private loginUrl = `${environment.apiUrl}/auth/login`;
  private dashboardUrl = `${environment.apiUrl}/admin/dashboard`;
  private readonly baseUrl = 'http://localhost:8081/api/v1/admin';
  private readonly categoriesUrl = `${environment.apiUrl}/categories`;
  private readonly capchaChallenge = `${environment.apiUrl}/captcha/challenge`;
  private readonly verifyCaptchaUrl = `${environment.apiUrl}/captcha/verify`;
  private readonly suppliersUrl = 'http://localhost:8082/api/v1/suppliers';
  private readonly suppliesUrl = 'http://localhost:8082/api/v1/supplies';
 
  // ==================== CUSTOMER METHODS ====================

  // Create customer
  createCustomer(request: CustomerRequest): Observable<CustomerResponse> {
    return this.http.post<CustomerResponse>(this.customerUrl, request);
  }


  // Get customer by ID
  getCustomerById(id: number): Observable<CustomerResponse> {
    return this.http.get<CustomerResponse>(`${this.customerUrl}/${id}`);
  }

  // Update customer
  updateCustomer(id: number, request: CustomerRequest): Observable<CustomerResponse> {
    return this.http.put<CustomerResponse>(`${this.customerUrl}/${id}`, request);
  }

  // Delete customer
  deleteCustomer(id: number): Observable<void> {
    return this.http.delete<void>(`${this.customerUrl}/${id}`);
  }

  // ==================== PRODUCT METHODS ====================

  // Create product with image
  createProduct(formData: FormData): Observable<ProductResponse> {
    return this.http.post<ProductResponse>(this.productUrl, formData);
  }

  // Get all products
  getAllProducts(): Observable<ProductResponse[]> {
    return this.http.get<ProductResponse[]>(this.productUrl);
  }

  // Get product by ID
  getProductById(id: number): Observable<ProductResponse> {
    return this.http.get<ProductResponse>(`${this.productUrl}/${id}`);
  }

  // Update product details and optionally replace image
  updateProduct(id: number, formData: FormData): Observable<ProductResponse> {
    return this.http.put<ProductResponse>(`${this.productUrl}/${id}`, formData);
  }

  // Update product status
  updateProductStatus(id: number, status: 'Active' | 'Inactive'): Observable<ProductResponse> {
    return this.http.patch<ProductResponse>(`${this.productUrl}/${id}/status`, null, {
      params: { status },
    });
  }

  // Delete product
  deleteProduct(id: number): Observable<void> {
    return this.http.delete<void>(`${this.productUrl}/${id}`);
  }

  getProductByLegalId(legalId: string) {
    return this.http.get<ProductResponse>(
      `${this.productUrl}/legal-id/${encodeURIComponent(legalId)}`,
    );
  }

  // Add inside your existing ApiService class

  // Delete all products belonging to a category
  deleteProductsByCategory(categoryName: string): Observable<DeleteProductsResponse> {
    const encodedCategory = encodeURIComponent(categoryName);

    return this.http.delete<DeleteProductsResponse>(
      `${this.productUrl}/category/${encodedCategory}`,
    );
  }

  // ==================== INVENTORY METHODS ====================

  // Get all inventory records
  getAllInventory(): Observable<InventoryResponse[]> {
    return this.http.get<InventoryResponse[]>(this.inventoryUrl);
  }

  // Get inventory for a specific product
  getInventoryByProductId(productId: number): Observable<InventoryResponse> {
    return this.http.get<InventoryResponse>(`${this.inventoryUrl}/${productId}`);
  }

  // Add opening stock for a product
  addOpeningStock(productId: number, request: OpeningStockRequest): Observable<InventoryResponse> {
    return this.http.post<InventoryResponse>(
      `${this.inventoryUrl}/${productId}/opening-stock`,
      request,
    );
  }

  // Add or remove stock
  adjustStock(productId: number, request: StockAdjustmentRequest): Observable<InventoryResponse> {
    return this.http.post<InventoryResponse>(
      `${this.inventoryUrl}/${productId}/adjustments`,
      request,
    );
  }

  // Get stock movement history for a product
  getStockMovements(productId: number): Observable<StockMovementResponse[]> {
    return this.http.get<StockMovementResponse[]>(`${this.inventoryUrl}/${productId}/movements`);
  }

  // ==================== ORDER METHODS ====================

  // Create a new order
  createOrder(request: OrderRequest): Observable<OrderResponse> {
    return this.http.post<OrderResponse>(this.orderUrl, request);
  }

  // Get all orders
  getAllOrders(): Observable<OrderResponse[]> {
    return this.http.get<OrderResponse[]>(this.orderUrl);
  }

  // Get order by ID
  getOrderById(id: number): Observable<OrderResponse> {
    return this.http.get<OrderResponse>(`${this.orderUrl}/${id}`);
  }

  // Get all orders for a specific customer
  getCustomerOrders(customerId: number): Observable<OrderResponse[]> {
    return this.http.get<OrderResponse[]>(`${this.orderUrl}/customer/${customerId}`);
  }

  // Update an order's status
  updateOrderStatus(id: number, status: OrderStatus): Observable<OrderResponse> {
    const request: UpdateOrderStatusRequest = { status };

    return this.http.patch<OrderResponse>(`${this.orderUrl}/${id}/status`, request);
  }

  // Invoices methods

  getAllInvoices() {
    return this.http.get<InvoiceApiResponse[]>(`${this.invoicesUrl}`);
  }

  // email service method
  sendInvoiceEmail(invoiceId: number) {
    return this.http.post<{ message: string }>(
      `${environment.apiUrl}/invoices/${invoiceId}/send-email`,
      {},
    );
  }

  // shipment methods

  /**
   * Load all saved shipments from the backend.
   */
  getShipments(): Observable<Shipment[]> {
    return this.http.get<Shipment[]>(this.shipmentUrl);
  }

  /**
   * Load orders eligible for shipment creation.
   */
  getEligibleShipmentOrders(): Observable<EligibleShipmentOrder[]> {
    return this.http.get<EligibleShipmentOrder[]>(`${this.shipmentUrl}/eligible-orders`);
  }

  /**
   * Create a shipment linked to an existing order.
   */
  createShipment(request: CreateShipmentRequest): Observable<Shipment> {
    return this.http.post<Shipment>(this.shipmentUrl, request);
  }

  /**
   * Update the shipment status.
   */
  updateShipmentStatus(
    shipmentId: number,
    request: UpdateShipmentStatusRequest,
  ): Observable<Shipment> {
    return this.http.put<Shipment>(`${this.shipmentUrl}/${shipmentId}/status`, request);
  }

  getMyShipments(): Observable<Shipment[]> {
    return this.http.get<Shipment[]>(`${this.shipmentUrl}/my-shipments`);
  }
  // Create Stripe checkout session
  createCheckoutSession(orderId: number): Observable<StripeCheckoutResponse> {
    return this.http.post<StripeCheckoutResponse>(`${this.orderUrl}/${orderId}/checkout`, {});
  }

  // Get all payment records
  getAllPayments(): Observable<Payment[]> {
    return this.http.get<Payment[]>(this.paymentUrl);
  }

  // Get a payment by ID
  getPaymentById(id: number): Observable<Payment> {
    return this.http.get<Payment>(`${this.paymentUrl}/${id}`);
  }

  // Get payments associated with an order
  getPaymentsByOrderId(orderId: number): Observable<Payment[]> {
    return this.http.get<Payment[]>(`${this.paymentUrl}/order/${orderId}`);
  }

  loginApi(request: LoginRequest): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(this.loginUrl, request);
  }

  // Get dashboard data for admin
  getDashboardData(): Observable<DashboardResponse> {
    return this.http.get<DashboardResponse>(`${this.dashboardUrl}`);
  }

  // ==================== CATEGORY METHODS ====================
  getAllCategories(): Observable<Category[]> {
    return this.http.get<Category[]>(this.categoriesUrl);
  }

  // Create category
  createCategory(request: {
    name: string;
    description: string;
    status: string;
  }): Observable<Category> {
    return this.http.post<Category>(this.categoriesUrl, request);
  }

  // Update category
  updateCategory(
    id: number,
    request: {
      name: string;
      description: string;
      status: string;
    },
  ): Observable<Category> {
    return this.http.put<Category>(`${this.categoriesUrl}/${id}`, request);
  }

  // Update category status
  updateCategoryStatus(id: number, status: string): Observable<Category> {
    return this.http.patch<Category>(`${this.categoriesUrl}/${id}/status`, null, {
      params: { status },
    });
  }

  // Delete category
  deleteCategory(id: number): Observable<void> {
    return this.http.delete<void>(`${this.categoriesUrl}/${id}`);
  }

  // captcha
  // Captcha

  getCaptchaChallenge() {
    return this.http.get<CaptchaResponse>(`${this.capchaChallenge}`);
  }

  verifyCaptcha(challengeId: string, answer: string) {
    return this.http.post<CaptchaVerifyResponse>(`${this.verifyCaptchaUrl}`, {
      challengeId,
      answer,
    });
  }

  // ==================== SUPPLIERS ====================

  getSuppliers(): Observable<Supplier[]> {
    return this.http.get<Supplier[]>(this.suppliersUrl);
  }
  getSupplierById(id: number): Observable<Supplier> {
    return this.http.get<Supplier>(`${this.suppliersUrl}/${id}`);
  }

  createSupplier(request: SupplierRequest): Observable<Supplier> {
    return this.http.post<Supplier>(this.suppliersUrl, request);
  }

  updateSupplier(id: number, request: SupplierRequest): Observable<Supplier> {
    return this.http.put<Supplier>(`${this.suppliersUrl}/update/${id}`, request);
  }

  updateSupplierStatus(id: number, status: 'Active' | 'Inactive'): Observable<Supplier> {
    return this.http.patch<Supplier>(`${this.suppliersUrl}/${id}/status`, null, {
      params: { status },
    });
  }

  // ==================== SUPPLIES ====================

  getSupplies(): Observable<Supply[]> {
    return this.http.get<Supply[]>(this.suppliesUrl);
  }

  getSupplyById(id: number): Observable<Supply> {
    return this.http.get<Supply>(`${this.suppliesUrl}/${id}`);
  }

  createSupply(request: SupplyRequest): Observable<Supply> {
    return this.http.post<Supply>(this.suppliesUrl, request);
  }

  updateDraftSupply(id: number, request: SupplyRequest): Observable<Supply> {
    return this.http.put<Supply>(`${this.suppliesUrl}/${id}`, request);
  }

  orderSupply(id: number): Observable<Supply> {
    return this.http.post<Supply>(`${this.suppliesUrl}/${id}/order`, {});
  }

  deleteSupply(id: number): Observable<void> {
    return this.http.delete<void>(`${this.suppliesUrl}/${id}`);
  }

  cancelSupply(id: number): Observable<Supply> {
    return this.http.post<Supply>(`${this.suppliesUrl}/${id}/cancel`, {});
  }

  receiveSupply(id: number): Observable<Supply> {
    return this.http.post<Supply>(`${this.suppliesUrl}/${id}/receive`, {});
  }

  // customer requests
getAllCustomers(status: string) {
  return this.http.get<CustomerResponse[]>(
    `${this.customerUrl}/requests/${status}`
  );
}

approveCustomer(id: number) {
  return this.http.patch<CustomerResponse>(
    `${this.customerUrl}/requests/approve/${id}`,
    { status: 'A' }, { responseType: 'text' as 'json'}
  );
}
}
