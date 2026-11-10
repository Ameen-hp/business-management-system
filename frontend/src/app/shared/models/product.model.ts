export interface ProductRequest {
  name: string;
  sku: string;
  category: string;
  price: number;
  description: string;
  legalId?: string;
  status?: 'Active' | 'Inactive';
}

export interface ProductResponse {
  id: number;
  name: string;
  sku: string;
  category: string;
  price: number;
  description: string;
  legalId?: string;
  productImage?: string; // Base64 image data from backend
  productImageContentType?: string; // e.g. image/png
  status: 'Active' | 'Inactive';
  createdOn?: string;
  updatedOn?: string;
}
