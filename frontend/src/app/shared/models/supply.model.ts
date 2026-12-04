export type SupplyStatus = 'ORDERED' | 'RECEIVED' | 'CANCELLED';

export interface SupplyItemRequest {
  productId: number;
  orderedQuantity: number;
  unitCost: number;
  notes?: string | null;
}

export interface SupplyRequest {
  supplyNumber: string;
  supplierId: number;
  expectedDeliveryDate?: string | null;
  notes?: string | null;
  items: SupplyItemRequest[];
}

export interface SupplyItem {
  id: number;
  productId: number;
  productName: string;
  sku: string;
  orderedQuantity: number;
  receivedQuantity: number;
  remainingQuantity: number;
  unitCost: number;
  notes: string | null;
}

export interface Supply {
  id: number;
  supplyNumber: string;

  supplierId: number;
  supplierCode: string;
  supplierName: string;

  status: SupplyStatus;

  orderedOn: string | null;
  expectedDeliveryDate: string | null;

  notes: string | null;

  totalOrderedQuantity: number;
  totalReceivedQuantity: number;
  totalRemainingQuantity: number;

  items: SupplyItem[];

  createdOn: string;
  updatedOn: string | null;
}

export interface Supplier {
  id: number;
  supplierCode: string;
  supplierName: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  contactPerson: string | null;
  status: 'Active' | 'Inactive';
  createdOn: string;
  updatedOn: string | null;
}

export interface SupplierRequest {
  supplierCode: string;
  supplierName: string;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  contactPerson?: string | null;
}

export interface SupplyReceiveItemRequest {
  supplyItemId: number;
  receivedQuantity: number;
}

export interface SupplyReceiveRequest {
  items: SupplyReceiveItemRequest[];
}

export interface SupplyReceiveItemRequest {
  supplyItemId: number;
  receivedQuantity: number;
}

export interface SupplyReceiveRequest {
  items: SupplyReceiveItemRequest[];
}
