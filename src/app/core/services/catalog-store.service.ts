import { Injectable, signal } from "@angular/core";
import { Product, ProductDataSource } from "../models/product.model";
import { InciParserService } from "./inci-parser.service";

interface SeedProduct {
  id: string;
  brand: string;
  name: string;
  category: string;
  routineStep?: string;
  tier?: "drugstore" | "high-end";
  paoMonths?: number | null;
  ingredientsRaw?: string | null;
  dataSource?: ProductDataSource;
  sourceNotes?: string;
  needsPackVerification?: boolean;
}

export type CatalogCategory = "all" | "skincare" | "makeup";
export type CatalogTier = "all" | "drugstore" | "high-end";

@Injectable({ providedIn: "root" })
export class CatalogStoreService {
  private readonly parser = new InciParserService();
  readonly products = signal<Product[]>([]);
  readonly loading = signal(false);
  readonly loadError = signal("");
  readonly query = signal("");
  readonly category = signal<CatalogCategory>("all");
  readonly tier = signal<CatalogTier>("all");

  constructor() {
    void this.loadSeedProducts();
  }

  async loadSeedProducts(): Promise<void> {
    if (this.products().length) {
      return;
    }

    this.loading.set(true);
    this.loadError.set("");

    try {
      const response = await fetch("/assets/seed/products.json");
      if (!response.ok) {
        throw new Error(`Catalog request failed (${response.status})`);
      }

      const seed = (await response.json()) as SeedProduct[];
      this.products.set(
        seed.map((item) => {
          const ingredientsRaw = item.ingredientsRaw?.trim() || null;
          const parsed = this.parser.parse(ingredientsRaw);

          return {
            id: item.id,
            name: item.name,
            brand: item.brand,
            category: item.category,
            routineStep: item.routineStep,
            tier: item.tier,
            baseType: parsed.baseType,
            ingredientsRaw,
            dataSource: item.dataSource ?? "Open Beauty Facts (ODbL)",
            sourceNotes: item.sourceNotes?.trim() || undefined,
            needsPackVerification: item.needsPackVerification === true,
            detectedActives: parsed.actives,
            detectedAllergens: parsed.allergens,
            paoMonths: item.paoMonths ?? null,
          };
        }),
      );
    } catch {
      this.loadError.set("The product catalog could not be loaded.");
    } finally {
      this.loading.set(false);
    }
  }

  setQuery(query: string): void {
    this.query.set(query);
  }

  setCategory(category: string | null): void {
    this.category.set(
      category === "skincare" || category === "makeup" ? category : "all",
    );
  }

  setTier(tier: string | null): void {
    this.tier.set(tier === "drugstore" || tier === "high-end" ? tier : "all");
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
