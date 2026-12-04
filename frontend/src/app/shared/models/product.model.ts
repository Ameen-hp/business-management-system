export interface ProductRequest {
  name: string;

  categoryId: number;
  price: number;
  legalId: string;
  description: string;
}

export interface ProductResponse {
  id: number;
  name: string;

  price: number;
  description: string;
  legalId?: string;
  categoryId: number;
  category: string;
  productImage?: string; // Base64 image data from backend
  productImageContentType?: string; // e.g. image/png
  status: 'Active' | 'Inactive';
  createdOn?: string;
  updatedOn?: string;
}
