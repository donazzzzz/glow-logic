import { TestBed } from "@angular/core/testing";
import { provideRouter, Router } from "@angular/router";
import { Product } from "../../core/models/product.model";
import { SessionService } from "../../core/services/session.service";
import { ShelfStoreService } from "../../core/services/shelf-store.service";
import { ShelfDetailComponent } from "./shelf-detail/shelf-detail.component";
import { ShelfListComponent } from "./shelf-list/shelf-list.component";

function product(id: string, name: string, ingredientsRaw: string): Product {
  return {
    id,
    name,
    brand: "Test Brand",
    category: "skincare",
    baseType: "water",
    ingredientsRaw,
    dataSource: "Manually added",
    detectedActives: [],
    detectedAllergens: [],
  };
}

describe("Shelf sensitivity warnings", () => {
  let session: SessionService;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    session = TestBed.inject(SessionService);
    const store = TestBed.inject(ShelfStoreService);
    void store.addProduct(
      product("cream", "Scented Cream", "Aqua, Glycerin, Parfum, Linalool"),
    );
    void store.addProduct(
      product("gel", "Plain Gel", "Aqua, Glycerin, Panthenol"),
    );
  });

  it("marks only the products with avoided ingredients on the shelf", () => {
    session.excludedAllergens.set(["fragrance"]);
    const fixture = TestBed.createComponent(ShelfListComponent);
    fixture.detectChanges();
    const items: HTMLElement[] = Array.from(
      fixture.nativeElement.querySelectorAll(".shelf-items > li"),
    );

    expect(items).toHaveLength(2);
    expect(items[0].textContent).toContain("High Risk");
    expect(items[0].textContent).toContain("parfum, linalool");
    expect(items[0].querySelector("svg")?.getAttribute("aria-hidden")).toBe(
      "true",
    );
    expect(items[0].querySelector(".warning a")?.getAttribute("href")).toMatch(
      /^https:\/\//,
    );
    expect(items[1].querySelector(".warning")).toBeNull();
    expect(
      fixture.nativeElement.querySelector(".sensitivity-summary").textContent,
    ).toMatch(/1 of 2 products on your shelf\s+contains/);
  });

  it("tells only signed-out users that the shelf is not saved", () => {
    session.authReady.set(false);
    const fixture = TestBed.createComponent(ShelfListComponent);
    const note = () => fixture.nativeElement.querySelector(".signed-out-note");
    fixture.detectChanges();
    expect(note()).toBeNull();

    session.authReady.set(true);
    fixture.detectChanges();
    expect(note().textContent).toContain("this shelf isn't saved");
    expect(note().querySelector("a").getAttribute("href")).toBe("/login");

    session.isAuthenticated.set(true);
    fixture.detectChanges();
    expect(note()).toBeNull();
  });

  it("updates when the exclusions change", () => {
    const fixture = TestBed.createComponent(ShelfListComponent);
    const summary = () =>
      fixture.nativeElement.querySelector(".sensitivity-summary").textContent;
    fixture.detectChanges();
    expect(summary()).toContain("Choose ingredients to avoid");

    session.excludedAllergens.set(["talc"]);
    fixture.detectChanges();
    expect(summary()).toContain("No listed ingredients match");
    expect(fixture.nativeElement.querySelector(".warning")).toBeNull();
  });

  it("shows expiry on the shelf without counting it as an avoided ingredient", () => {
    session.excludedAllergens.set(["talc"]);
    const store = TestBed.inject(ShelfStoreService);
    store.items.update((items) =>
      items.map((item) => ({
        ...item,
        product: { ...item.product, paoMonths: 12, openedAt: "2024-01-31" },
      })),
    );
    const fixture = TestBed.createComponent(ShelfListComponent);
    fixture.detectChanges();
    const first: HTMLElement =
      fixture.nativeElement.querySelector(".shelf-items > li");

    expect(first.querySelector(".dates")?.textContent).toMatch(
      /Opened 31 Jan 2024\s+Past use by 31 Jan 2025/,
    );
    expect(first.textContent).toContain("Period after opening passed");
    expect(
      fixture.nativeElement.querySelector(".sensitivity-summary").textContent,
    ).toContain("No listed ingredients match");
  });

  it("does not claim the shelf was checked when exclusions failed to load", () => {
    session.preferencesLoadFailed.set(true);
    const fixture = TestBed.createComponent(ShelfListComponent);
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector(".sensitivity-summary").textContent,
    ).toMatch(/not\s+checked/);
  });

  it("shows the warning on the product page", () => {
    session.excludedAllergens.set(["fragrance"]);
    const fixture = TestBed.createComponent(ShelfDetailComponent);
    fixture.componentInstance.id = "shelf-cream";
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector(".severity-label").textContent,
    ).toBe("High Risk");
  });
});

describe("Shelf product page", () => {
  it("returns to the shelf after removing the product", () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const store = TestBed.inject(ShelfStoreService);
    void store.addProduct(product("gel", "Plain Gel", "Aqua, Glycerin"));
    const navigate = vi
      .spyOn(TestBed.inject(Router), "navigateByUrl")
      .mockResolvedValue(true);
    const fixture = TestBed.createComponent(ShelfDetailComponent);
    fixture.componentInstance.id = "shelf-gel";
    fixture.detectChanges();

    fixture.nativeElement.querySelector(".button.danger").click();

    expect(store.items()).toHaveLength(0);
    expect(navigate).toHaveBeenCalledWith("/shelf");
  });
});
