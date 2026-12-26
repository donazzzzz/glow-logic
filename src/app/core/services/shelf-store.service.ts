import { effect, Injectable, Optional, signal } from "@angular/core";
import { Product, ShelfItem } from "../models/product.model";
import { AccountSaveService } from "./account-save.service";
import { SessionService } from "./session.service";
import { SupabaseService } from "./supabase.service";

@Injectable({ providedIn: "root" })
export class ShelfStoreService {
  readonly items = signal<ShelfItem[]>([]);
  private loadedUserId: string | null = null;

  constructor(
    @Optional() private readonly supabase: SupabaseService | null = null,
    @Optional() private readonly session: SessionService | null = null,
    private readonly accountSave: AccountSaveService = new AccountSaveService(),
  ) {
    if (this.session) {
      effect(() => {
        const userId = this.session!.userId();
        if (userId === this.loadedUserId) return;
        if (this.loadedUserId) this.accountSave.clearError();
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

  async addProduct(product: Product): Promise<boolean> {
    if (this.hasProduct(product.id)) return true;

    const item: ShelfItem = {
      id: `shelf-${product.id}`,
      product,
      addedAt: new Date().toISOString(),
    };
    this.items.update((items) => [...items, item]);

    return this.accountSave.save(
      (supabase, userId) => supabase.saveShelfItem(userId, item),
      () =>
        this.items.update((items) =>
          items.filter((candidate) => candidate !== item),
        ),
      `Could not add ${product.name} to your shelf. Check your connection and try again.`,
    );
  }

  async removeProduct(productId: string): Promise<boolean> {
    const item = this.items().find(({ product }) => product.id === productId);
    return item ? this.removeItem(item.id) : true;
  }

  async removeItem(itemId: string): Promise<boolean> {
    const removed = this.findItem(itemId);
    if (!removed) return true;
    this.items.update((items) => items.filter((item) => item.id !== itemId));

    return this.accountSave.save(
      (supabase, userId) => supabase.removeShelfItem(userId, itemId),
      () => {
        if (this.findItem(itemId)) return;
        this.items.update((items) =>
          [...items, removed].sort(
            (left, right) =>
              Date.parse(left.addedAt) - Date.parse(right.addedAt),
          ),
        );
      },
      `Could not remove ${removed.product.name} from your shelf. Check your connection and try again.`,
    );
  }

  async updateNotes(itemId: string, notes: string): Promise<boolean> {
    const previous = this.findItem(itemId);
    if (!previous) return false;
    const updated: ShelfItem = {
      ...previous,
      notes: notes.trim() || undefined,
    };
    this.replaceItem(previous, updated);

    return this.accountSave.save(
      (supabase, userId) => supabase.saveShelfItem(userId, updated),
      () => this.replaceItem(updated, previous),
      `Could not save your notes for ${previous.product.name}. Check your connection and try again.`,
    );
  }

  private replaceItem(current: ShelfItem, next: ShelfItem): void {
    this.items.update((items) =>
      items.map((item) => (item === current ? next : item)),
    );
  }
}
