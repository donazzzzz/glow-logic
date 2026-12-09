import { Injectable, signal } from '@angular/core';
import { Product, ShelfItem } from '../models/product.model';

@Injectable({ providedIn: 'root' })
export class ShelfStoreService {
  readonly items = signal<ShelfItem[]>([]);

  findItem(id: string): ShelfItem | undefined {
    return this.items().find((item) => item.id === id);
  }

  hasProduct(productId: string): boolean {
    return this.items().some((item) => item.product.id === productId);
  }

  addProduct(product: Product): void {
    if (this.hasProduct(product.id)) {
      return;
    }

    this.items.update((items) => [
      ...items,
      {
        id: `shelf-${product.id}`,
        product,
        addedAt: new Date().toISOString(),
      },
    ]);
  }

  removeProduct(productId: string): void {
    this.items.update((items) =>
      items.filter((item) => item.product.id !== productId),
    );
  }

  removeItem(itemId: string): void {
    this.items.update((items) => items.filter((item) => item.id !== itemId));
  }

  updateNotes(itemId: string, notes: string): void {
    this.items.update((items) =>
      items.map((item) =>
        item.id === itemId ? { ...item, notes: notes.trim() || undefined } : item,
      ),
    );
  }
}