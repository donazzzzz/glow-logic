import { Injectable, signal } from '@angular/core';
import { ShelfItem } from '../models/product.model';

@Injectable({ providedIn: 'root' })
export class ShelfStoreService {
  readonly items = signal<ShelfItem[]>([]);

  findItem(id: string): ShelfItem | undefined {
    return this.items().find((item) => item.id === id);
  }
}