import { effect, Injectable, Optional, signal } from "@angular/core";
import { Product, ShelfItem } from "../models/product.model";
import { SessionService } from "./session.service";
import { SupabaseService } from "./supabase.service";

@Injectable({ providedIn: "root" })
export class ShelfStoreService {
  readonly items = signal<ShelfItem[]>([]);
  private loadedUserId: string | null = null;

  constructor(
    @Optional() private readonly supabase: SupabaseService | null = null,
    @Optional() private readonly session: SessionService | null = null,
  ) {
    if (this.session) {
      effect(() => {
        const userId = this.session!.userId();
        if (userId === this.loadedUserId) return;
        this.loadedUserId = userId;
        if (!userId) {
          this.items.set([]);
          return;
        }
        void this.load(userId);
      });
    }
  }

  private async load(userId: string): Promise<void> {
    if (!this.supabase?.client) return;
    const result = await this.supabase.loadShelf(userId);
    if (!result.error && this.session?.userId() === userId) {
      this.items.set(result.items);
    }
  }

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

    const item: ShelfItem = {
      id: `shelf-${product.id}`,
      product,
      addedAt: new Date().toISOString(),
    };
    this.items.update((items) => [...items, item]);
    this.persistItem(item);
  }

  removeProduct(productId: string): void {
    this.items.update((items) =>
      items.filter((item) => item.product.id !== productId),
    );
    this.removePersistedItem(`shelf-${productId}`);
  }

  removeItem(itemId: string): void {
    this.items.update((items) => items.filter((item) => item.id !== itemId));
    this.removePersistedItem(itemId);
  }

  updateNotes(itemId: string, notes: string): void {
    const updated = this.items().map((item) =>
      item.id === itemId ? { ...item, notes: notes.trim() || undefined } : item,
    );
    this.items.set(updated);
    const item = updated.find((candidate) => candidate.id === itemId);
    if (item) this.persistItem(item);
  }

  private persistItem(item: ShelfItem): void {
    const userId = this.session?.userId();
    if (!userId || !this.supabase) return;
    void this.supabase.saveShelfItem(userId, item);
  }

  private removePersistedItem(itemId: string): void {
    const userId = this.session?.userId();
    if (!userId || !this.supabase) return;
    void this.supabase.removeShelfItem(userId, itemId);
  }
}
