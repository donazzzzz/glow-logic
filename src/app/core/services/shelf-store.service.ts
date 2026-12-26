import { effect, Injectable, Optional, signal } from "@angular/core";
import { Product, ShelfItem } from "../models/product.model";
import { AccountLoad } from "./account-load";
import { AccountSaveService } from "./account-save.service";
import { SessionService } from "./session.service";
import { toDay } from "./shelf-life";
import { SupabaseService } from "./supabase.service";

@Injectable({ providedIn: "root" })
export class ShelfStoreService {
  readonly items = signal<ShelfItem[]>([]);
  private readonly accountLoad = new AccountLoad();
  private pendingLoad: Promise<void> = Promise.resolve();
  readonly loadStatus = this.accountLoad.status.asReadonly();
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
        this.items.set([]);
        if (userId) this.reload();
        else this.accountLoad.cancel();
      });
    }
  }

  /** Loads the signed-in user's shelf. Also used to try again. */
  reload(): void {
    const userId = this.loadedUserId;
    const supabase = this.supabase;
    if (!userId || !supabase?.client) return;
    this.pendingLoad = this.accountLoad.run(
      () => supabase.loadShelf(userId),
      ({ items }) => this.items.set(items.map(withOpenedDate)),
    );
  }

  findItem(id: string): ShelfItem | undefined {
    return this.items().find((item) => item.id === id);
  }

  hasProduct(productId: string): boolean {
    return this.items().some((item) => item.product.id === productId);
  }

  async addProduct(product: Product): Promise<boolean> {
    // Saving before the stored shelf is known could overwrite its notes.
    if (this.loadStatus() === "loading") await this.pendingLoad;
    if (this.loadStatus() !== "ready") {
      this.accountSave.error.set(
        `Could not add ${product.name} because your shelf has not loaded. Open My shelf and try again.`,
      );
      return false;
    }
    if (this.hasProduct(product.id)) return true;

    const item: ShelfItem = {
      id: `shelf-${product.id}`,
      // A new item counts as opened today until the user changes the date.
      product: { ...product, openedAt: toDay() },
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

  async updateItem(
    itemId: string,
    { notes, openedAt }: { notes: string; openedAt: string },
  ): Promise<boolean> {
    const previous = this.findItem(itemId);
    if (!previous) return false;
    const updated: ShelfItem = {
      ...previous,
      product: { ...previous.product, openedAt },
      notes: notes.trim() || undefined,
    };
    this.replaceItem(previous, updated);

    return this.accountSave.save(
      (supabase, userId) => supabase.saveShelfItem(userId, updated),
      () => this.replaceItem(updated, previous),
      `Could not save your changes to ${previous.product.name}. Check your connection and try again.`,
    );
  }

  private replaceItem(current: ShelfItem, next: ShelfItem): void {
    this.items.update((items) =>
      items.map((item) => (item === current ? next : item)),
    );
  }
}

/** Items saved before opened dates existed count from the day they were added. */
function withOpenedDate(item: ShelfItem): ShelfItem {
  if (item.product.openedAt) return item;
  const openedAt = toDay(new Date(item.addedAt));
  return { ...item, product: { ...item.product, openedAt } };
}
