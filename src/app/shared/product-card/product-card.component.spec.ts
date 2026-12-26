import { TestBed } from "@angular/core/testing";
import { Product } from "../../core/models/product.model";
import { ProductCardComponent } from "./product-card.component";

const product: Product = {
  id: "product-1",
  name: "Test Product",
  brand: "Test Brand",
  category: "skincare",
  baseType: "unknown",
  ingredientsRaw: null,
  dataSource: "Manually added",
  detectedActives: [],
  detectedAllergens: [],
};

describe("ProductCardComponent", () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProductCardComponent],
    }).compileComponents();
  });

  it("shows a status when ingredient data is missing or blank", () => {
    const fixture = TestBed.createComponent(ProductCardComponent);
    fixture.componentInstance.product = product;
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector('[role="status"]')?.textContent,
    ).toContain("INCI data unavailable");

    fixture.componentInstance.product = { ...product, ingredientsRaw: "   " };
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector('[role="status"]')?.textContent,
    ).toContain("ingredient checks limited");
  });

  it("does not render source caveats on listing cards", () => {
    const fixture = TestBed.createComponent(ProductCardComponent);
    fixture.componentInstance.product = {
      ...product,
      ingredientsRaw: "Aqua, Glycerin, Propanediol",
      sourceNotes: "Ingredient list manually reviewed against INKEEDecoder.",
    };
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector(".source-data-note")).toBeNull();
  });

  it("omits the status when ingredient data is present", () => {
    const fixture = TestBed.createComponent(ProductCardComponent);
    fixture.componentInstance.product = {
      ...product,
      ingredientsRaw: "Aqua, Glycerin, Propanediol",
    };
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="status"]')).toBeNull();
  });

  it("names the formula and its base next to the swatch", () => {
    const fixture = TestBed.createComponent(ProductCardComponent);
    fixture.componentInstance.product = { ...product, baseType: "silicone" };
    fixture.detectChanges();
    const card: HTMLElement = fixture.nativeElement;

    expect(card.querySelector("h2")?.textContent).toBe("Test Product");
    expect(card.querySelector(".base")?.textContent).toContain(
      "Silicone-Based",
    );
    expect(card.querySelector(".swatch")?.getAttribute("aria-label")).toBe(
      "Test Product formula swatch, Silicone-Based",
    );
  });
});
