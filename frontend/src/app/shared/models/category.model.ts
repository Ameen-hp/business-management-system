export interface Category {
  id: number;
  name: string;
  description: string | null;
  status: 'Active' | 'Inactive';
  productCount: number;
  createdAt: string;
  updatedAt: string | null;
}
