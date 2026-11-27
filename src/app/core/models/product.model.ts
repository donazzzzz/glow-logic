export interface Product {
  id: string;
  name: string;
  brand: string;
  category: string;
  imageUrl?: string;
}

export interface ShelfItem {
  id: string;
  product: Product;
  addedAt: string;
  notes?: string;
}