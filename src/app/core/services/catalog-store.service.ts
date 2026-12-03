import { Injectable, signal } from "@angular/core";
import { Product } from "../models/product.model";

export type CatalogCategory = "all" | "skincare" | "makeup";
export type CatalogTier = "all" | "drugstore" | "high-end" | "pharmacy";

@Injectable({ providedIn: "root" })
export class CatalogStoreService {
  readonly products = signal<Product[]>([]);
  readonly query = signal("");
  readonly category = signal<CatalogCategory>("all");
  readonly tier = signal<CatalogTier>("all");

  setQuery(query: string): void {
    this.query.set(query);
  }

  setCategory(category: string | null): void {
    this.category.set(
      category === "skincare" || category === "makeup" ? category : "all",
    );
  }

  setTier(tier: string | null): void {
    this.tier.set(
      tier === "drugstore" || tier === "high-end" || tier === "pharmacy"
        ? tier
        : "all",
    );
  }

  get filteredProducts(): Product[] {
    const query = this.query().trim().toLowerCase();
    return this.products().filter(
      (product) =>
        (!query ||
          `${product.name} ${product.brand} ${product.category}`
            .toLowerCase()
            .includes(query)) &&
        (this.category() === "all" || product.category === this.category()) &&
        (this.tier() === "all" || product.tier === this.tier()),
    );
  }
}
