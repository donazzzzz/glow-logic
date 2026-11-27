import { Injectable, signal } from '@angular/core';
import { Product } from '../models/product.model';

@Injectable({ providedIn: 'root' })
export class CatalogStoreService {
  readonly products = signal<Product[]>([]);
  readonly query = signal('');

  setQuery(query: string): void {
    this.query.set(query);
  }

  get filteredProducts(): Product[] {
    const query = this.query().trim().toLowerCase();
    if (!query) return this.products();
    return this.products().filter((product) =>
      `${product.name} ${product.brand} ${product.category}`.toLowerCase().includes(query)
    );
  }
}