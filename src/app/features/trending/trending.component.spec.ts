import { TestBed } from "@angular/core/testing";
import seed from "../../../../supabase/seed/products.json";
import { Product } from "../../core/models/product.model";
import { ROUTINE_STEP_METADATA } from "../../core/models/routine.model";
import { CatalogStoreService } from "../../core/services/catalog-store.service";
import { SessionService } from "../../core/services/session.service";
import { TRENDING_PRODUCT_IDS, TrendingComponent } from "./trending.component";

const product = (id: string): Product => ({
  id,
  name: `Product ${id}`,
  brand: "Test Brand",
  category: "skincare",
  baseType: "unknown",
  ingredientsRaw: null,
  dataSource: "Manually added",
  detectedActives: [],
  detectedAllergens: [],
});

describe("TrendingComponent", () => {
  afterEach(() => vi.restoreAllMocks());

  it("has one real catalog product for every routine step, in routine order", () => {
    const steps = TRENDING_PRODUCT_IDS.map(
      (id) => seed.find((item) => item.id === id)?.routineStep,
    );

    expect(steps).toEqual(ROUTINE_STEP_METADATA.map(({ step }) => step));
  });

  it("shows only the chosen products and marks avoided ingredients", async () => {
    await TestBed.configureTestingModule({
      imports: [TrendingComponent],
    }).compileComponents();
    const [first, second] = TRENDING_PRODUCT_IDS;
    const response = [
      product("not-trending"),
      product(second),
      { ...product(first), ingredientsRaw: "Aqua, Glycerin, Parfum" },
    ];
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify(response)),
    );
    const catalog = TestBed.inject(CatalogStoreService);
    await vi.waitFor(() => expect(catalog.loading()).toBe(false));

    const fixture = TestBed.createComponent(TrendingComponent);
    fixture.detectChanges();

    const names = [
      ...fixture.nativeElement.querySelectorAll("glow-product-card h2"),
    ].map((heading: HTMLElement) => heading.textContent?.trim());
    expect(names).toEqual([`Product ${first}`, `Product ${second}`]);
    const marks = () => fixture.nativeElement.querySelectorAll(".avoided");
    expect(marks()).toHaveLength(0);

    TestBed.inject(SessionService).excludedAllergens.set(["fragrance"]);
    fixture.detectChanges();
    expect(marks()).toHaveLength(1);
    expect(marks()[0].closest("article").textContent).toContain(first);
    expect(marks()[0].textContent).toContain("parfum");
  });
});
