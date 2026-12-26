import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { CatalogStoreService } from "../../core/services/catalog-store.service";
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
      fixture.nativeElement.querySelector(".stat-inci strong")?.textContent,
    ).toBe("1");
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
});
