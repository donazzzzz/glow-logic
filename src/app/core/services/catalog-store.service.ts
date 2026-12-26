import { Injectable, Optional, signal } from "@angular/core";
import { BaseType, Product, ProductDataSource } from "../models/product.model";
import { InciParserService } from "./inci-parser.service";
import { SessionService } from "./session.service";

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
  ingredientsSource?: ProductDataSource;
  sourceNotes?: string;
}

export type CatalogCategory = "all" | "skincare" | "makeup";
export type CatalogTier = "all" | "drugstore" | "high-end";
export type CatalogBase = "all" | Exclude<BaseType, "unknown">;
export type CatalogSkincareStep =
  | "all"
  | "makeup-remover"
  | "cleanser"
  | "toner"
  | "serum"
  | "eye-cream"
  | "moisturizer"
  | "spf";
export type CatalogMakeupStep =
  | "all"
  | "primer"
  | "foundation"
  | "concealer"
  | "powder"
  | "blush"
  | "bronzer"
  | "eyes-brows"
  | "lips"
  | "setting-spray";

@Injectable({ providedIn: "root" })
export class CatalogStoreService {
  private readonly parser = new InciParserService();
  readonly products = signal<Product[]>([]);
  readonly loading = signal(false);
  readonly loadError = signal("");
  readonly query = signal("");
  readonly category = signal<CatalogCategory>("all");
  readonly tier = signal<CatalogTier>("all");
  readonly base = signal<CatalogBase>("all");
  /** Hides products with ingredients the user avoids. */
  readonly allergySafe = signal(false);
  readonly skincareStep = signal<CatalogSkincareStep>("all");
  readonly makeupStep = signal<CatalogMakeupStep>("all");

  constructor(
    @Optional() private readonly session: SessionService | null = null,
  ) {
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
            ingredientsSource:
              item.ingredientsSource ??
              item.dataSource ??
              "Open Beauty Facts (ODbL)",
            sourceNotes: item.sourceNotes?.trim() || undefined,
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
    const nextCategory =
      category === "skincare" || category === "makeup" ? category : "all";
    this.category.set(nextCategory);
    if (nextCategory !== "makeup") this.makeupStep.set("all");
    if (nextCategory !== "skincare") this.skincareStep.set("all");
  }

  setTier(tier: string | null): void {
    this.tier.set(tier === "drugstore" || tier === "high-end" ? tier : "all");
  }

  setBase(base: string | null): void {
    this.base.set(
      base === "water" || base === "silicone" || base === "oil" ? base : "all",
    );
  }

  setAllergySafe(allergySafe: boolean): void {
    this.allergySafe.set(allergySafe);
  }

  setSkincareStep(step: string | null): void {
    const allowed: readonly CatalogSkincareStep[] = [
      "makeup-remover",
      "cleanser",
      "toner",
      "serum",
      "eye-cream",
      "moisturizer",
      "spf",
    ];
    this.skincareStep.set(
      step && allowed.includes(step as CatalogSkincareStep)
        ? (step as CatalogSkincareStep)
        : "all",
    );
  }

  setMakeupStep(step: string | null): void {
    const allowed: readonly CatalogMakeupStep[] = [
      "primer",
      "foundation",
      "concealer",
      "powder",
      "blush",
      "bronzer",
      "eyes-brows",
      "lips",
      "setting-spray",
    ];
    this.makeupStep.set(
      step && allowed.includes(step as CatalogMakeupStep)
        ? (step as CatalogMakeupStep)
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
        (this.tier() === "all" || product.tier === this.tier()) &&
        (this.base() === "all" || product.baseType === this.base()) &&
        (!this.allergySafe() || this.isAllergySafe(product)) &&
        (this.skincareStep() === "all" ||
          (this.category() === "skincare" &&
            product.category === "skincare" &&
            product.routineStep === this.skincareStep())) &&
        (this.makeupStep() === "all" ||
          (this.category() === "makeup" &&
            product.category === "makeup" &&
            product.routineStep === this.makeupStep())),
    );
  }

  /** Without an ingredient list nothing was checked, so it is not "safe". */
  private isAllergySafe(product: Product): boolean {
    const avoided = this.session?.excludedAllergens() ?? [];
    if (!avoided.length) return true;
    return (
      !!product.ingredientsRaw?.trim() &&
      !product.detectedAllergens.some((allergen) => avoided.includes(allergen))
    );
  }
}
