import { signal } from "@angular/core";
import { AllergenCategory, Product } from "../models/product.model";
import { CatalogStoreService } from "./catalog-store.service";
import { SessionService } from "./session.service";

describe("CatalogStoreService", () => {
  let store: CatalogStoreService;

  const products: Product[] = [
    {
      id: "cream-a",
      name: "Daily Moisturizer",
      brand: "Glow Lab",
      category: "skincare",
      tier: "drugstore",
      baseType: "water",
      ingredientsRaw: null,
      dataSource: "Manually added",
      detectedActives: [],
      detectedAllergens: [],
      paoMonths: 12,
    },
    {
      id: "cream-b",
      name: "Night Cream",
      brand: "Glow Lab",
      category: "skincare",
      tier: "high-end",
      baseType: "oil",
      ingredientsRaw: null,
      dataSource: "Manually added",
      detectedActives: [],
      detectedAllergens: [],
      paoMonths: 12,
    },
    {
      id: "cleanser-a",
      name: "Gentle Cleanser",
      brand: "Skin Lab",
      category: "skincare",
      routineStep: "cleanser",
      tier: "drugstore",
      baseType: "water",
      ingredientsRaw: null,
      dataSource: "Manually added",
      detectedActives: [],
      detectedAllergens: [],
      paoMonths: 12,
    },
    {
      id: "lip-a",
      name: "Daily Lipstick",
      brand: "Color House",
      category: "makeup",
      routineStep: "lips",
      tier: "drugstore",
      baseType: "unknown",
      ingredientsRaw: null,
      dataSource: "Manually added",
      detectedActives: [],
      detectedAllergens: [],
      paoMonths: 24,
    },
  ];

  beforeEach(() => {
    store = new CatalogStoreService();
    store.products.set(products);
  });

  it("searches product name, brand, and category without case sensitivity", () => {
    store.setQuery("GLOW LAB");

    expect(store.filteredProducts.map((product) => product.id)).toEqual([
      "cream-a",
      "cream-b",
    ]);

    store.setQuery("makeup");
    expect(store.filteredProducts.map((product) => product.id)).toEqual([
      "lip-a",
    ]);
  });

  it("combines search, category, and price tier filters", () => {
    store.setQuery("daily");
    store.setCategory("skincare");
    store.setTier("drugstore");

    expect(store.filteredProducts.map((product) => product.id)).toEqual([
      "cream-a",
    ]);
  });

  it("filters skincare products by routineStep", () => {
    store.setCategory("skincare");
    store.setSkincareStep("cleanser");

    expect(store.filteredProducts.map((product) => product.id)).toEqual([
      "cleanser-a",
    ]);

    store.setSkincareStep("invalid");
    expect(store.skincareStep()).toBe("all");
  });

  it("filters makeup products by routineStep", () => {
    store.setCategory("makeup");
    store.setMakeupStep("lips");

    expect(store.filteredProducts.map((product) => product.id)).toEqual([
      "lip-a",
    ]);

    store.setMakeupStep("invalid");
    expect(store.makeupStep()).toBe("all");
  });

  it("filters by formula base and ignores unsupported values", () => {
    store.setBase("oil");
    expect(store.filteredProducts.map(({ id }) => id)).toEqual(["cream-b"]);

    store.setBase("unknown");
    expect(store.base()).toBe("all");
    expect(store.filteredProducts).toHaveLength(4);
  });

  it("hides products that contain, or were not checked for, avoided ingredients", () => {
    const excludedAllergens = signal<AllergenCategory[]>([]);
    store = new CatalogStoreService({
      excludedAllergens,
    } as unknown as SessionService);
    const [unchecked, scented, plain] = products;
    store.products.set([
      unchecked,
      {
        ...scented,
        ingredientsRaw: "Aqua, Glycerin, Parfum",
        detectedAllergens: ["fragrance"],
      },
      { ...plain, ingredientsRaw: "Aqua, Glycerin, Panthenol" },
    ]);
    store.setAllergySafe(true);
    expect(store.filteredProducts).toHaveLength(3);

    excludedAllergens.set(["fragrance"]);
    expect(store.filteredProducts.map(({ id }) => id)).toEqual([plain.id]);

    store.setAllergySafe(false);
    expect(store.filteredProducts).toHaveLength(3);
  });

  it("ignores unsupported category and tier values", () => {
    store.setCategory("invalid");
    store.setTier("pharmacy");
    store.setTier("invalid");

    expect(store.category()).toBe("all");
    expect(store.tier()).toBe("all");
    expect(store.filteredProducts).toHaveLength(4);
  });

  it("preserves routineStep values when hydrating products from the seed", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: true,
      json: async () => [
        {
          id: "bronzer",
          name: "Bronzer",
          brand: "Test Brand",
          category: "makeup",
          routineStep: "bronzer",
          ingredientsRaw: "",
          dataSource: "Makeup API",
          ingredientsSource: "Open Beauty Facts (ODbL)",
        },
      ],
    } as Response);
    const seededStore = new CatalogStoreService();

    await seededStore.loadSeedProducts();

    expect(seededStore.products()[0].routineStep).toBe("bronzer");
    expect(seededStore.products()[0].dataSource).toBe("Makeup API");
    expect(seededStore.products()[0].ingredientsSource).toBe(
      "Open Beauty Facts (ODbL)",
    );
    fetchSpy.mockRestore();
  });
});
