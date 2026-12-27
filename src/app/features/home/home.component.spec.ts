import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { CatalogStoreService } from "../../core/services/catalog-store.service";
import { formatDay, toDay, useByDay } from "../../core/services/shelf-life";
import { ShelfStoreService } from "../../core/services/shelf-store.service";
import { TRENDING_PRODUCT_IDS } from "../trending/trending.component";
import { HomeComponent } from "./home.component";

describe("HomeComponent", () => {
  it("shows the homepage actions and live catalog coverage", async () => {
    await TestBed.configureTestingModule({
      imports: [HomeComponent],
      providers: [provideRouter([])],
    }).compileComponents();

    const catalog = TestBed.inject(CatalogStoreService);
    catalog.products.set([
      {
        id: "product-with-inci",
        name: "Moisturizer",
        brand: "Test",
        category: "skincare",
        baseType: "water",
        ingredientsRaw: "Aqua, Glycerin, Propanediol",
        dataSource: "Manually added",
        detectedActives: [],
        detectedAllergens: [],
      },
      {
        id: "product-without-inci",
        name: "Cleanser",
        brand: "Test",
        category: "skincare",
        baseType: "unknown",
        ingredientsRaw: null,
        dataSource: "Manually added",
        detectedActives: [],
        detectedAllergens: [],
      },
    ]);

    const fixture = TestBed.createComponent(HomeComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector("h1")?.textContent).toContain(
      "Beauty, in balance.",
    );
    expect(
      fixture.nativeElement
        .querySelector(".feature-photo img")
        ?.getAttribute("src"),
    ).toBe("/images/homepage-makeup.webp");
    expect(
      fixture.nativeElement.querySelector('a[href="/routines"]'),
    ).toBeTruthy();
    expect(
      fixture.nativeElement.querySelector('a[href="/catalog"]'),
    ).toBeTruthy();
    expect(
      fixture.nativeElement.querySelector(".coverage-label strong")
        ?.textContent,
    ).toBe("50%");
    const coverage = fixture.nativeElement.querySelector(".coverage-band");
    expect(coverage.textContent).toContain(
      "Products without an ingredient list cannot be checked.",
    );

    catalog.products.update(([complete]) => [complete]);
    fixture.detectChanges();
    expect(coverage.textContent).toContain(
      "Every product has an ingredient list.",
    );
  });

  it("lists every shelf product, newest first", async () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const shelf = TestBed.inject(ShelfStoreService);
    for (const name of ["One", "Two", "Three", "Four"]) {
      await shelf.addProduct({
        id: name,
        name,
        brand: "Test",
        category: "skincare",
        baseType: "unknown",
        ingredientsRaw: null,
        dataSource: "Manually added",
        detectedActives: [],
        detectedAllergens: [],
      });
    }

    const fixture = TestBed.createComponent(HomeComponent);
    fixture.detectChanges();

    const titles = fixture.nativeElement.querySelectorAll(".list-title");
    expect(
      Array.from<HTMLElement>(titles).map((title) => title.textContent),
    ).toEqual(["Four", "Three", "Two", "One"]);
  });

  it("shows the three shelf products with the closest use-by dates", async () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const shelf = TestBed.inject(ShelfStoreService);
    const product = (
      name: string,
      paoMonths: number | null,
      openedAt: string,
    ) => ({
      id: name,
      addedAt: "2026-01-10T12:00:00Z",
      product: {
        id: name,
        name,
        brand: "Test",
        category: "skincare",
        baseType: "unknown" as const,
        ingredientsRaw: null,
        dataSource: "Manually added" as const,
        detectedActives: [],
        detectedAllergens: [],
        paoMonths,
        openedAt,
      },
    });
    shelf.items.set([
      product("Last", 36, "2090-01-10"),
      product("No date", null, "2020-01-10"),
      product("Third", 24, "2090-01-10"),
      product("Second", 1, toDay()),
      product("Expired", 12, "2020-01-10"),
    ]);

    const fixture = TestBed.createComponent(HomeComponent);
    fixture.detectChanges();

    const text = (selector: string) =>
      Array.from<HTMLElement>(
        fixture.nativeElement.querySelectorAll(selector),
      ).map((element) => element.textContent?.trim().replace(/\s+/g, " "));
    expect(text(".use-first .list-title")).toEqual([
      "Expired",
      "Second",
      "Third",
    ]);
    expect(text(".use-by")).toEqual([
      "Past use by 10 Jan 2021",
      `Use soon, by ${formatDay(useByDay(shelf.items()[3].product)!)}`,
      "Use by 10 Jan 2092",
    ]);
    expect(
      Array.from<HTMLElement>(
        fixture.nativeElement.querySelectorAll(".use-by"),
      ).map((tag) => tag.className),
    ).toEqual(["use-by past", "use-by soon", "use-by ok"]);
  });

  it("shows the Trending products in a row", () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const catalog = TestBed.inject(CatalogStoreService);
    const shelf = TestBed.inject(ShelfStoreService);
    catalog.products.set(
      TRENDING_PRODUCT_IDS.map((id) => ({
        id,
        name: id,
        brand: "Test",
        category: id.split("-")[0],
        baseType: "unknown",
        ingredientsRaw: null,
        dataSource: "Manually added",
        detectedActives: [],
        detectedAllergens: [],
      })),
    );
    const fixture = TestBed.createComponent(HomeComponent);
    fixture.detectChanges();
    const section: HTMLElement =
      fixture.nativeElement.querySelector(".trending-section");

    expect(
      Array.from(section.querySelectorAll("glow-product-card h2")).map(
        (name) => name.textContent,
      ),
    ).toEqual(TRENDING_PRODUCT_IDS);

    const button = section.querySelector("button")!;
    button.click();
    fixture.detectChanges();
    expect(shelf.hasProduct("skincare-023")).toBe(true);
    expect(button.textContent?.trim()).toBe("Remove from shelf");
  });
});
