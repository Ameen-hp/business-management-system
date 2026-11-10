export type ShipmentStatus =
  | 'Preparing'
  | 'Ready to Dispatch'
  | 'Dispatched'
  | 'In Transit'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Delivery Failed'
  | 'Returned';

// Product information belonging to an eligible order.
export interface EligibleShipmentOrderItem {
  productId: number;
  productName: string;
  sku: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  productImage?: string | null;
  productImageContentType?: string | null;
}

// Shipment record returned by the backend.
export interface Shipment {
  id: number;
  shipmentNumber: string;
  orderId: number;
  orderNumber: string;
  customerId: number | null;
  deliveryAddress: string;
  courier: string;
  trackingNumber: string | null;
  shipmentDate: string;
  expectedDelivery: string;
  packageCount: number;
  weight: number;
  status: ShipmentStatus;
  notes: string | null;
}

// Order information displayed when creating a shipment.
export interface EligibleShipmentOrder {
  id: number;
  orderNumber: string;
  customerId: number | null;
  customerName?: string | null;
  customerEmail?: string | null;
  orderDate?: string | null;
  status: string;
  totalAmount?: number;
  items: EligibleShipmentOrderItem[];
}

// Request sent when creating a shipment.
export interface CreateShipmentRequest {
  orderId: number;
  deliveryAddress: string;
  courier: string;
  trackingNumber: string;
  shipmentDate: string;
  expectedDelivery: string;
  packageCount: number;
  weight: number;
  notes: string;
}

// Request sent when updating a shipment status.
export interface UpdateShipmentStatusRequest {
  status: ShipmentStatus;
}
